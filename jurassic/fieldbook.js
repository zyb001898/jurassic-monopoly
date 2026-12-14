// The rules live in game.js and visitors.js. Presenters only read a snapshot,
// including while the player compares routes or inspects a saved decision.
import { RULES } from '../dist/rules-config.js';
import { PLACES, CAST, ZONES, SEATS, money } from './park.js';
import { TRAILS, ENTRIES, AFFINITY_THRESHOLDS, MAX_AFFINITY, affinityTier } from './expeditions.js';
import { titlePortrait } from './title-portraits.js';
import { SPECIES, HABITATS } from './species.js';
import { optionsAt, permits } from './coast.js';
import { BADGES, progress, rebate } from './badges.js';
import { renderAtlas } from './atlas.js';
import {
  stockOf,
  SECTORS,
  MAX_HEAT,
  RENT_PER_LEVEL,
  CAMP_CASH,
  RISK_COST,
  LUCKY_CASH,
  previewWalk,
  scoutingReport,
  forecast,
  flightsLeft,
  flightWaivesRent,
} from './visitors.js';

const petName = (trail) => SPECIES.find((a) => a.id === trail.companion).name;
const sign = (n) => (n > 0 ? '+' : '') + n;
const label = (n) => String(n).padStart(2, '0');
const stopNames = {
  track: '追踪脚印',
  fork: '选择路线',
  camp: '营地补给',
  hazard: '冒险事件',
  relic: '寻获宝物',
  bond: '伙伴相遇',
  outlook: '瞭台打卡',
};
const rankName = ['未解锁', '一阶', '二阶', '三阶'];
const rankRule = '亲和 ' + AFFINITY_THRESHOLDS.join(' / ') + ' 点对应一、二、三阶。';
const gainRule = '足迹 +1，照顾幼龙 +2，开放导览 +1。';
function nextRank(points) {
  const level = affinityTier(points), target = AFFINITY_THRESHOLDS[level];
  if (!target) return '已满阶';
  return '再得 ' + (target - points) + ' 点' + (level ? '升' + rankName[level + 1] : '解锁');
}
const company = (group) => SECTORS[stockOf(group)].name;

export function stopText(t) {
  const trail = TRAILS[t.trail];
  if (!trail) return '';
  return {
    track: '发现' + petName(trail) + '的足迹，亲和 +1',
    fork: '选择营地线或寻宝线，继续用剩余步数前进',
    camp: '领取补给金 ' + money(CAMP_CASH),
    hazard: '各有一半机会获得 ' + money(LUCKY_CASH) + ' 或损失最多 ' + money(RISK_COST),
    relic: '获得' + trail.prize + ' × 1',
    bond: '和' + petName(trail) + '相遇，照顾幼龙亲和 +2，开放导览亲和 +1',
    outlook: '打卡获 15 点券，从' + PLACES[trail.exit].name + '回到海岸',
  }[t.stop];
}
export function trailAt(t) {
  return TRAILS[t.trail ?? ENTRIES.get(t.id)?.trail];
}

export { previewWalk };
function landingInfo(g, first) {
  const { tile: t, arrival, blocked } = previewWalk(g, first);
  if (!arrival) return '下一岔口 · ' + t.name;
  if (blocked) return '围栏截停 · ' + t.name;
  const o = g.s.ownership[t.id],
    p = g.player;
  const prefix = '落点 · ' + t.name;
  if (t.kind !== 'property') return prefix;
  if (!o) return prefix + '　购价 ' + money(t.price);
  if (o.player === p.id) return prefix + '　自家';
  const fee = g.payment(g.rent(t.id), o.player);
  return prefix + '　' + (fee && !p.shield ? '预计租金 ' + money(fee) : '免租');
}
function meter(value, total = MAX_AFFINITY) {
  return (
    '<span class="track-meter" role="img" aria-label="' +
    value +
    '/' +
    total +
    '">' +
    Array.from({ length: total }, (_, i) => '<i' + (i < value ? ' class="lit"' : '') + '></i>').join('') +
    '</span>'
  );
}

export function fieldBook({ art, btn }) {
  const animal = (d) =>
    '<img class="field-pet" alt="' + petName(d) + '" src="' + art.animals[d.companion] + '">';
  function badge(g, p) {
    const { friends, plots, ready } = progress(g, p);
    const skill = BADGES[p.character];
    const active = !!p.badgeRound;
    const label = active
      ? '第 ' + p.badgeRound + ' 轮获章 · 已触发 ' + p.badgeUses + ' 次'
      : ready
        ? '下次出发自动升级'
        : '集齐后出发升级';
    const condition = (name, met) =>
      '<span class="' + (met ? 'earned' : '') + '">' + (met ? '✓ ' : '○ ') + name + '</span>';
    return (
      '<section class="keeper-badge' +
      (active || ready ? ' gilded' : '') +
      '">' +
      '<svg viewBox="0 0 60 70" aria-hidden="true">' +
      '<path fill="#227666" d="M15 37h30l11 28-12-5-6 9-8-23-8 23-6-9-12 5z"/>' +
      '<circle cx="30" cy="27" r="24" fill="currentColor" stroke="#805530" stroke-width="2"/>' +
      '<circle cx="30" cy="27" r="20" fill="none" stroke="#fff5ce" stroke-width="2"/>' +
      '<g fill="#825030"><ellipse cx="19" cy="24" rx="3" ry="5" transform="rotate(-24 19 24)"/>' +
      '<ellipse cx="30" cy="18" rx="4" ry="6"/><ellipse cx="41" cy="24" rx="3" ry="5" transform="rotate(24 41 24)"/>' +
      '<path d="M20 35q10-18 20 0c3 8-6 4-10 4s-13 4-10-4"/></g></svg>' +
      '<div><header><b>园长徽章 · ' +
      skill.name +
      '</b><small>' +
      label +
      '</small></header>' +
      '<p>' +
      skill.rule +
      '</p>' +
      (active
        ? ''
        : '<footer>' + condition('拥有地产', plots) + condition('解锁称号', friends) + '</footer>') +
      '</div></section>'
    );
  }
  function chosen(g, canChoose = g.actor.human) {
    const t = PLACES[g.player.pos],
      d = trailAt(t),
      p = g.player,
      s = g.s;
    const color = d.color;
    const choice = (key, title, detail, tip, featured = false) => {
      const body = '<b>' + title + '</b><span>' + detail + '</span><small>' + tip + '</small>';
      return btn(key, body, 'route-option' + (featured ? ' recommended' : ''), !canChoose);
    };
    const hero = (title, txt) =>
      '<div class="story-context">' +
      animal(d) +
      '<div><small>' +
      d.name +
      '　·　剩 ' +
      s.remaining +
      ' 步</small><h3>' +
      title +
      '</h3><p>' +
      txt +
      '</p></div></div>';
    let context, buttons;
    if (s.phase === 'branch') {
      const fork = t.stop === 'fork',
        [a, b] = t.next;
      const repeat = p.sites.includes(b);
      context = hero(
        fork ? '选择岛内路线' : '从' + t.name + '进岛？',
        fork
          ? '两线在' + PLACES[PLACES[a].next[0]].name + '会合，再从' + PLACES[d.exit].name + '回海岸。'
          : '进入后仍可走 ' + s.remaining + ' 步。目标称号「' + d.title + '」',
      );
      if (fork) {
        const camp = p.sites.includes(a) ? '本圈已领过补给' : '稳定获得 ' + money(CAMP_CASH);
        const hazard = repeat
          ? '本圈已探过险'
          : '各一半机会 +' + money(LUCKY_CASH) + ' 或 −' + money(Math.min(RISK_COST, Math.max(0, p.money)));
        buttons =
          choice('route:' + a, '营地线 · 4 步出岛', camp, landingInfo(g, a)) +
          choice(
            'route:' + b,
            '寻宝线 · 5 步出岛',
            hazard,
            landingInfo(g, b) + (p.sites.includes(PLACES[b].next[0]) ? '' : ' · 途经宝箱可得' + d.prize),
            true,
          );
      } else {
        const destination = PLACES[d.exit].name;
        const lots = p.sites.includes(t.id) ? [] : optionsAt(g, t.id);
        const opportunity = lots.some((o) => o.affordable);
        const invitation = lots.length
          ? '本回合可在 ' + lots.length + ' 处地产中选 1 处签约或扩建'
          : '下一站 · ' + PLACES[a].name;
        const gain = repeat
          ? '本圈已追踪'
          : p.affinity[PLACES[b].trail] === MAX_AFFINITY
            ? '亲和已满'
            : '追踪脚印 · 亲和 +1';
        buttons =
          choice(
            'route:' + a,
            lots.length ? '继续环岛 · 沿海招商' : '继续环岛',
            invitation,
            landingInfo(g, a),
            opportunity && (repeat || p.affinity[PLACES[b].trail] === MAX_AFFINITY),
          ) +
          choice(
            'route:' + b,
            '进入' + d.name,
            gain + ' · 找' + petName(d),
            landingInfo(g, b) + '　出口 ' + destination,
            !opportunity || (!repeat && p.affinity[PLACES[b].trail] < MAX_AFFINITY),
          );
      }
    } else {
      const heat = s.visitors[d.group],
        shares = p.stocks[stockOf(d.group)],
        owned = g.owned(p).filter((o) => o.tile.group === d.group).length;
      const rivals = PLACES.filter(
        (q) => q.group === d.group && s.ownership[q.id] && s.ownership[q.id].player !== p.id,
      ).length;
      const points = p.affinity[t.trail];
      const gain = (n) => points === MAX_AFFINITY ? '亲和已满' : '亲和 +' + Math.min(n, MAX_AFFINITY - points);
      const careUpgrades = affinityTier(points + 2) > affinityTier(points + 1);
      const effect = (n) => {
        const next = Math.min(heat + n, MAX_HEAT);
        return '客流 ' + heat + ' → ' + next + ' 级 · 区内租金 +' + next * RENT_PER_LEVEL + '%';
      };
      context = hero(
        '遇见' + petName(d),
        d.title + ' · 亲和 ' + points + '/' + MAX_AFFINITY + '，' + nextRank(points) + '。' +
          ZONES[d.group] +
          '有你的 ' +
          owned +
          ' 块地产和 ' +
          shares +
          ' 股。' +
          (rivals ? '对手的 ' + rivals + ' 块地也会涨租。' : '客流惠及所有业主。'),
      );
      buttons =
        choice('encounter:care', '照顾幼龙', gain(2) + ' · 20 点券', effect(1), careUpgrades) +
        choice('encounter:tour', '开放导览', gain(1) + ' · 1 股' + company(d.group), effect(3));
    }
    const computer = g.actor.human ? '' : '<small class="ai-thinking">电脑正在选择</small>';
    return (
      '<div class="actionbox trail-decision" style="--ink:' +
      color +
      '">' +
      context +
      '<div class="route-options">' +
      buttons +
      '</div>' +
      computer +
      '</div>'
    );
  }
  function shore(g) {
    const p = g.player;
    const entries = permits(g);
    const drawOffer = ({ tile, level, price, affordable }) => {
      const species = HABITATS.get(tile.id);
      const tag = species
        ? '<img src="' + art.animals[species.id] + '" alt="' + species.name + '">'
        : '<span class="lot-stamp">' +
          (tile.tag === 'cafe' ? '☕' : tile.id === 22 ? '♨' : tile.id === 23 ? '▲' : '◈') +
          '</span>';
      const before = g.s.visitors[tile.group];
      const { tariff, heat: after, ownGain, rivalGain } = g.investmentQuote(tile, level);
      const impact = [
        rebate(p, price) ? '付款后返 ' + money(rebate(p, price)) : '',
        ownGain ? '自家邻地 +' + money(ownGain) : '',
        rivalGain ? '对手 +' + money(rivalGain) : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return (
        '<article class="lot-offer" style="--accent:' +
        tile.color +
        '">' +
        '<div class="permit-portrait">' +
        tag +
        '<small>' +
        label(tile.id + 1) +
        '</small></div>' +
        '<div><h3>' +
        tile.name +
        '</h3>' +
        '<p>' +
        (level ? '自营 ' + (level - 1) + ' 级 → ' + level + ' 级' : '空地 · 购入后可收租') +
        '　预计挂牌 ' +
        money(tariff) +
        '</p>' +
        '<span>' +
        company(tile.group) +
        ' · 客流 ' +
        before +
        ' → ' +
        after +
        ' 级</span>' +
        (impact ? '<small class="permit-impact">' + impact + '</small>' : '') +
        '</div>' +
        btn('sign:' + tile.id, (level ? '扩建' : '签约') + ' ' + money(price), 'minor', !affordable) +
        '</article>'
      );
    };
    const groups = p.permits
      .map((gate) => {
        const lots = entries.filter((o) => o.gate === gate);
        if (!lots.length) return '';
        const group = lots[0].tile.group;
        const count = PLACES.filter(
          (t) => t.group === group && g.s.ownership[t.id] && g.s.ownership[t.id].player !== p.id,
        ).length;
        return (
          '<div class="permit-title"><b>' +
          ZONES[group] +
          '</b><small>从' +
          PLACES[gate].name +
          '分流 · 对手持有 ' +
          count +
          ' 块地</small></div>' +
          lots.map(drawOffer).join('')
        );
      })
      .join('');
    return (
      '<section class="permit-list"><div class="permit-intro"><div><b>本回合可选一处</b>' +
      '<p>和普通建设共用一次机会。签约带来 1 级客流，扩建带来 2 级，所有业主共享。</p></div>' +
      '<strong>现金 ' +
      money(p.money) +
      '</strong></div>' +
      groups +
      '<p class="permit-note">按当前行情估算签约后的挂牌价及区内其他地产的总涨幅，未计访客减免。资格在本回合结束时失效。</p></section>'
    );
  }
  function flight(p) {
    if (p.skip) return '';
    if (p.flyWith)
      return btn(
        'fly:cancel',
        '取消乘风 · ' + (p.flyWith === 'wind' ? '称号' : '风羽'),
        'minor flight cancel',
      );
    if (flightsLeft(p))
      return btn('fly:wind', '乘风 · 多掷 1 骰' + (flightWaivesRent(p, 'wind') ? '并免租' : ''), 'minor flight');
    return p.relics[1] ? btn('fly:feather', '风羽 · 多掷 1 骰并免租', 'minor flight') : '';
  }
  function notes(p) {
    const id = p.title;
    const detail = id >= 0 ? TRAILS[id].title + ' · ' + rankName[affinityTier(p.affinity[id])] : '探险手册';
    return '<span class="pocket-name">' + detail + '</span>';
  }
  function forecastText(g, i) {
    const m = g.s.market[i],
      { heat, flow, lift } = forecast(g, i);
    return (
      '<span class="stock-effect">' +
      ZONES[SECTORS[i].zone] +
      ' · 客流 ' +
      heat +
      ' 级 · 净成交 ' +
      sign(m.orders) +
      ' 股' +
      '<br>下轮影响 ' +
      sign(lift) +
      '%（客流 +' +
      heat +
      '% / 买卖 ' +
      sign(flow) +
      '%）</span>'
    );
  }
  function district(g, group) {
    const stock = stockOf(group),
      heat = g.s.visitors[group],
      { lift } = forecast(g, stock);
    return (
      '<div class="district-line"><strong>' +
      ZONES[group] +
      '</strong>' +
      meter(heat, MAX_HEAT) +
      '<span>客流 ' +
      heat +
      ' 级 · 租金 +' +
      heat * RENT_PER_LEVEL +
      '%</span><span>' +
      company(group) +
      ' · 下轮影响 ' +
      sign(lift) +
      '%</span></div>'
    );
  }

  function scout(g, p) {
    if (!p.scouting || p !== g.player) return '';
    return (
      '<section class="scout-report"><div><img src="' +
      art.animals.raptor +
      '" alt="迅猛龙">' +
      '<span><b>迅猛龙小队 · 前方六站</b><small>按主路估算，遇到第一处围栏自动绕行。计餐骰按 6 点预估。</small></span></div>' +
      '<ol>' +
      scoutingReport(g)
        .map(
          (r) =>
            '<li class="' +
            (r.fence ? 'barrier' : r.rent ? 'charge' : '') +
            '">' +
            '<small>' +
            r.steps +
            ' 步</small><b>' +
            r.name +
            '</b><em>' +
            [r.fence ? '围栏' : '', r.fork ? '岔口' : '', r.own ? '自家' : r.rent ? money(r.rent) : '']
              .filter(Boolean)
              .join(' · ') +
            '</em></li>',
        )
        .join('') +
      '</ol></section>'
    );
  }
  function titles(p, self) {
    const count = p.affinity.filter(affinityTier).length;
    const worn = TRAILS[p.title];
    const cards = TRAILS.map((d, i) => {
      const points = p.affinity[i], level = affinityTier(points), on = p.title === i;
      return `<article class="title-card${on ? ' worn' : level ? '' : ' locked'}" style="--ink:${d.color}">
        ${titlePortrait(i)}
        <div><b>${d.title}</b><small>${on ? '佩戴中 · ' : ''}${rankName[level]}</small></div>
        <div class="title-score">亲和 ${points}/${MAX_AFFINITY}${meter(points)}</div>
        <small>${nextRank(points)}</small>
      </article>`;
    }).join('');
    return `<section class="title-collection">
      <header><b>伙伴称号 · 已解锁 ${count}/${TRAILS.length}</b>
        ${self ? btn('adventure', '探险手册', 'minor') : ''}</header>
      <div class="title-grid">${cards}</div>
      ${worn ? '<strong>' + worn.title + ' · ' + worn.active(affinityTier(p.affinity[p.title])) + '</strong>' : ''}
      <p>${gainRule}${rankRule}${self ? '出发前可在手册中选一个佩戴。' : ''}</p>
    </section>`;
  }
  function journal(g, p, operate) {
    const rolling = g.s.phase === 'roll' && operate;
    const blocks = TRAILS.map((d, i) => {
      const points = p.affinity[i],
        level = affinityTier(points),
        on = p.title === i;
      const waitFor = nextRank(points);
      const canUse =
        i === 2
          ? operate && !p.shield && g.s.phase === 'rent'
          : rolling &&
            (i !== 1 || (!p.skip && !p.flyWith)) &&
            (i !== 0 || p.cards.length < RULES.handLimit);
      const unlocked = level
        ? btn(
            'equip:' + (on ? -1 : i),
            on ? '卸下称号' : '佩戴称号',
            on ? 'secondary' : 'primary',
            !rolling || !!p.flyWith,
          )
        : '';
      const item = p.relics[i]
        ? btn('relic:' + i, i === 1 ? '准备乘风' : i === 2 ? '挡下账单' : '兑换', 'minor', !canUse)
        : '';
      return (
        '<article class="companion-card ' +
        (on ? 'equipped' : '') +
        '" style="--ink:' +
        d.color +
        '">' +
        '<header>' +
        animal(d) +
        '<span><small>' +
        d.name +
        ' · ' +
        petName(d) +
        '</small><h3>' +
        d.title +
        '</h3>' +
        '<strong>' +
        (on ? '佩戴中 · ' : '') +
        rankName[level] +
        '</strong></span></header>' +
        '<div class="affinity">' +
        meter(points) +
        '<b>' +
        points +
        '/' + MAX_AFFINITY + '</b><small>' +
        waitFor +
        '</small></div>' +
        '<p>' +
        d.perk +
        (i === 1 && on ? ' 本圈还可乘风 ' + flightsLeft(p) + ' 次。' : '') +
        '</p>' +
        '<div class="actions">' +
        btn('plot:' + d.gate, '入口 ' + label(d.gate + 1), 'minor') +
        unlocked +
        '</div>' +
        '<div class="artifact"><div><strong>' +
        d.prize +
        ' × ' +
        p.relics[i] +
        '</strong><small>' +
        d.item +
        '</small></div>' +
        item +
        '</div></article>'
      );
    }).join('');
    return (
      '<div class="book-start"><div><b>' +
      CAST[p.character].name +
      ' · 已相遇 ' +
      p.visits +
      ' 次</b>' +
      '<p>' + gainRule + rankRule + '出发前可戴一个称号。每圈在同一站只能领奖一次。</p></div>' +
      (rolling ? flight(p) : '') +
      '</div>' +
      badge(g, p) +
      scout(g, p) +
      '<div class="book-cards">' +
      blocks +
      '</div>' +
      '<h3 class="subhead">全岛客流</h3><p class="hint">各区客流上限 5 级。每级给本区所有业主加 5% 租金，给相关股票加 1% 的下轮影响。开盘后客流退 1 级。</p>' +
      ZONES.map((_, i) => district(g, i)).join('')
    );
  }
  function site(g, t) {
    const d = TRAILS[t.trail],
      p = g.player;
    const intro = p.sites.includes(t.id) ? '本圈已到访' : '本圈尚未到访';
    const next = t.next.map((id) => btn('plot:' + id, '下一站 · ' + PLACES[id].name, 'minor')).join('');
    return (
      '<div class="stop-detail" style="--ink:' +
      d.color +
      '">' +
      animal(d) +
      '<div><small>' +
      d.name +
      '　/　' +
      stopNames[t.stop] +
      '　/　' +
      intro +
      '</small><h3>' +
      t.name +
      '</h3><p>' +
      stopText(t) +
      '</p>' +
      '<b>' +
      d.title +
      ' · 亲和 ' +
      p.affinity[t.trail] +
      '/' + MAX_AFFINITY + ' · ' + nextRank(p.affinity[t.trail]) + '</b><p>' +
      d.perk +
      '</p></div></div>' +
      district(g, t.group) +
      '<div class="route-stops">' +
      next +
      btn('plot:' + d.exit, '出口 · ' + PLACES[d.exit].name, 'minor') +
      '</div>'
    );
  }
  function map(g, focus) {
    const owners = {},
      occupants = {},
      p = g?.player;
    if (g) {
      for (const q of g.s.players) if (q.alive) (occupants[q.pos] ??= []).push(SEATS[q.id]);
      for (const [id, o] of Object.entries(g.s.ownership)) if (o) owners[id] = SEATS[o.player];
    }
    const chart = renderAtlas({
      interactive: !!g,
      current: p?.pos,
      options: g?.s.phase === 'branch' ? PLACES[p.pos].next : [],
      focus,
      owners,
      occupants,
    });
    return (
      '<div class="atlas-head"><b>36 站环岛 · 28 站探险</b><small>？ 机会　！ 命运　♥ 相遇　◆ 宝物</small></div>' +
      '<div class="map-spread"><div class="trail-map">' +
      chart +
      '</div><div class="trail-keys">' +
      TRAILS.map(
        (d) =>
          '<section style="--ink:' +
          d.color +
          '">' +
          animal(d) +
          '<strong>' +
          d.name +
          '</strong>' +
          '<p>' +
          label(d.gate + 1) +
          ' ' +
          PLACES[d.gate].name +
          ' → ' +
          label(d.exit + 1) +
          ' ' +
          PLACES[d.exit].name +
          '</p>' +
          '<small>' +
          d.title +
          ' · ' +
          d.prize +
          '</small></section>',
      ).join('') +
      '</div></div>'
    );
  }
  return { chosen, shore, flight, notes, forecastText, district, site, map, titles, journal, scout, badge };
}
