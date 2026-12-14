import { ParkGame, auctionMinimum, mealFormula, MEAL_LEVELS, CAFE_COUPONS, BALANCE, mealFee, LOAN_TERMS, LOAN_LIMIT,
  loanDue, loanPayoff, GOAL_OPTIONS, goalFloor, REDEEM_RATE } from './game.js';
import { stockPosition, portfolio } from '../dist/portfolio.js';
import {
  CAST,
  ORDER,
  SEATS,
  PLACES as TILES,
  EVENTS,
  BAG_EVENTS,
  LANDMARKS,
  ZONES,
  PARK_EVENTS,
  CARD_NAMES,
  VEHICLE_NAMES,
  money,
} from './park.js';
import { publicLog } from '../dist/hotseat.js';
import { CARDS, VEHICLES } from '../dist/content.js';
import { bankClosed, stockClosed, RULES } from '../dist/rules-config.js';
import { createBoard } from './board.js';
import { startRoam } from './isle/roam.js';
import { sceneOf } from './isle/spectacles.js';
import { permits } from './coast.js';
import { BADGES, BADGE_GOAL, friendsMade, progress, rebate } from './badges.js';
import { exchange } from './exchange.js';
import { fieldBook, stopText, trailAt } from './fieldbook.js';
import { TRAILS, ENTRIES } from './expeditions.js';
import { DEFAULT_BACK, forecast, heatPct } from './visitors.js';
import { shotTiming } from './isle/motion.js';
import { qualityChoices, selectedQuality } from './isle/quality.js';
import { createCodex, CODEX } from './codex.js';
import { fittingRoom, mountFittingRoom } from './casting.js';
import { showDice, stepDelay, diceCubes } from './dice.js';
import { soundBank } from './audio.js';
import { installFauna } from './isle/fauna.js';
import collection from './models/fauna.glb';
installFauna(collection);
const art = __ART__;
const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const paths = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  bag: '<rect x="4" y="7" width="16" height="14" rx="3"/><path d="M8 7V5a4 4 0 0 1 8 0v2M4 13h16M10 12v3h4v-3"/>',
  wallet: '<path d="M4 7V5l13-3v5M3 7h18v14H3zM16 12h5v4h-5z"/>',
  settings:
    '<path d="M3 7h6m4 0h8M3 17h11m4 0h3"/><circle cx="11" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>',
  play: '<path d="M7 4l13 8-13 8z" fill="currentColor" stroke="none"/>',
  foot: '<g fill="currentColor" stroke="none"><path d="M7 16c0-2 2.4-3.5 4-5.7 1.4-1.9 3-1.6 3.7.2.8 2.4 3.8 4 3.6 6.6-.2 2.8-3.1 2.6-5.4 1.9C10.7 18.4 7 19.5 7 16Z"/><ellipse cx="6.5" cy="9.3" rx="1.65" ry="3.5" transform="rotate(-32 6.5 9.3)"/><ellipse cx="12.1" cy="5.2" rx="1.65" ry="3.4"/><ellipse cx="18" cy="8" rx="1.6" ry="3.7" transform="rotate(27 18 8)"/></g>',
  book: '<path d="M3 5q5-1 9 2 4-3 9-2v14q-5-1-9 2-4-3-9-2zM12 7v14"/>',
  sound: '<path d="M3 10h4l5-4v12l-5-4H3zM16 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 10h4l5-4v12l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1m-1 6h1m-1 6h1"/>',
  focus: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="3"/>',
  tag: '<path d="M3 4h9l9 9-8 8-10-10z"/><circle cx="8" cy="8" r="1"/>',
  pin: '<path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z"/><circle cx="12" cy="9" r="2.2"/>',
  arrow: '<path d="M3 12h17m-6-6 6 6-6 6"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 7h1m4 5h1m4 5h1"/>',
  ticket: '<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM15 7v2m0 2v2m0 2v2"/>',
  gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4.5-6"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M9 8l3 3 3-3M9 12h6M9 15h6M12 11v6"/>',
  fare: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  pass: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  gondola: '<path d="M3 6l18-3M12 5v4M7 9h10v8a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM7 14h10"/>',
  market: '<path d="M3 20h18M5 16l5-5 4 3 6-7M16 7h4v4"/>',
  ward: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  bars: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 4v16M12 4v16M16 4v16"/>',
  egg: '<path d="M12 3c3.5 0 6.5 6 6.5 11a6.5 6.5 0 0 1-13 0C5.500 9 8.500 3 12 3z"/><path d="M8 14l2.500-2 2 2.500 2-2.500 1.500 1.500"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19l8-8"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7h-3M14 6h2"/>',
  jeep: '<path d="M3 15v-4l2-4h9l2 4h4l1 4H3z"/><circle cx="7.500" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/><path d="M7 11h6"/>',
  bone: '<path d="M7 5a2 2 0 0 1 2 2l6 6a2 2 0 1 1 2 2 2 2 0 1 1-2 2l-6-6a2 2 0 1 1-2-2 2 2 0 1 1 2-2z"/>',
};
function icon(k) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[k] +
    '</svg>'
  );
}
document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = icon(e.dataset.icon)));
document.documentElement.style.setProperty('--pass', 'url("' + art.pass + '")');
document.documentElement.style.setProperty('--cover', 'url("' + art.cover + '")');
document.documentElement.style.setProperty('--backdrop', 'url("' + art.backdrop + '")');
const BANK = 'rv.jurassic.v1',
  prefs = 'rv.jurassic.pref.v1';
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k));
  } catch {
    return null;
  }
}
function write(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}
const config = read(prefs) || {};
let sound = config.sound !== false,
  speed = [0, 1, 2].includes(config.speed) ? config.speed : config.fast ? 1 : 0,
  mode = 'lobby',
  g,
  board,
  selected = 1,
  modal = '',
  timer,
  toastTimer,
  lastCue = 0,
  shot = null,
  saveOK = true;
let chars = ORDER.slice(0, 6),
  humans = [true, false, false, false, false, false],
  count = 4,
  rounds = 30,
  difficulty = 'normal',
  randomStart = false,
  startMoney = 4800,
  goal = 0;
const LEVEL_NAMES = { easy: '轻松', normal: '普通', hard: '进阶' };
let autoFast = config.autoFast === true,
  follow = config.follow !== false,
  autoEnd = config.autoEnd !== false,
  marketOpen = config.marketOpen ?? (innerWidth > 730 && innerHeight > 550),
  marketKey = '',
  bankTerm = 1,
  shopSeen = '',
  fieldHtml = '',
  endHold = null,
  endTimer = 0,
  endAt = 0,
  stockLot = 1,
  quoteIndex = 0,
  seenHistory = 0,
  billKey = '',
  feedOpen = false,
  lastFeedEntry,
  nextFeedGroup = 1,
  diceDisplayMs = 0,
  loading = false;
const feedGroupIds = new WeakMap();
let bankAmount = '300',
  bankMessage = '',
  codexKind = 'long',
  codex = null,
  fitting = null,
  fittingSeat = 0,
  fromSetup = false,
  lastMoney = [];
const expeditions = fieldBook({ art, btn });
const audio = soundBank();
audio.enable(sound);
audio.prepare();
const logNames = Object.entries(CARD_NAMES).map(([key, name]) => [CARDS[key].name, name]);
function parkLog(line) {
  let value = publicLog(g.s, line || '');
  for (const [old, name] of logNames) value = value.replaceAll(old, name);
  return value;
}
function displayName(p) {
  return CAST[p.character].name;
}
function shortName(c) {
  return CAST[c].name;
}
function img(c) {
  return '<img alt="" src="' + art[c] + '">';
}
function btn(action, label, cls = 'secondary', disabled = false) {
  return (
    '<button class="' +
    cls +
    '" data-act="' +
    action +
    '"' +
    (disabled ? ' disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
function option(v, label, current) {
  return (
    '<option value="' + v + '"' + (v === current ? ' selected' : '') + '>' + label + '</option>'
  );
}
function toast(msg) {
  $('feedback').textContent = msg;
  $('feedback').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('feedback').classList.remove('show'), 2100);
}
function save() {
  if (mode === 'play' && !g.s.demo) saveOK = write(BANK, g.s);
}
function settings() {
  write(prefs, { sound, speed, autoFast, follow, autoEnd, marketOpen });
  audio.enable(sound);
  document.querySelectorAll('[data-act="audio"]').forEach((b) => {
    b.innerHTML = icon(sound ? 'sound' : 'mute');
    b.title = b.ariaLabel = sound ? '关闭音效' : '开启音效';
  });
}
const facility = {
  start: '经过起点收入 ' + RULES.startIncome + ' 元、' + RULES.startCoupons + ' 点券，并结算过圈技。',
  bank: '经过或停留可存取款、借还款，逢第 3、10、17… 轮休息。',
  shop: '领取点券和一张卡，可购买道具或交通工具。',
  stock: '落地当回合买入股票九折。每第七轮休市并按持股分红。',
  chance: '机会牌先扣在桌上，其他持刀玩家可以抢牌。',
  fate: '翻牌后由最终持有人承担效果，可使用盾。',
  hospital: '普通探访可继续行动，受伤送医后暂停一次。',
  jail: '落地接受检查；事件押送到此时暂停一次。',
  cable: '免费乘坐至对站，沿途不收租，也不触发过圈。',
};
function field() {
  const s = g,
    t = TILES[selected ?? 1],
    o = s.s.ownership[t.id];
  const path = trailAt(t);
  const left = path ? path.name + (t.kind === 'trail' ? '' : '入口') : LANDMARKS[t.id]?.[1] || ZONES[t.group];
  const right =
    t.kind === 'property'
      ? o
        ? shortName(s.s.players[o.player].character) +
          ' · ' +
          (t.meal ? (s.paired(t.id) ? '双店联动' : '营业中') : o.level + ' 级')
        : '购价 ' + money(t.price)
      : {
          start: '过圈领奖',
          chance: '抽取机会卡',
          fate: '抽取命运卡',
          bank: '存取与借贷',
          shop: '道具与车辆',
          stock: '九折认购',
          hospital: '探访与休养',
          jail: '园区检查',
          cable: '免费乘索道',
          trail: stopText(t),
        }[t.tag];
  const quote = t.meal
    ? mealFormula(t.id, o?.level || 0, '点数', s.paired(t.id))
    : t.kind === 'property'
      ? '挂牌租金 ' + money(s.rent(t.id, undefined, null))
      : '';
  const html =
    '<div class="maptext"><span class="marker">' +
    icon(LANDMARKS[t.id] ? 'foot' : 'pin') +
    '</span><div><b>' +
    String(t.id + 1).padStart(2, '0') +
    ' · ' +
    t.name +
    '</b><small>' +
    left +
    '</small></div><div class="detail">' +
    (t.kind === 'bank'
      ? btn('bankDesk', bankClosed(s.s.round) ? '查看休息日' : right, 'bank-link', !!s.s.handoff)
      : right) +
    (quote ? '<small>' + quote + (heatPct(s, t.id) ? ' · 客流 +' + heatPct(s, t.id) + '%' : '') + '</small>' : '') +
    '</div>' + btn('plot:' + t.id, '详情', 'plot-link', !!s.s.handoff) + '</div>';
  // Rewriting the note on every render would swallow clicks on its button.
  if (html !== fieldHtml) $('fieldnote').innerHTML = fieldHtml = html;
  $('fieldnote').title = stopText(t) || facility[t.tag] || t.name;
}
function lobby() {
  const stored = ParkGame.load(read(BANK)),
    people = humans.slice(0, count).filter(Boolean).length;
  $('coverParty').innerHTML = '<strong>本局探险队　·　点头像选角</strong><div>' +
    chars.slice(0, count).map((c,i) => actorButton(c,i)).join('') + '</div>';
  $('lobbyActions').innerHTML =
    '<button class="party-summary" data-act="setup"><span><b>' +
    people +
    ' 位真人 · ' +
    (count - people) +
    ' 位电脑</b><small>' +
    rounds +
    ' 轮</small></span></button>' +
    '<div class="entry-buttons">' +
    (stored ? btn('resume', '继续游戏 ' + icon('arrow'), 'launch') : '') +
    btn(
      'start',
      (stored ? '开始新游戏' : '开始游戏') + ' ' + icon('play'),
      stored ? 'entry-option' : 'launch',
    ) +
    btn('roam', icon('foot') + '3D 环岛漫游', 'entry-option explore-start') +
    btn('setup', icon('settings') + '对局设置', 'entry-option') +
    '</div><div class="entry-links">' +
    btn('canyon', icon('egg') + '峡谷试玩', 'quiet canyon-start') +
    btn('casting:0', icon('foot') + '旅伴手册', 'quiet') +
    btn('demos', icon('ticket') + '技能试玩', 'quiet') +
    btn('island', icon('map') + '探险地图', 'quiet') +
    '</div>';
}
function actorButton(c,i) {
  const label = '第 ' + (i+1) + ' 席 · ' + CAST[c].name + '，查看模型与选角';
  return '<button class="actor-portrait" data-act="casting:' + i + '" title="' + label +
    '" aria-label="' + label + '">' + img(c) + '</button>';
}
function stat(p) {
  switch (p.character) {
    case 'frog':
      return '大笑 × ' + p.laugh;
    case 'dog':
      return '刀 × ' + p.blade + '　盾 × ' + p.guard;
    case 'penguin':
      return '过圈奖励骰 × ' + BALANCE.penguinUnit + ' 元';
    case 'whale':
      return '本圈实收 ' + money(p.rentReceived);
    default:
      return CAST[p.character].skill;
  }
}
const SPEEDS = ['慢速解说', '快进', '极速'];
const deckOf = (card) => Object.keys(EVENTS).find((d) => EVENTS[d].includes(card)) || 'chance';
const effectIcon = (card) =>
  ({ cash: 'cash', fine: 'fare', repair: 'fare', tickets: 'pass', teleport: 'gondola', lap: 'gondola',
    market: 'market', shares: 'market', collect: 'cash', season: 'cash', item: 'ticket', upgrade: 'egg' })[card.effect] ||
  (card.n === 30 ? 'bars' : 'ward');
function effectiveSpeed() {
  return autoFast && !g.actor.human ? Math.max(1, speed) : speed;
}
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// Card illustrations generated for the park; fall back to the line icon when missing.
function cardArt(key, fallback) {
  const src = art.cards?.[key];
  return src ? '<img alt="" src="' + src + '">' : icon(fallback);
}
const eventKey = (card) => {
  const deck = deckOf(card);
  return deck + '-' + EVENTS[deck].indexOf(card);
};
// Auto-end: a human turn with nothing left to decide ends after a short countdown.
const endKey = () => g.s.round + ':' + g.s.current;
function endPending() {
  const p = g.player;
  return !!(
    g.upgradeSites().length ||
    permits(g).some((offer) => offer.affordable) ||
    g.canShop() ||
    (p.broker && !stockClosed(g.s.round)) ||
    (p.pos === 7 && g.canBank())
  );
}
function endCountdown() {
  clearInterval(endTimer);
  endTimer = 0;
  if (
    !autoEnd || mode !== 'play' || modal || loading || g.s.handoff || g.s.phase !== 'end' ||
    !g.actor.human || g.actor.id !== g.s.current || endHold === endKey() || endPending()
  )
    return;
  endAt = Math.max(performance.now() + 3000, (shot?.until ?? 0) + 250);
  const tick = () => {
    const left = Math.ceil((endAt - performance.now()) / 1000),
      el = $('endCount');
    if (el) el.textContent = ' · ' + Math.max(0, left) + ' 秒';
    if (left <= 0) {
      clearInterval(endTimer);
      endTimer = 0;
      act('end');
    }
  };
  tick();
  endTimer = setInterval(tick, 200);
}
const boardInfo = {
  portrait: (c) => art[c],
  takePath: (id) => act('route:' + id),
  rentLabel(id) {
    const o = g?.s.ownership[id],
      t = TILES[id];
    if (!o) return '';
    if (g.s.players[o.player].skip) return '停业';
    const gross = g.rent(id, undefined, null, 1);
    return t.tag === 'diner' ? '×' + gross : money(gross);
  },
  tip(id) {
    const t = TILES[id],
      o = g?.s.ownership[id];
    let line = stopText(t) || facility[t.tag] || ZONES[t.group];
    if (t.kind === 'property')
      line = o
        ? esc(shortName(g.s.players[o.player].character)) + ' · ' + o.level + ' 级 · ' +
          (t.meal ? mealFormula(id, o.level, '点数', g.paired(id)) : '租金 ' + money(g.rent(id, undefined, null)))
        : '无主 · 购价 ' + money(t.price);
    if (g && t.kind === 'property' && heatPct(g, id)) line += ' · 客流 +' + heatPct(g, id) + '%';
    if (ENTRIES.has(id)) line += ' · ' + trailAt(t).name + '入口';
    return '<b>' + String(id + 1).padStart(2, '0') + ' ' + t.name + '</b><small>' + line + '</small>';
  },
};
// Coins travel between the space where money changed hands and the seats involved.
function flyCoins(before, tile) {
  if (!board?.project || effectiveSpeed() === 2 || reducedMotion()) return;
  const spot = board.project(tile);
  if (!spot) return;
  const scene = $('scene').getBoundingClientRect(),
    sx = scene.left + spot.x,
    sy = scene.top + spot.y;
  g.s.players.forEach((q, i) => {
    const d = q.money - (before[i] ?? q.money);
    if (Math.abs(d) < 50) return;
    const seat = $('panel').querySelector('[data-act="seat:' + i + '"]');
    if (!seat) return;
    const r = seat.getBoundingClientRect(),
      tx = r.right - 40,
      ty = r.top + r.height / 2;
    const [ax, ay, bx, by] = d > 0 ? [sx, sy, tx, ty] : [tx, ty, sx, sy];
    const n = Math.min(9, 3 + Math.floor(Math.abs(d) / 300));
    for (let k = 0; k < n; k++) {
      const c = document.createElement('i');
      c.className = 'coin';
      document.body.append(c);
      const mx = (ax + bx) / 2 + (Math.random() - 0.5) * 70,
        my = Math.min(ay, by) - 70 - Math.random() * 50;
      const anim = c.animate(
        [
          { transform: 'translate(' + ax + 'px,' + ay + 'px) scale(.5)', opacity: 0 },
          { transform: 'translate(' + mx + 'px,' + my + 'px) scale(1)', opacity: 1, offset: 0.45 },
          { transform: 'translate(' + bx + 'px,' + by + 'px) scale(.7)', opacity: 0.9 },
        ],
        { duration: 760, delay: k * 60, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'backwards' },
      );
      anim.onfinish = anim.oncancel = () => c.remove();
    }
  });
}
let billStamp = '';
function billStage() {
  const el = $('billStage'),
    s = g.s,
    i = s.invoice;
  const key = s.phase === 'rent' && i && !s.handoff ? [i.tile, i.owner, i.raw, s.current].join(':') : '';
  if (key === billKey) return;
  if (!key) {
    const card = el.querySelector('.bill');
    billKey = '';
    if (card && billStamp && !el.hidden) {
      card.insertAdjacentHTML('beforeend', '<b class="stamp">' + billStamp + '</b>');
      billStamp = '';
      setTimeout(() => {
        if (!billKey) el.hidden = true;
      }, effectiveSpeed() === 2 ? 450 : 1100);
    } else el.hidden = true;
    return;
  }
  billKey = key;
  const t = TILES[i.tile],
    level = s.ownership[i.tile]?.level || 0;
  const lines = t.meal
    ? t.tag === 'cafe'
      ? ['咖啡馆固定 ' + money(300 + 100 * level), i.paired ? '双店 × 2' : '', '送 ' + CAFE_COUPONS + ' 点券']
      : ['计餐骰 ' + i.die + ' 点', '× ' + mealFee(t.id, level) + ' 元', i.paired ? '双店 × 2' : '']
    : ['挂牌租金', level ? level + ' 级设施' : '空地'];
  if (heatPct(g, i.tile)) lines.push('客流 +' + heatPct(g, i.tile) + '%');
  if (i.list > i.raw) lines.push('霸王龙挚友 −' + money(i.list - i.raw));
  el.innerHTML =
    '<div class="bill' + (t.meal ? ' meal' : '') + '"><header>' + icon(t.meal ? 'cash' : 'fare') + esc(t.name) +
    '</header><div class="bill-lines">' +
    lines.filter(Boolean).map((l, k) => '<span style="--k:' + k + '">' + l + '</span>').join('') +
    '</div><strong>' + money(i.raw) + '</strong><footer>' +
    esc(shortName(g.player.character)) + ' → ' + esc(shortName(s.players[i.owner].character)) +
    '</footer></div>';
  el.hidden = false;
}
let parkEventSeen = 0;
// Park-wide events are announced once with their card, then stay as a note by the round counter.
function parkEventCard() {
  const el = $('parkEventCard'),
    ev = g.s.parkEvent;
  if (!ev || ev.round !== g.s.round || g.s.phase === 'finished' || g.s.handoff) {
    el.hidden = true;
    return;
  }
  if (ev.seq <= parkEventSeen) return;
  parkEventSeen = ev.seq;
  const e = PARK_EVENTS.find((x) => x.id === ev.id);
  el.innerHTML =
    '<span class="pe-kicker">' + icon('foot') + '园区突发事件 · 第 ' + ev.round + ' 轮</span>' +
    (art.cards?.['park-' + e.id] ? '<img alt="" src="' + art.cards['park-' + e.id] + '">' : '') +
    '<b>' + e.name + '</b><p>' + e.text + '</p><small>点击收起</small>';
  el.hidden = false;
  audio.play('flip');
  clearTimeout(el.timer);
  el.timer = setTimeout(() => (el.hidden = true), effectiveSpeed() === 2 ? 2500 : 6000);
}
let summaryTurn = '',
  lastSeenEntry = null;
// When control returns to a person, summarise what the computers did meanwhile.
function turnSummary() {
  const s = g.s,
    el = $('turnSummary'),
    turn = s.round + ':' + s.current;
  if (s.phase !== 'roll' || !g.actor.human || s.handoff || turn === summaryTurn) return;
  summaryTurn = turn;
  const hist = s.aiHistory,
    from = lastSeenEntry ? hist.indexOf(lastSeenEntry) + 1 : hist.length;
  lastSeenEntry = hist.at(-1) || null;
  const key = /买下|支付|租金|建成|升级|加盖|扩建|拍得|募米|破产|抢走|免去|收购|分红/;
  const rows = [];
  for (const e of hist.slice(Math.max(0, from)))
    for (const line of e.lines)
      if (key.test(line) && !/^第 \d+ 步/.test(line))
        rows.push(esc(shortName(s.players[e.seat].character)) + '：' + esc(parkLog(line)));
  if (!rows.length) return;
  el.innerHTML = '<b>' + icon('list') + '他人回合</b>' + rows.slice(-4).map((r) => '<span>' + r + '</span>').join('');
  el.hidden = false;
  clearTimeout(el.timer);
  el.timer = setTimeout(() => (el.hidden = true), 4500);
}
// A close-up is local presentation. It never consumes a step, rewrites
// the save, or blocks the end-turn button. Fast modes bypass the hold.
function clearShot(skip = false) {
  if (!shot) return;
  clearTimeout(shot.timer);
  if (skip) {
    shot.stopAudio?.();
    board?.control('skipSkill');
  }
  board?.control('endSkill');
  $('skillShot').hidden = true;
  shot = null;
}
function showSkill(cue, walked) {
  clearShot(true);
  if (cue.player !== g.s.current || g.s.handoff || effectiveSpeed() || !follow || reducedMotion() ||
      !$('scene').querySelector('canvas')) return;
  const performanceKind = cue.kind === 'badge' && g.player.character === 'frog' ? 'laugh' : cue.kind;
  const timing = shotTiming(performanceKind, walked ? stepDelay(g.player.human, 0) : 0);
  if (!timing) return;
  const el = $('skillShot');
  const title = cue.kind === 'bond' ? '伙伴相遇' : cue.kind === 'badge' ? '园长徽章' : CAST[g.player.character].skill;
  el.innerHTML = icon(cue.kind === 'bond' ? 'egg' : 'foot') +
    '<span><b>' + title + '</b><small>' + esc(cue.caption) + '</small></span><em>跳过</em>';
  el.hidden = false;
  el.style.setProperty('--length', timing.total + 'ms');
  shot = {
    ...timing, player: cue.player, until: performance.now() + timing.total,
    timer: setTimeout(() => clearShot(), timing.total),
  };
}
function stepBubble() {
  const el = $('stepBubble'),
    s = g.s;
  const show = s.phase === 'moving' && s.remaining > 0 && !s.handoff && !diceDisplayMs && !shot && board?.project;
  const at = show && board.project(null, s.current);
  el.hidden = !at;
  if (!at) return;
  el.textContent = s.remaining;
  el.style.left = at.x + 'px';
  el.style.top = at.y - 18 + 'px';
  el.style.setProperty('--seat', SEATS[s.current]);
}
function actionBox() {
  const s = g.s,
    p = g.player,
    a = g.actor,
    ph = s.phase,
    h = a.human,
    t = TILES[p.pos],
    out = [];
  function action(k, label, cls = 'primary', disabled = false) {
    if (h) out.push(btn(k, label, cls, disabled));
  }
  let title = '',
    desc = '',
    card = '';
  if (s.handoff) {
    return (
      '<div class="actionbox"><h3>请交给 ' +
      displayName(a) +
      '</h3><p>第 ' +
      (a.id + 1) +
      ' 席，请在地图中央确认。</p></div>'
    );
  }
  if (ph === 'finished') {
    return (
      '<div class="actionbox"><div class="kicker">PARK RESULTS</div><h3>' +
      g.leaders().map(displayName).join('、') +
      '获胜</h3><p>按存活状态与净资产排名。</p>' +
      btn('results', '查看结算', 'primary') +
      btn('lobby', '返回入口') +
      '</div>'
    );
  }
  if (ph === 'branch' || ph === 'encounter') return expeditions.chosen(g);
  if (ph === 'departure') {
    title = '出发准备中';
    desc = '正在结算出发效果。';
  } else if (ph === 'roll') {
    title = p.skip ? '本回合休养' : progress(g, p).ready ? '出发升级 · ' + BADGES[p.character].name : '准备出发';
    desc = p.skip ? '可先在道具包中使用恢复卡。' : t.name + ' · ' + stat(p);
    if (h && !p.skip) {
      const fly = expeditions.flight(p);
      if (fly) out.push(fly);
      if (p.scouting) action('adventure', '迅猛龙 · 查看前方六站', 'minor scout-action');
    }
    const soon = p.loans.filter((l) => l.until <= s.round + 1);
    if (soon.length)
      desc += '　贷款 ' + money(soon.reduce((n, l) => n + loanDue(l), 0)) + ' 将于第 ' +
        Math.min(...soon.map((l) => l.until)) + ' 轮自动扣还';
    if (p.vehicle && !p.skip && !p.forced)
      for (let n = 1; n <= VEHICLES[p.vehicle].dice; n++)
        action('diceCount:' + n, n + ' 骰', 'minor dice-count' + (p.diceCount === n ? ' on' : ''), !h || p.diceCount === n);
    action(
      'roll',
      icon('dice') + (p.skip ? '结算休养' : p.forced ? '掷出 ' + p.forced + ' 点' : '掷骰子'),
      'primary roll-inline',
    );
  } else if (ph === 'moving') {
    title = p.reverse ? '沿园区倒退' : '沿园区前进';
    desc = t.name + ' · 还剩 ' + s.remaining + ' 步';
  } else if (ph === 'buy') {
    title = t.name;
    desc =
      '经营权 ' +
      money(t.price) +
      ' · ' +
      (t.meal
        ? t.tag === 'cafe'
          ? '固定收费 ' + money(300) + '，客人获赠 ' + CAFE_COUPONS + ' 点券'
          : '按计餐骰 × ' + mealFee(t.id) + ' 收费'
        : '初始租金 ' + money(t.baseRent)) +
      (heatPct(g, t.id) ? ' · 客流另加 ' + heatPct(g, t.id) + '%' : '');
    if (rebate(p,t.price)) desc += ' · 付款后返 ' + money(rebate(p,t.price));
    action('buy', '购买 ' + money(t.price), 'primary', p.money < t.price);
    action('skipBuy', '放弃购买', 'secondary');
  } else if (ph === 'auction') {
    const min = auctionMinimum(g),
      lead = s.auction.leader;
    title = '经营权拍卖';
    desc =
      t.name +
      ' · ' +
      (lead === null ? '起拍 ' : '当前 ' + displayName(s.players[lead]) + ' 领先 ') +
      money(lead === null ? min : s.auction.bid) +
      ' · 下一口 ' +
      money(min);
    action('bid', '出价 ' + money(min), 'primary', a.money < min);
    action('bid:100', '+' + money(100), 'secondary', a.money < min + 100);
    action('bid:500', '+' + money(500), 'secondary', a.money < min + 500);
    action('passBid', '退出竞拍', 'secondary');
  } else if (ph === 'estate') {
    title = '收购窗口';
    desc = '可以用抢地卡收购 ' + t.name + '，作价 ' + money(g.takeoverPrice(t.id)) + '。';
    action('takeEstate', '用卡收购');
    action('leaveEstate', '进入租金结算', 'secondary');
  } else if (ph === 'rent') {
    const i = s.invoice;
    title = t.name + '账单';
    const due = g.payment(i.raw, i.owner);
    desc =
      (t.meal
        ? mealFormula(i.tile, s.ownership[i.tile]?.level || 0, i.die, i.paired)
        : '挂牌租金 ' + money(i.list ?? i.raw)) +
      (i.list > i.raw ? ' · 称号省 ' + money(i.list - i.raw) : '') +
      ' · 业主 ' +
      displayName(s.players[i.owner]);
    card = '<div class="amount">' + money(p.shield ? 0 : due) + '</div>';
    if (p.relics[2] && !p.shield) action('relic:2', '熔岩龙鳞 · 免租');
    if (p.laugh) action('laugh', '捧腹大笑 · 免租');
    if (g.canGuardRent()) action('guardRent', '举盾挡一半 · 付 ' + money(g.payment(Math.ceil(i.raw / 2), i.owner)));
    action(
      'pay',
      p.shield ? '使用已生效的免租卡' : '支付 ' + money(due),
      p.laugh || g.canGuardRent() ? 'secondary' : 'primary',
    );
  } else if (ph === 'intercept' || ph === 'reveal') {
    title = ph === 'intercept' ? '刀盾狗的抢牌时机' : '轮到' + shortName(a.character) + '翻牌';
    desc =
      ph === 'intercept'
        ? '持刀人可拿走这张未知卡，奖励和惩罚都由抢牌者承担。'
        : '这张牌的效果归最终持有人。';
    card =
      '<div class="cardback">' +
      icon('foot') +
      (s.draw.deck === 'chance' ? '机 会' : '命 运') +
      ' · 卡 背</div>';
    if (ph === 'intercept') {
      action('steal', '举刀抢牌');
      action('passCard', '放弃', 'secondary');
    } else action('flip', '翻开效果卡');
  } else if (ph === 'cardEffect') {
    const d = s.draw,
      e = EVENTS[d.deck][d.index];
    title = e.name;
    desc = (e.bagId ? '可留用 · ' : '即时事件 · ') + e.text;
    if (e.bagId) action('keep', '收入背包');
    if (e.bad && a.guard) action('guard', '刀盾狗之盾 · 免罚');
    if (e.bad && a.eventWard) action('ward', '使用道具护盾');
    action('effect', e.bagId ? '立即使用' : '结算事件', out.length ? 'secondary' : 'primary');
  } else if (ph === 'rice') {
    title = '敲盆收大米饭';
    desc = '每位 ' + money(s.rice.rate) + ' · 剩余 ' + s.rice.payers.length + ' 位游客';
  } else if (ph === 'cable') {
    title = t.name;
    desc = '免费直达' + TILES[p.pos === 9 ? 27 : 9].name + '，途中跳过沿线设施。';
    action('ride', '搭乘索道');
    action('stay', '留在本站', 'secondary');
  } else if (ph === 'debt') {
    title = '待清偿账单';
    desc =
      s.debt.label +
      ' · 应付 ' +
      money(s.debt.amount) +
      '，现金 ' +
      money(p.money) +
      '。可在经营面板抵押或变卖地产、卖出股票。';
    action('settle', '清偿账单', 'primary', p.money < s.debt.amount);
    action('manage', '抵押或变卖', 'secondary');
    action('bankruptcy', '申请破产', 'secondary');
  } else if (ph === 'end') {
    title = '本次行动完成';
    desc = t.name + ' · ' + stat(p);
    const sites = permits(g);
    if (sites.length) action('charter', icon('ticket') + '沿海招商 · ' + sites.length + ' 处', 'secondary charter-action');
    for (const id of g.upgradeSites().filter((id) => !sites.some(o => o.tile.id === id)).slice(0, 3)) {
      const here = id === p.pos,
        lv = s.ownership[id].level;
      action(
        'upgrade:' + id,
        (here ? '' : '途经 · ' + TILES[id].name + ' ') +
          (TILES[id].meal ? '扩建 ' : '建设 ') + (lv + 1) + ' 级 ' + money(g.buildPrice(TILES[id])) +
          (rebate(p,g.buildPrice(TILES[id])) ? ' · 返 ' + money(rebate(p,g.buildPrice(TILES[id]))) : ''),
        'secondary',
      );
    }
    if (p.broker && !stockClosed(s.round)) action('manage', icon('market') + '地质馆 · 九折认购', 'secondary');
    if (h && g.canShop()) action('store', icon('ticket') + '逛补给店', 'secondary');
    const counting = h && autoEnd && !endPending() && endHold !== endKey();
    action('end', '结束回合' + (counting ? '<span class="end-count" id="endCount"></span>' : ' ' + icon('arrow')));
    if (counting) action('holdEnd', '再看看', 'secondary');
  }
  if (h && g.canBank()) action('bankDesk', '银行 · 存取借贷', 'secondary');
  if (!h && !['moving', 'rice'].includes(ph)) desc += '　电脑正在操作。';
  return (
    '<div class="actionbox"><h3>' +
    title +
    '</h3><p>' +
    desc +
    '</p>' +
    card +
    (out.length ? '<div class="controls">' + out.join('') + '</div>' : '') +
    '</div>'
  );
}
function gamePanel() {
  const s = g.s,
    p = g.actor;
  const seats = s.players
    .map(
      (q) =>
        '<button class="seat ' +
        (p.id === q.id ? 'active ' : '') +
        (q.alive ? '' : 'out') +
        '" data-act="seat:' +
        q.id +
        '" style="--seat:' +
        SEATS[q.id] +
        '" title="查看 ' +
        shortName(q.character) +
        ' 的资产">' +
        img(q.character) +
        '<span>' +
        shortName(q.character) +
        '</span><small>' +
        (q.human ? '玩家' : '电脑') +
        ' ' +
        (q.id + 1) +
        (q.alive ? '' : ' · 退场') +
        '</small><b>' +
        money(q.money) +
        '</b></button>',
    )
    .join('');
  const withheld = s.handoff || !privateViewer();
  const heldCount = viewer().heldEvents.length;
  const receipt = s.moveTotal > 0
    ? '<span class="roll-receipt"><span class="dice" aria-hidden="true">' + diceCubes(s.dice, false) +
      '</span>最近掷骰 <b>' + s.dice.join(' + ') + (s.dice.length > 1 ? ' = ' + s.moveTotal : '') + ' 点</b></span>'
    : '';
  const ev = s.parkEvent?.round === s.round && PARK_EVENTS.find((x) => x.id === s.parkEvent.id);
  const watchable = ev && sceneOf(s) && p.human && !s.handoff && !shot &&
    (s.phase === 'roll' || s.phase === 'end') && $('scene').querySelector('canvas');
  const target = g.goal(),
    top = target ? Math.max(...s.players.filter((q) => q.alive).map((q) => g.worth(q))) : 0;
  $('roundInfo').textContent =
    (s.demo === 'trail' ? '探险试玩 · ' : s.demo ? '技能试玩 · ' : '') + '第 ' + s.round + ' / ' + s.maxRounds + ' 轮' +
    (target ? ' · 目标 ' + money(target) + '（最高 ' + money(top) + '）' : '') + (ev ? ' · ' : '');
  if (watchable) {
    const b = document.createElement('button');
    b.id = 'watchEvent';
    b.textContent = ev.name;
    b.title = '切换观景镜头 · ' + ev.text;
    b.setAttribute('aria-label', '切换观景镜头，' + ev.name);
    b.onclick = () => {
      $('parkEventCard').hidden = true;
      if ($('scene').dataset.camera === 'festival') board.home();
      else board.control('view', { mode: 'festival', id: p.pos });
    };
    $('roundInfo').append(b);
  } else if (ev) $('roundInfo').append(ev.name);
  $('roundInfo').title = [target ? '先到达目标净资产 ' + money(target) + ' 的回合结束时收局' : '', ev ? ev.name + '：' + ev.text : '']
    .filter(Boolean).join('\n');
  $('table').dataset.phase = s.handoff ? 'handoff' : s.phase;
  $('panel').innerHTML =
    '<div class="turnbar"><div class="turnhead"><div class="profile">' +
    img(p.character) +
    '<div><small>第 ' +
    (p.id + 1) +
    ' 席 · ' +
    (p.human ? '玩家' : '电脑') +
    '</small><strong>' +
    shortName(p.character) +
    (p.badgeRound ? '<i class="badge-on" title="' + BADGES[p.character].name + '" aria-label="已获园长徽章">★</i>' : '') +
    '</strong><span>' +
    money(p.money) +
    '</span>' + (!withheld && p.title >= 0 ? expeditions.notes(p) : '') + '</div></div></div>' +
    actionBox() +
    '<div class="tools">' +
    btn(
      'inventory',
      icon('bag') + '背包' + (!withheld && heldCount ? ' · ' + heldCount : ''),
      'tool',
      !!withheld,
    ) +
    btn('adventure', icon('egg') + '探险', 'tool', !!withheld) +
    btn('manage', icon('wallet') + '经营', 'tool', !!withheld) +
    '</div></div>' +
    '<div class="ledgerbar"><div class="players">' +
    seats +
    '</div>' +
    btn('log', icon('list') + '流水', 'logbtn') +
    '</div>' +
    '<div class="tinylog">' + receipt + '<span role="status">' + esc(s.handoff ? '等待下一位玩家接手。' : parkLog(s.logs[0]?.text)) + '</span></div>';
  for (const q of s.players) {
    const before = lastMoney[q.id];
    lastMoney[q.id] = q.money;
    if (before === undefined || before === q.money) continue;
    const b = $('panel').querySelector('[data-act="seat:' + q.id + '"] b');
    if (!b) continue;
    const up = q.money > before;
    b.animate?.(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.3)', color: up ? '#2f7a4a' : '#b04a32' },
        { transform: 'scale(1)' },
      ],
      { duration: 720, easing: 'ease-out' },
    );
    const tag = document.createElement('em');
    tag.className = 'seat-delta ' + (up ? 'gain' : 'loss');
    tag.textContent = (up ? '+' : '−') + money(Math.abs(q.money - before));
    b.parentElement.append(tag);
    tag.addEventListener('animationend', () => tag.remove());
  }
}
function feedRows(entries) {
  return entries
    .slice()
    .reverse()
    .map(
      (e) =>
        '<li' + (e.groupId ? ' data-group="' + e.groupId + '"' : '') + '><b>第 ' +
        e.round +
        ' 轮 · 第 ' + (e.seat + 1) + ' 席 · ' +
        esc(shortName(g.s.players[e.seat].character)) +
        '</b>' +
        e.lines.map((line) => '<span>' + esc(parkLog(line)) + '</span>').join('') +
        '</li>',
    )
    .join('');
}
// Keep the full step log in the journal. The pinned view combines consecutive steps
// while preserving the relative order of banking, rent and other decisions.
function updateFeed() {
  const history = g.s.aiHistory;
  const host = $('aiFeed'), list = $('feedList');
  const parkList = $('parkFeedList');
  if (parkList) {
    const feed = g.s.parkFeed || [];
    parkList.innerHTML = feed.length
      ? feed.slice().reverse().map((e) => '<li><b>第 ' + e.round + ' 轮</b> ' + esc(e.text) + '</li>').join('')
      : '<li>暂无园区动态。</li>';
  }
  const hasAi = g.s.players.some((p) => !p.human);
  host.hidden = !hasAi && !(g.s.parkFeed || []).length;
  list.hidden = !hasAi;
  host.querySelector('[data-act="aiJournal"]').hidden = !hasAi;
  host.classList.toggle('pinned', feedOpen);
  host.firstElementChild.setAttribute('aria-expanded', String(feedOpen));
  $('feedChevron').textContent = feedOpen ? '▴' : '▾';
  $('feedDetails').hidden = !feedOpen;
  if (!feedOpen || (lastFeedEntry === history.at(-1) && list.childElementCount)) return;
  lastFeedEntry = history.at(-1);
  const groups = [];
  for (const entry of history) {
    let group = groups.at(-1);
    if (!group || group.round !== entry.round || group.seat !== entry.seat) {
      group = { round: entry.round, seat: entry.seat, groupId: feedGroupIds.get(entry) || nextFeedGroup++, lines: [] };
      groups.push(group);
    }
    feedGroupIds.set(entry, group.groupId);
    for (const line of entry.lines) {
      const step = /^第 (\d+) 步 · (.+?)[，,](.*)$/.exec(line);
      const previous = group.lines.at(-1);
      if (step && previous?.step && +step[1] === previous.step + 1) {
        previous.step = +step[1];
        previous.text = previous.first + ' → ' + step[2] + '（第 ' + step[1] + ' 步，' + step[3] + '）';
      } else group.lines.push({ step: step && +step[1], first: step?.[2], text: line });
    }
  }
  const top = list.getBoundingClientRect().top;
  const anchor = list.scrollTop > 2 && Array.from(list.children).find(
    (row) => row.getBoundingClientRect().bottom > top);
  const anchorY = anchor && anchor.getBoundingClientRect().top;
  list.innerHTML = groups.length
    ? feedRows(groups.map((group) => ({ ...group, lines: group.lines.map((line) => line.text) })))
    : '<li>等待电脑首次行动。</li>';
  if (anchor && anchor.dataset.group) {
    const row = list.querySelector('[data-group="' + anchor.dataset.group + '"]');
    if (row) list.scrollTop += row.getBoundingClientRect().top - anchorY;
    else list.scrollTop = list.scrollHeight;
  }
}
function mapShow(kind) {
  const frame = $('showFrame');
  if (frame.dataset.kind === kind) return;
  frame.dataset.kind = kind;
  frame.hidden = !kind;
  frame.firstElementChild.textContent = { dice: '行动骰', chance: '？ 机会事件', fate: '！ 命运事件' }[kind] || '';
}
function handoffStage() {
  const el = $('handoffStage'), a = g.actor;
  el.hidden = !g.s.handoff;
  if (el.hidden) { el.replaceChildren(); return; }
  el.innerHTML = '<div class="handoff-pass">' + img(a.character) + '<div><small>同屏交接 · 第 ' +
    (a.id + 1) + ' 席</small><h2>请交给' + displayName(a) + '</h2>' +
    btn('accept', '已经接手', 'primary') + '</div></div>';
}
function cardBack(deck, hint) {
  return (
    '<div class="card-side card-back"><span class="card-deck">' +
    (deck === 'chance' ? '机 会' : '命 运') +
    '</span>' +
    icon('foot') +
    '<small>' +
    hint +
    '</small></div>'
  );
}
function cardStage() {
  const el = $('cardStage'),
    s = g.s,
    d = s.handoff ? null : s.draw;
  let key = '',
    html = '';
  if (d && (s.phase === 'intercept' || s.phase === 'reveal')) {
    key = 'back:' + d.deck + ':' + s.phase + ':' + g.actor.human;
    const flippable = s.phase === 'reveal' && g.actor.human;
    html =
      '<div class="card back ' +
      d.deck +
      '"' + (flippable ? ' data-act="flip" role="button" tabindex="0" aria-label="翻开这张牌"' : '') +
      '><div class="card-inner">' +
      cardBack(d.deck, s.phase === 'intercept' ? '持刀人可抢牌' : flippable ? '点击翻牌' : '即将翻开') +
      '</div></div>';
  } else if (d && s.phase === 'cardEffect') {
    const e = EVENTS[d.deck][d.index];
    key = 'face:' + d.deck + ':' + d.index + ':' + d.holder;
    html =
      '<div class="card face ' +
      d.deck +
      '"><div class="card-inner">' +
      cardBack(d.deck, '') +
      '<div class="card-side card-front"><header><span class="card-deck">' +
      (d.deck === 'chance' ? '机会' : '命运') +
      '</span><span class="card-badge ' +
      (e.bagId ? 'keep' : e.bad ? 'bad' : 'now') +
      '">' +
      (e.bagId ? '可留用' : '即时事件') +
      '</span></header><div class="card-art' + (art.cards?.[d.deck + '-' + d.index] ? ' has-img' : '') + '">' +
      cardArt(d.deck + '-' + d.index, effectIcon(e)) +
      '</div><h4>' +
      e.name +
      '</h4><p>' +
      e.text +
      '</p><footer>' +
      displayName(s.players[d.holder]) +
      ' 持有</footer></div></div></div>';
  }
  if (el.dataset.key === key) return;
  const flip = key.startsWith('face:') && el.dataset.key?.startsWith('back:' + d?.deck + ':reveal');
  el.dataset.key = key;
  el.hidden = !html;
  el.innerHTML = html;
  el.classList.toggle('flip', flip);
}
function overlays() {
  const s = g.s,
    p = g.actor,
    ready = s.phase === 'roll' && p.human && !s.handoff;
  $('rollPrompt').hidden = !ready;
  const pick = ready && p.vehicle && !p.skip && !p.forced;
  $('dicePick').hidden = !pick;
  if (pick)
    $('dicePick').innerHTML = '<small>' + VEHICLE_NAMES[p.vehicle] + '</small>' +
      Array.from({ length: VEHICLES[p.vehicle].dice }, (_, i) =>
        btn('diceCount:' + (i + 1), i + 1 + ' 骰', p.diceCount === i + 1 ? 'on' : '')).join('');
  if (ready) {
    $('rollActor').textContent = shortName(p.character) + ' · 轮到你了';
    $('rollLabel').textContent = p.flyWith ? '乘风出发' : p.skip
      ? '结算休养'
      : p.forced
        ? '掷出 ' + p.forced + ' 点'
        : '掷骰出发';
  }
  updateFeed();
  const pace = effectiveSpeed();
  $('speedLabel').textContent = ['慢速', '快进', '极速'][pace] + (pace !== speed ? '·自动' : '');
  $('speedLabel').parentElement.setAttribute('aria-label', '切换行动速度，当前' + SPEEDS[pace]);
  handoffStage();
  cardStage();
  mapShow(s.handoff ? '' : diceDisplayMs ? 'dice' : !$('cardStage').hidden ? s.draw.deck : '');

}
function render() {
  const playing = mode === 'play';
  $('entry').hidden = playing;
  $('table').hidden = !playing;
  if (!playing) {
    lobby();
    return;
  }
  if (shot && (shot.player !== g.s.current || g.s.handoff || !follow || effectiveSpeed() || g.s.phase === 'finished'))
    clearShot(true);
  board.sync(g.s, stepDelay(g.player.human, effectiveSpeed()), shot?.lead);
  if (follow) {
    if (shot) board.control('view', { mode: 'portrait', id: g.player.pos });
    else if (g.s.phase === 'branch' || g.s.phase === 'encounter')
      board.control('view', { mode: g.s.phase === 'branch' ? 'junction' : 'portrait', id: g.player.pos });
    else if (g.s.phase === 'departure' || g.s.phase === 'moving' || diceDisplayMs) board.track(g.player.pos);
    else board.release(1100);
  }
  gamePanel();
  field();
  marketBoard();
  autoStore();
  overlays();
  billStage();
  stepBubble();
  turnSummary();
  parkEventCard();
}
function onSelect(id) {
  selected = id;
  board.select(id);
  field();
}
// Paint the loading card before creating WebGL. The first draw is queued
// by setup. Give the compositor that frame to present the canvas before
// exposing controls or starting a turn, especially on WebKit.
function mountPark(setup, ready) {
  loading = true;
  $('loadingPark').hidden = false;
  $('entry').inert = $('table').inert = true;
  const reveal = () => {
    $('loadingPark').hidden = true;
    $('entry').inert = $('table').inert = false;
    loading = false;
  };
  requestAnimationFrame(() => requestAnimationFrame(() => {
    try {
      setup();
    } catch (error) {
      reveal();
      throw error;
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      reveal();
      ready?.();
    }));
  }));
}
function enterPark(game, intro = false) {
  if (loading) return;
  parkEventSeen = 0;
  close();
  clearTimeout(timer);
  mountPark(() => {
    setGame(game);
    if (intro) board.intro();
  }, () => {
    if (g.s.phase === 'finished') show('results');
    else schedule();
  });
}
function setGame(game) {
  clearShot(true);
  mode = 'play';
  g = game;
  feedOpen = false;
  lastFeedEntry = null;
  $('feedList').replaceChildren();
  diceDisplayMs = 0;
  $('rollStage').hidden = true;
  if (!g.s.handoff && g.s.phase === 'moving' && g.s.moveSteps === 0 && g.s.remaining > 0) presentRoll();
  modal = '';
  lastMoney = [];
  quoteIndex = 0;
  stockLot = 1;
  lastCue = g.s.cue?.id || 0;
  selected = g.player.pos;
  $('entry').hidden = true;
  $('table').hidden = false;
  board ??= createBoard($('scene'), onSelect, boardInfo);
  board.pause(false);
  board.home();
  board.select(selected, false);
  summaryTurn = '';
  lastSeenEntry = g.s.aiHistory.at(-1) || null;
  billKey = '';
  $('billStage').hidden = $('turnSummary').hidden = true;
  save();
  render();
  schedule();
}
function schedule() {
  clearTimeout(timer);
  clearInterval(endTimer);
  endTimer = 0;
  if (loading || mode !== 'play' || modal || document.hidden || g.s.phase === 'finished' || g.s.handoff)
    return;
  if (diceDisplayMs) {
    timer = setTimeout(skipDice, diceDisplayMs);
    return;
  }
  const ph = g.s.phase,
    auto = ['moving', 'departure', 'rice'].includes(ph) || !g.actor.human;
  endCountdown();
  if (!auto) return;
  const pace = effectiveSpeed();
  let delay =
    ph === 'moving'
      ? stepDelay(g.player.human, pace)
      : ph === 'departure'
        ? 180
        : pace === 0
          ? 1250
          : pace === 1
            ? 580
            : 320;
  if (ph === 'reveal' || ph === 'intercept') delay = Math.max(delay, 850);
  if (ph === 'cardEffect') delay = Math.max(delay, 1750);
  if (shot) delay = Math.max(delay, shot.until - performance.now());
  timer = setTimeout(() => change(() => g.aiMove()), delay);
}
document.addEventListener('visibilitychange', schedule);
function change(fn) {
  const s = g.s,
    before = s.phase,
    pos = g.player.pos,
    actor = g.actor.id,
    oldCurrent = s.current,
    cash = s.players.map((p) => p.money),
    guardFee = s.invoice ? g.payment(Math.ceil(s.invoice.raw/2), s.invoice.owner) : 0,
    adventureBefore = s.adventure?.id,
    cueBefore = s.cue?.id;
  const ok = fn();
  if (ok === false) {
    toast('当前条件不满足，请检查余额或使用时机。');
    return false;
  }
  const rolled = ['roll', 'departure'].includes(before) && s.phase === 'moving';
  if (rolled) {
    presentRoll();
    audio.play('roll');
  }
  if (before === 'rent' && s.phase !== 'rent')
    billStamp = s.cue && s.cue.id !== cueBefore && ['laugh', 'scale'].includes(s.cue.kind) ? '免单' : s.cue?.kind === 'shieldRent' && s.cue.id !== cueBefore
      ? '减半' + (s.phase === 'debt' ? ' · 待清偿' : ' · 实付 ' + money(guardFee))
      : '已付';
  if (s.cue && s.cue.id !== lastCue) {
    lastCue = s.cue.id;
    showSkill(s.cue, g.player.pos !== pos && ['moving', 'branch'].includes(before));
    const stopAudio = audio.play(s.cue.kind === 'badge' ? 'bond' : s.cue.kind, (shot?.lead ?? 0) / 1000);
    if (shot) shot.stopAudio = stopAudio;
    if (!shot) toast(s.cue.caption || '索道已抵达');
  } else if (s.adventure && s.adventure.id !== adventureBefore && !s.handoff) {
    audio.play(s.adventure.tone === 'scout' ? 'scout' : 'trail');
    toast(s.adventure.text);
  } else if (['moving', 'branch'].includes(before) && g.player.pos !== pos) audio.play('step');
  else if (['buy', 'rent', 'rice'].includes(before)) audio.play('coin');
  else if (before === 'reveal') audio.play('flip');
  if (
    (s.current === oldCurrent && g.player.pos !== pos) ||
    before === 'roll' ||
    (before === 'end' && s.phase === 'roll')
  ) {
    selected = g.player.pos;
    board.select(selected, false);
  }
  if (
    s.players.filter((p) => p.human).length > 1 &&
    g.actor.human &&
    g.actor.id !== actor &&
    !s.handoff &&
    s.phase !== 'finished'
  )
    s.handoff = { playerId: g.actor.id };
  save();
  render();
  flyCoins(cash, g.player.pos);
  if (s.handoff && modal) close();
  if (s.phase === 'finished') show('results');
  else if (modal) fillModal();
  schedule();
  return true;
}
function disposeCodex() {
  fitting?.dispose();
  fitting = null;
  codex?.dispose();
  codex = null;
}
function mountCodex() {
  disposeCodex();
  const canvas = $('codexCanvas');
  if (!canvas) return;
  codex = createCodex(canvas, codexKind);
  function still() {
    codex = null;
    canvas.hidden = true;
    $('specimenPhoto').hidden = false;
    $('specimenPlay').hidden = true;
  }
  if (!codex) still();
  else canvas.addEventListener('webglcontextlost', () => {
    if (canvas === $('codexCanvas')) {
      disposeCodex();
      still();
    }
  }, { once:true });
}
function presentRoll() {
  diceDisplayMs = showDice($('rollStage'), g.s.dice, displayName(g.player), g.player.reverse, effectiveSpeed(), {
    compact: !g.player.human,
  });
}
function skipDice() {
  if (!diceDisplayMs) return;
  diceDisplayMs = 0;
  $('rollStage').hidden = true;
  mapShow('');
  schedule();
}
function show(name) {
  clearTimeout(timer);
  clearInterval(endTimer);
  endTimer = 0;
  disposeCodex();
  if (mode === 'play') board.pause(true);
  if (modal !== name) $('modalBody').scrollTop = 0;
  modal = name;
  fillModal();
  if (!$('dialog').open) $('dialog').showModal();
}
function close() {
  disposeCodex();
  if ($('dialog').open) $('dialog').close();
  modal = '';
  if (mode === 'play') {
    board.pause(false);
    if (g.s.phase === 'branch' && follow)
      board.control('view', { mode: 'junction', id: g.player.pos });
  }
  schedule();
}
function lobbyMode() {
  clearShot(true);
  close();
  clearTimeout(timer);
  mode = 'lobby';
  diceDisplayMs = 0;
  $('rollStage').hidden = true;
  g = null;
  selected = 1;
  board?.select(null);
  board?.pause(true);
  render();
}
function canOperate() {
  return mode === 'play' && !g.s.handoff && g.actor.id === g.s.current && g.player.human;
}
function editButtons(actions) {
  return '<div class="controls">' + actions.join('') + '</div>';
}
function bankDesk() {
  const p = viewer(),
    closed = bankClosed(g.s.round),
    allowed = canOperate() && g.canBank();
  const reason = closed
    ? '银行本轮休息，第 ' + (g.s.round + 1) + ' 轮恢复营业。'
    : !canOperate()
      ? '请在本人的操作回合办理。'
      : !g.manageable()
        ? '当前地格或移动结算完毕后可办理。'
        : !allowed
          ? '存取和借款需本回合经过或停在银行；提前还款随时可办。'
          : '银行营业中，本回合可办理业务。';
  const loans = p.loans.map((l, i) =>
    '<div class="loan-row"><span><b>' + money(l.principal) + '</b><small>第 ' + l.from + ' 轮借 · 利息 ' + Math.round(l.rate * 100) +
    '% · 第 ' + l.until + ' 轮自动还 ' + money(loanDue(l)) + '</small></span>' +
    btn('repayLoan:' + i, '提前还清 ' + money(loanPayoff(l, g.s.round)), 'minor', !canOperate() || !g.canRepay(i)) + '</div>',
  ).join('');
  return (
    '<section class="item bank-desk"><b>侏罗纪银行</b><p>' +
    reason +
    '</p><div class="bank-balances"><span>现金<b>' +
    money(p.money) +
    '</b></span><span>存款<b>' +
    money(p.deposit) +
    '</b></span><span>待还<b>' +
    money(p.loan) +
    '</b></span></div><label>办理金额 <input id="bankAmount" class="field" type="number" min="1" step="1" value="' +
    esc(bankAmount) +
    '" ' +
    (allowed ? '' : 'disabled') +
    '></label>' +
    editButtons([['deposit', '存入'], ['withdraw', '取出']].map(([k, l]) => btn('bank:' + k, l, 'minor', !allowed))) +
    '<p class="deposit-rate">存款固定利率 <b>每轮 ' + RULES.depositInterest * 100 + '%</b>，每轮开始自动计入存款' +
    (p.deposit ? '；按现有存款，下一轮利息约 ' + money(Math.floor(p.deposit * RULES.depositInterest)) : '') + '。</p>' +
    '<div class="loan-terms" role="group" aria-label="借款期限">' +
    LOAN_TERMS.map((t, i) =>
      btn('bankTerm:' + i, '<b>' + t.rounds + ' 轮</b><small>利息 ' + Math.round(t.rate * 100) + '%</small>',
        'minor' + (bankTerm === i ? ' on' : '')),
    ).join('') +
    '</div><p class="loan-preview">' + loanPreview() + '</p>' +
    editButtons([btn('bank:borrow', '按此期限借款', 'minor', !allowed)]) +
    '<p class="bank-status" role="status">' +
    esc(bankMessage) +
    '</p>' +
    (loans ? '<div class="loan-list"><b>我的贷款</b>' + loans + '</div>' : '') +
    '<small>贷款总额度 ' + money(LOAN_LIMIT) + '，还可借 ' + money(g.loanRoom(p)) +
    '。到期在本人回合开始时自动扣还，现金不足先动用存款。第 3、10、17… 轮银行休息。</small></section>'
  );
}
function loanPreview() {
  const amount = Math.round(Number(bankAmount)),
    t = LOAN_TERMS[bankTerm];
  if (!Number.isSafeInteger(amount) || amount <= 0) return '输入金额后显示还款计划。';
  return '借 ' + money(amount) + '，第 ' + (g.s.round + t.rounds) + ' 轮到期还 ' +
    money(Math.round(amount * (1 + t.rate))) + '，提前还款按已用轮数计息。';
}
function updateBankButtons() {
  const input = $('bankAmount');
  if (!input) return;
  const p = viewer(),
    amount = input.valueAsNumber,
    debt = g.s.phase === 'debt';
  const limits = {
    deposit: debt ? 0 : p.money,
    withdraw: p.deposit,
    borrow: g.loanRoom(p),
  };
  const preview = $('modalBody').querySelector('.loan-preview');
  if (preview) preview.textContent = loanPreview();
  for (const [kind, limit] of Object.entries(limits)) {
    const b = $('modalBody').querySelector('[data-act="bank:' + kind + '"]');
    if (!b) continue;
    b.disabled =
      !canOperate() ||
      !g.canBank() ||
      !Number.isSafeInteger(amount) ||
      amount <= 0 ||
      amount > limit;
    b.title = '当前最多可办理 ' + money(limit);
  }
}
function viewer() {
  const a = g.actor;
  if (a.human) return a;
  return privateViewer() || a;
}
function privateViewer() {
  if (g.s.handoff) return null;
  if (g.actor.human) return g.actor;
  const humans = g.s.players.filter((p) => p.human && p.alive);
  return humans.length === 1 ? humans[0] : null;
}
function marketQuote(m, shares, i) {
  const values = m.history.slice(-12);
  const min = Math.min(...values), max = Math.max(...values);
  const delta = m.price - m.previous;
  const label = delta > 0 ? '涨 ' + delta : delta < 0 ? '跌 ' + -delta : '持平';
  const bars = values.map((n) => '<i style="height:' +
    (max === min ? 50 : 15 + 85 * (n - min) / (max - min)) + '%"></i>').join('');
  const news = m.news && m.news.round >= g.s.round - 1
    ? '<em class="' + (m.news.pct > 0 ? 'up' : 'down') + '">' + esc(m.news.text) + '</em>'
    : '';
  return '<div class="stock-quote"><b>' + esc(m.name) + ' ' + money(m.price) +
    '</b><small class="' + (delta > 0 ? 'up' : delta < 0 ? 'down' : '') + '">' + label +
    ' · 持有 ' + shares + ' 股' + (shares ? ' · 市值 ' + money(shares * m.price) : '') + '</small>' + expeditions.forecastText(g, i) + news + '</div>' +
    '<span class="spark" role="img" aria-label="近期价格 ' + values.join('、') +
    '" title="近期价格 ' + values.join(' → ') + '">' + bars + '</span>';
}
// Landing on the shop (or arriving by card) opens it once for the person playing.
function autoStore() {
  const key = g.s.round + ':' + g.s.current + ':' + g.player.pos;
  if (modal || shopSeen === key || !canOperate() || g.s.phase !== 'end' || !g.canShop()) return;
  shopSeen = key;
  setTimeout(() => {
    if (!modal && mode === 'play' && canOperate() && g.canShop()) show('store');
  }, 650);
}
// Always-visible quote board on the map's right edge; trading still goes through the panel.
function marketBoard() {
  const host = $('marketBoard'),
    s = g.s,
    p = viewer(),
    closed = stockClosed(s.round),
    tradable = canOperate() && g.manageable() && !closed,
    broker = tradable && p.broker,
    rest = (7 - (s.round % 7)) % 7;
  host.hidden = !!s.handoff;
  if (host.hidden) return;
  host.classList.toggle('feed-float', s.players.some((q) => !q.human) && !feedOpen);
  const status = closed
    ? '今日休市 · 已分红'
    : broker
      ? '地质馆 · 九折认购'
      : tradable
        ? '可交易 · ' + rest + ' 轮后分红'
        : canOperate() ? '出发前与行动后可交易' : '轮到自己时可交易';
  const news = s.market
    .filter((m) => m.news && m.news.round >= s.round - 1)
    .sort((a, b) => b.news.round - a.news.round)[0];
  const key = JSON.stringify([marketOpen, s.round, p.id, p.stocks, p.stockBook, status, s.visitors,
    s.market.map((m) => [m.price, m.previous, m.orders, m.news?.text, m.history?.length])]);
  if (key === marketKey) return;
  marketKey = key;
  host.classList.toggle('open', marketOpen);
  const rows = s.market.map((m, i) => {
    const { heat, lift } = forecast(g, i);
    const driver = '<small class="tk-heat">客流 ' + heat + ' · 影响 ' + (lift > 0 ? '+' : '') + lift + '%</small>';
    const delta = m.price - m.previous,
      pct = m.previous ? Math.round((delta / m.previous) * 1000) / 10 : 0,
      dir = delta > 0 ? 'up' : delta < 0 ? 'down' : '',
      values = m.history.slice(-10),
      min = Math.min(...values),
      max = Math.max(...values);
    const bars = values
      .map((n) => '<i style="height:' + (max === min ? 50 : 18 + (82 * (n - min)) / (max - min)) + '%"></i>')
      .join('');
    const pos = stockPosition(g, p, i),
      gain = pos.unrealized;
    const mine = pos.qty
      ? '<span class="tk-hold ' + (gain > 0 ? 'up' : gain < 0 ? 'down' : '') + '">持 ' + pos.qty + ' 股' +
        (pos.average != null
          ? ' · 均价 ' + money(pos.average) + ' · ' + (gain >= 0 ? '+' : '−') + money(Math.abs(gain)) +
            (pos.rate != null ? ' ' + (pos.rate >= 0 ? '+' : '−') + Math.abs(pos.rate).toFixed(1) + '%' : '')
          : '') + '</span>'
      : '';
    return (
      '<li class="' + dir + (pos.qty ? ' held' : '') + '"><button data-act="quote:' + i +
        '" class="tk-name" aria-label="查看' + esc(m.name) + '行情">' + esc(m.name) + driver + '</button>' +
      '<span class="spark" aria-hidden="true">' + bars + '</span>' +
      '<span class="tk-price"><b>' + money(m.price) + '</b><small>' +
      (delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : '— ') + (delta ? Math.abs(pct) + '%' : '持平') +
      '</small></span>' + mine + '</li>'
    );
  });
  const book = s.market.map((_, i) => stockPosition(g, p, i)).filter((o) => o.qty),
    value = book.reduce((n, o) => n + o.value, 0),
    known = book.every((o) => o.unrealized != null),
    pnl = book.reduce((n, o) => n + (o.unrealized || 0), 0);
  const total = book.length
    ? '<p class="tk-total">持仓市值 <b>' + money(value) + '</b>' + (known
      ? ' · ' + (pnl >= 0 ? '浮盈 <b class="up">+' + money(pnl) : '浮亏 <b class="down">-' + money(-pnl)) + '</b>'
      : '') + '</p>'
    : '';
  const arrows = s.market
    .map((m) => '<i class="' + (m.price > m.previous ? 'up' : m.price < m.previous ? 'down' : '') + '">' +
      (m.price > m.previous ? '▲' : m.price < m.previous ? '▼' : '—') + '</i>')
    .join('');
  host.innerHTML =
    '<button class="tk-head" data-act="marketToggle" aria-expanded="' + marketOpen + '">' + icon('market') +
    '<b>园区股市</b>' + (marketOpen ? '<span class="tk-status' + (broker ? ' hot' : '') + '">' + status + '</span>' : '<span class="tk-mini">' + arrows + '</span>') +
    '<span aria-hidden="true">' + (marketOpen ? '▴' : '▾') + '</span></button>' +
    (marketOpen
      ? '<ol class="tk-rows">' + rows.join('') + '</ol>' + total +
        (news ? '<p class="tk-news ' + (news.news.pct > 0 ? 'up' : 'down') + '">' + esc(news.name) + '：' + esc(news.news.text) + '</p>' : '') +
        btn('exchange', tradable ? icon('market') + '买卖股票' : '查看行情', 'tk-trade', !!s.handoff)
      : '');
}
function speciesDetails(info) {
  return '<div class="item"><b>' + info.name + ' · ' + info.group + '</b><p>' +
    info.era + '。' + info.text + '</p><p>' + info.show + '</p></div>' + codexRent(info.tile);
}
function codexRent(id) {
  const t = TILES[id],
    o = g ? g.s.ownership[id] : null;
  const cells = [0, 1, 2, 3, 4, 5]
    .map((L) => '<div' + (o?.level === L ? ' class="now"' : '') + '><dt>' + (L ? L + ' 级' : '空地') + '</dt><dd>' +
      money(Math.round(t.baseRent * [1, 2, 3, 4.2, 5.5, 7][L])) + '</dd></div>')
    .join('');
  return (
    '<div class="item codex-rent"><b>' + String(id + 1).padStart(2, '0') + ' ' + t.name + ' · 购地 ' + money(t.price) +
    ' · 每级加盖 ' + money(Math.ceil((t.price * 0.6) / 10) * 10) + '</b><dl>' + cells + '</dl>' +
    (g ? btn('plot:' + id, '查看完整地价与回本表', 'minor') : '') + '</div>'
  );
}
const LEVEL_LABELS = ['空地', '1 级', '2 级', '3 级', '4 级', '5 级'];
// Land price, building costs and rent by level for one tile.
// 结算页收支明细：已记账的几类收支，加上补齐差额的「其他收支」，合计等于净资产。
function incomeBreakdown(p, total) {
  const st = p.stats || {},
    pf = portfolio(g, p),
    start = g.s.startMoney || 4800;
  const rows = [
    ['过圈收入', st.lapIncome || 0],
    ['收租所得', st.rentReceived || 0],
    ['房租支出', -(st.rentPaid || 0)],
    ['卡牌收入', st.cardIncome || 0],
    ['股票收益', (pf.realized || 0) + (pf.unrealized || 0) + (st.stockIncome || 0)],
    ['技能收益', st.skillIncome || 0],
  ];
  const other = total - start - rows.reduce((n, [, v]) => n + v, 0);
  return [['起始现金', start], ...rows, ['其他收支', other]];
}
function goalLine() {
  const target = g.goal();
  if (!target) return '';
  const reached = g.ranking().filter((p) => p.alive && g.worth(p) >= target);
  return '<p class="goal-line">目标净资产 ' + money(target) + ' · ' +
    (reached.length ? reached.map((p) => displayName(p)).join('、') + ' 达成' : '本局无人达成，按净资产排名') + '</p>';
}
function plotDetail(id) {
  const t = TILES[id],
    o = g.s.ownership[id],
    owner = o && g.s.players[o.player],
    zoneLots = TILES.filter((x) => x.group === t.group && x.kind === 'property' && !x.meal);
  if (t.kind === 'trail') return expeditions.site(g, t);
  const d = trailAt(t);
  const gate = d ? '<div class="inlet-card" style="--ink:' + d.color + '">' +
    '<img class="field-pet" alt="" src="' + art.animals[d.companion] + '">' +
    '<div><strong>从这里进入' + d.name + '</strong><p>' + d.intro + '</p><small>经过时可进岛　·　' +
    d.title + '　·　出口 ' + TILES[d.exit].name + '</small></div>' +
    btn('plot:' + ENTRIES.get(id).id, '看第一站', 'minor') + '</div>' : '';
  const head =
    '<div class="plot-head" style="--zone:' + t.color + '"><span class="plot-no">' + String(id + 1).padStart(2, '0') +
    '</span><div><b>' + t.name + '</b><small>' + ZONES[t.group] + (LANDMARKS[id] ? ' · ' + LANDMARKS[id][0] + '栖息地' : '') +
    '</small></div><span class="plot-owner">' +
    (t.kind !== 'property' ? '公共设施' : owner ? shortName(owner.character) + ' · ' + (t.meal ? '扩建 ' + o.level + ' 级' : LEVEL_LABELS[o.level]) + (o.mortgaged ? ' · 已抵押' : '') : '无主 · 可购买') +
    '</span></div>';
  if (t.kind !== 'property')
    return head + gate + '<div class="item"><p>' + (facility[t.tag] || t.name) + '</p></div>';
  const rows = [],
    up = g.upgradeCost(t),
    max = g.levelCap(id);
  for (let L = 0; L <= max; L++) {
    const invest = g.cost(t, L),
      rent = t.meal ? null : g.baseRent(id, L);
    const fee = t.meal
      ? t.tag === 'cafe'
        ? money(mealFee(id, L)) + ' + 5 点券'
        : '骰点 × ' + (100 + 50 * L) + '<small>（' + money(mealFee(id, L, 1)) + '–' + money(mealFee(id, L, 6)) + '）</small>'
      : money(rent);
    const avg = t.meal ? mealFee(id, L, 3.5) : rent;
    rows.push(
      '<tr' + (o && o.level === L ? ' class="now"' : '') + '><th>' +
      (t.meal ? (L ? '扩建 ' + L + ' 级' : '开业') : L === 5 && LANDMARKS[id] ? '5 级 · 地标' : LEVEL_LABELS[L]) +
      '</th><td>' + money(invest) + '</td><td>' + fee + '</td><td>' + Math.ceil(invest / avg) + ' 次</td></tr>',
    );
  }
  const table =
    '<table class="plot-table"><thead><tr><th>等级</th><th>累计投入</th><th>' + (t.meal ? '每次收费' : '单次租金') +
    '</th><th>回本约需</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>';
  const now = o
    ? '<p class="plot-now">当前挂牌 <b>' +
      (t.tag === 'diner' ? money(g.rent(id, undefined, null, 1)) + '–' + money(g.rent(id, undefined, null, 6)) :
        money(g.rent(id, undefined, null))) + '</b>' +
      (t.meal && g.paired(id) ? '（含双店加成）' : '') +
      (!t.meal && zoneLots.some((x) => x.id !== id && g.s.ownership[x.id]?.player === o.player) ? '（含同区联营加成）' : '') +
      (heatPct(g, id) ? '（含客流加成）' : '') +
      (o.mortgaged ? '（已抵押，租金减半）' : '') + '</p>'
    : '';
  const facts =
    '<dl class="plot-facts"><div><dt>购地价</dt><dd>' + money(t.price) + '</dd></div><div><dt>每级' + (t.meal ? '扩建' : '加盖') +
    '</dt><dd>' + money(up) + '</dd></div><div><dt>变卖回收</dt><dd>' + money(o ? g.saleValue(id) : Math.round(g.cost(t, 0) * RULES.propertySaleRatio)) +
    '</dd></div>' + (o ? '<div><dt>收购作价</dt><dd>' + money(g.takeoverPrice(id)) + '</dd></div>' : '') + '</dl>';
  const zone = t.meal
    ? '<p class="hint">餐厅和咖啡馆归同一人时收费翻倍；最多扩建 ' + MEAL_LEVELS + ' 级。</p>'
    : '<p class="hint">同区联营：同一业主在「' + ZONES[t.group] + '」每多一块住宅，按那块地租金的 35% 加到这里，最多加到本地租金的两倍。本区地产：' +
      zoneLots.map((x) => {
        const xo = g.s.ownership[x.id];
        return x.name + (xo ? '（' + shortName(g.s.players[xo.player].character) + '）' : '');
      }).join('、') + '。</p>';
  return head + gate + expeditions.district(g, t.group) + facts + now + table +
    '<p class="hint">回本表按基础费率计算。客流、园区活动、联营与个人称号会改变实际收支。</p>' + zone;
}
function management() {
  const p = viewer(),
    active = canOperate() && g.manageable(),
    stock = active && !stockClosed(g.s.round),
    shop = active && g.canShop(),
    debt = g.s.phase === 'debt',
    a = g.assets(p);
  return (
    '<div class="item"><b>' +
    displayName(p) +
    ' · 净资产 ' +
    money(a.total) +
    '</b><p>现金 ' +
    money(a.cash) +
    '　存款 ' +
    money(a.deposit) +
    '　贷款 ' +
    money(a.loan) +
    '</p></div>' +
    bankDesk() +
    '<div class="item"><b>园区股市</b><p>' +
    (stockClosed(g.s.round) ? '本轮休市，持股按股价 6% 分红。' : '每第七轮休市分红。') +
    '每级客流给相关股票增加 1% 的涨幅。每净买入 1 股增加 0.5%，净卖出则扣减。买卖影响上限为 ±8%。下轮还有行情波动和新闻，最终价格可能回落。' +
    '</p>' +
    (p.broker && stock ? '<p class="broker-note">' + icon('market') + '地质馆认购：本回合和下回合买入九折。</p>' : '') +
    '<div class="lot-switch" role="group" aria-label="每次交易股数">' +
    [1, 5, 10]
      .map((n) => btn('lot:' + n, n + ' 股', 'minor' + (stockLot === n ? ' on' : '')))
      .join('') +
    '</div>' +
    g.s.market
      .map((m, i) => {
        const unit = p.broker ? Math.round(m.price * 0.9) : m.price;
        return (
          '<div class="row quote-row">' + marketQuote(m, p.stocks[i], i) + '<span>' +
          btn('trade:' + i + ':buy', '买', 'minor', !stock || debt || p.money < unit * stockLot) +
          ' ' +
          btn('trade:' + i + ':sell', '卖', 'minor', !stock || !p.stocks[i]) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>' +
    '<div class="item"><b>名下地产</b>' +
    (g
      .owned(p)
      .map(
        (o) =>
          '<div class="row lot-row"><span>' +
          o.tile.name +
          ' · ' +
          o.level +
          ' 级' +
          (o.mortgaged ? '<em class="pledged">已抵押 · 租金减半</em>' : '') +
          '</span><span class="lot-actions">' +
          (o.mortgaged
            ? btn('redeem:' + o.tile.id, '赎回 ' + money(g.redeemPrice(o.tile.id)), 'minor',
              !(active && g.canRedeem(o.tile.id)))
            : btn('mortgageAsk:' + o.tile.id, '抵押 +' + money(g.mortgageValue(o.tile.id)), 'minor',
              !(active && g.canMortgage(o.tile.id)))) +
          btn('sellAsk:' + o.tile.id, '变卖 ' + money(g.saleValue(o.tile.id)), 'minor', !active) +
          '</span></div>',
      )
      .join('') || '<p>尚未购得地产。</p>') +
    '</div>' +
    '<div class="item"><b>交通工具</b><p>' +
    VEHICLE_NAMES[p.vehicle] +
    ' · 最多 ' +
    VEHICLES[p.vehicle].dice +
    ' 骰，在补给店升级。</p>' +
    editButtons(
      VEHICLES.slice(1).map((v) =>
        btn(
          'vehicle:' + v.id,
          VEHICLE_NAMES[v.id] + ' ' + money(v.price),
          'minor',
          !shop || p.vehicle >= v.id || p.money < v.price,
        ),
      ),
    ) +
    (p.vehicle
      ? editButtons(
          Array.from({ length: VEHICLES[p.vehicle].dice }, (_, i) =>
            btn(
              'diceCount:' + (i + 1),
              i + 1 + ' 骰',
              'minor',
              !active || g.s.phase !== 'roll' || p.diceCount === i + 1,
            ),
          ),
        )
      : '') +
    '</div>'
  );
}
function cardPick(key, index) {
  let opts = [];
  if (key === 'dice' || key === 'block') {
    opts = Array.from({ length: 6 }, (_, i) => [i + 1, i + 1 + ' 步']);
  } else if (key === 'swap') {
    opts = g.swapTargets().map((p) => [p.id, displayName(p)]);
  } else if (['build', 'demolish', 'steal'].includes(key)) {
    opts = g.cardTargets(key).map((p) => [p.id, TILES[p.id].name]);
  }
  return opts.length
    ? '<select class="field" id="target' +
        index +
        '" aria-label="道具目标">' +
        opts.map(([n, l]) => option(n, l, null)).join('') +
        '</select>'
    : '';
}
function cardName(k) {
  return CARD_NAMES[k] || CARDS[k].name;
}
function inventory() {
  const p = viewer(),
    active = canOperate();
  const held = p.heldEvents
    .map((id, i) => {
      const card = BAG_EVENTS.get(id);
      return (
        '<div class="mini-card ' +
        deckOf(card) +
        '"><div class="mini-art">' +
        cardArt(eventKey(card), effectIcon(card)) +
        '</div><div class="mini-text"><b>' +
        card.name +
        '</b><p>' +
        card.text +
        '</p></div>' +
        btn('playHeld:' + i, '使用效果卡', 'minor', !active || !g.canPlayEvent()) +
        '</div>'
      );
    })
    .join('');
  const items = p.cards
    .map(
      (k, i) =>
        '<div class="mini-card item"><div class="mini-art">' +
        (art.cards?.['item-' + k] ? cardArt('item-' + k) : CARDS[k].icon) +
        '</div><div class="mini-text"><b>' +
        cardName(k) +
        '</b><p>' +
        esc(CARDS[k].description.replaceAll('奶币', '元')) +
        '</p></div><div class="row">' +
        (active ? cardPick(k, i) : '') +
        btn('use:' + i, '使用', 'minor', !active || !!g.cardHint(k)) +
        '</div></div>',
    )
    .join('');
  return (
    '<div class="bag-owner">' +
    img(p.character) +
    '<div><b>' +
    displayName(p) +
    '</b><small>' +
    p.tickets +
    ' 点券 · ' +
    stat(p) +
    '</small></div></div>' +
    '<h3>留用效果卡 · ' +
    p.heldEvents.length +
    '</h3><p class="hint">' +
    (held ? '本人回合掷骰前或行动结束前可使用。' : '抽到可留用的事件后，可以将它收入这里。') +
    '</p>' +
    (held || '') +
    '<h3>道具卡 · ' +
    p.cards.length +
    '</h3>' +
    (items || '<p class="hint">背包里还没有道具卡，可以在补给店购买。</p>') +
    '<h3>探险补给店</h3><p class="hint">道具和交通工具在补给店购买。</p>' + btn('store', icon('ticket') + '打开补给店', 'minor')
  );
}
// The supply shop: item cards for tickets and vehicles for cash, open while standing on tile 26.
function storeView() {
  const p = viewer(),
    open = canOperate() && g.canShop(),
    left = Math.max(0, 2 - p.shopUsed),
    full = p.cards.length >= RULES.handLimit;
  const reason = open
    ? '本次还能买 ' + left + ' 张道具卡' + (full ? '，但背包已满' : '') + '。交通工具不限次数。'
    : '停在 26 号探险补给店时才能购买，也可以抽到「补给车直通」直接过来。';
  const items = Object.keys(CARDS)
    .map((k) => {
      const price = g.cardPrice(k),
        owned = p.cards.filter((c) => c === k).length;
      return (
        '<div class="store-card"><span class="mini-art">' +
        (art.cards?.['item-' + k] ? cardArt('item-' + k) : CARDS[k].icon) +
        '</span><div><b>' + cardName(k) + (owned ? '<small>已有 ' + owned + '</small>' : '') + '</b><p>' +
        esc(CARDS[k].description.replaceAll('奶币', '元')) + '</p></div>' +
        btn('shop:' + k, price + ' 点券', 'minor', !open || p.tickets < price || !left || full) +
        '</div>'
      );
    })
    .join('');
  const rides = VEHICLES.slice(1)
    .map((v) => {
      const have = p.vehicle >= v.id;
      return (
        '<div class="store-card ride' + (have ? ' owned' : '') + '"><span class="mini-art ride-icon">' +
        icon(v.id === 1 ? 'bike' : 'jeep') + '</span><div><b>' + VEHICLE_NAMES[v.id] + '</b><p>掷骰前可选 1–' + v.dice +
        ' 颗骰子，走得更快、过圈更多。退场时按半价回收。</p></div>' +
        (have ? '<span class="owned-tag">' + (p.vehicle === v.id ? '已拥有' : '已升级') + '</span>' : btn('vehicle:' + v.id, money(v.price), 'minor', !open || p.money < v.price)) +
        '</div>'
      );
    })
    .join('');
  return (
    '<div class="store-head">' + (art.cards?.shop ? '<img alt="" src="' + art.cards.shop + '">' : '') +
    '<div><b>' + displayName(p) + '</b><p>点券 <b>' + p.tickets + '</b> · 现金 <b>' + money(p.money) + '</b> · 背包 ' +
    p.cards.length + '/' + RULES.handLimit + '</p><small>' + reason + '</small></div></div>' +
    '<h3>交通工具</h3><p class="hint">现在：' + VEHICLE_NAMES[p.vehicle] + '（最多 ' + VEHICLES[p.vehicle].dice + ' 颗骰子）</p>' +
    '<div class="store-list">' + rides + '</div>' +
    '<h3>道具卡</h3><div class="store-list">' + items + '</div>'
  );
}
function fillModal() {
  let title = '',
    body = '';
  $('dialog').dataset.panel = modal.split(':')[0];
  if (modal === 'casting') {
    title = '旅伴手册 · 第 ' + (fittingSeat+1) + ' 席';
    body = fittingRoom(art);
  } else if (modal === 'island') {
    title = '环岛路线图';
    body = expeditions.map(null) + btn('trail', '试玩风蚀峡谷', 'primary') + btn('close', '返回');
  } else if (modal === 'charter') {
    title = '沿海招商';
    body = expeditions.shore(g);
  } else if (modal === 'adventure') {
    title = '探险手册';
    body = expeditions.journal(g, viewer(), canOperate());
  } else if (modal === 'setup') {
    title = '对局设置';
    body =
      '<div class="setup-count"><strong>游客人数</strong><div class="counter">' +
      [2, 3, 4, 5, 6].map((n) => btn('count:' + n, n, n === count ? 'on' : '')).join('') +
      '</div></div><small class="cast-tip">点左侧头像可试动作、看技能和更换旅伴。</small>' +
      Array.from(
        { length: count },
        (_, i) =>
          '<div class="setting seat-setting">' +
          actorButton(chars[i],i) +
          '<strong>第 ' +
          (i + 1) +
          ' 席</strong><select data-seat="' +
          i +
          '" class="field" aria-label="第 ' +
          (i + 1) +
          ' 席角色">' +
          ORDER.map((k) => option(k, CAST[k].name, chars[i])).join('') +
          '</select><select data-human="' +
          i +
          '" class="field" aria-label="第 ' +
          (i + 1) +
          ' 席控制">' +
          option('human', '真人', humans[i] ? 'human' : 'ai') +
          option('ai', '电脑', humans[i] ? 'human' : 'ai') +
          '</select></div>',
      ).join('') +
      '<div class="row">' +
      btn('addAI', '＋ 添加电脑', 'secondary', count >= 6) +
      '<label>轮数 <select id="rounds" class="field">' +
      [10, 20, 30, 50].map((n) => option(n, n + ' 轮', rounds)).join('') +
      '</select></label></div>' +
      '<div class="row"><label>电脑难度 <select id="difficulty" class="field">' +
      Object.entries(LEVEL_NAMES).map(([key, name]) => option(key, name, difficulty)).join('') +
      '</select></label><label>先手 <select id="firstSeat" class="field">' +
      option('fixed', '第一席', randomStart ? 'random' : 'fixed') +
      option('random', '随机抽取', randomStart ? 'random' : 'fixed') +
      '</select></label></div>' +
      '<div class="row"><label>起始现金 <select id="startMoney" class="field">' +
      [3600, 4800, 6400, 8000].map((n) => option(n, n + ' 元', startMoney)).join('') +
      '</select></label></div>' +
      '<div class="row"><label>目标净资产 <select id="goal" class="field">' +
      option(0, '不设目标（按轮数结束）', goal) +
      GOAL_OPTIONS.filter((n) => n >= goalFloor(startMoney)).map((n) => option(n, money(n), goal)).join('') +
      '</select></label></div>' +
      btn('close', '完成设置', 'primary');
  } else if (modal === 'pause') {
    title = '对局菜单';
    body =
      '<p class="hint">' +
      (g.s.demo ? '独立试玩 · 不影响存档' : saveOK ? '当前进度已自动保存' : '浏览器未允许自动保存') +
      '</p>' +
      btn('close', '继续游园', 'primary') +
      btn('speed', '行动速度 · ' + SPEEDS[speed]) +
      btn('autoFast', '电脑自动快进 · ' + (autoFast ? '开' : '关')) +
      btn('follow', '镜头跟随旅伴 · ' + (follow ? '开' : '关')) +
      ($('scene').querySelector('canvas') ? btn('quality', '画质 · ' + qualityChoices[selectedQuality()]) : '') +
      btn('autoEnd', '无事可做时自动结束回合 · ' + (autoEnd ? '开' : '关')) +
      btn('toggleSound', sound ? '关闭音效' : '开启音效') +
      btn('guide', '游园手册') +
      btn('lobby', '返回开始界面');
  } else if (modal === 'demos') {
    title = '探险与技能试玩';
    body = [
      ['trail', '风蚀峡谷 · 翼龙驯服者', '从暴雨峡口掷出 6 点，进岛寻找翼龙幼崽。路上可以补给或寻宝。试玩进度单独运行，不会覆盖存档。'],
      ['meal', '奶蛙 · 双店免租', '掷 6 走到双店餐厅，决定是否免去 1,200 元。'],
      ['rice', '大肥鱼 · 敲盆收米', '过起点敲盆向每位游客收饭钱（这一圈没收到租金时按 1.5 倍），再随机拿到 1 股股票。'],
      ['card', '刀盾狗 · 抢牌与举盾', '在翻牌前决定是否出刀，再看是否值得用盾。'],
      ['bonus', '咕咕嘎嘎 · 奖励骰', '跨过入口，按这次移动骰点数之和领奖，每点 ' + BALANCE.penguinUnit + ' 元，最多按 ' + BALANCE.penguinCap + ' 点算。'],
    ]
      .map(
        ([key, title, txt]) =>
          '<div class="item"><b>' +
          title +
          '</b><p>' +
          txt +
          '</p>' +
          btn(key, '进入试玩', 'secondary') +
          '</div>',
      )
      .join('');
  } else if (modal === 'tiles') {
    title = '园区地格索引';
    body = expeditions.map(g, selected) +
      '<div class="tilegrid">' +
      TILES.map(
        (t) =>
          '<button style="--zone:' +
          t.color +
          '" data-act="plot:' +
          t.id +
          '">' +
          String(t.id + 1).padStart(2, '0') +
          ' ' +
          t.name +
          '</button>',
      ).join('') +
      '</div>';
  } else if (modal === 'guide') {
    title = '游园手册';
    body =
      '<div class="guideart"><span class="kicker">全岛 3D 版 · v' + __VERSION__ + '</span><strong>河谷探险指南</strong><span>环岛 36 站 · 探险 28 站 · 14 种史前动物 · 9 位旅伴</span></div><div class="item"><b>怎么赢</b><p>每人带起始现金（默认 4,800 元，可在设置里调整）和 60 点券入园。掷骰、买地、在自己的地上建设，并向落地的游客收租。到期按存活状态与净资产结算，同分并列；设了目标净资产时，有人达标的那个回合结束就收局。最后一人存活时提前结束。</p></div><div class="item"><b>过圈与经营</b><p>正向走过入口得 400 元和 ' + RULES.startCoupons + ' 点券，并结算角色技能。餐厅按第一枚移动骰 ×（100 + 50 × 扩建级数）元收费，咖啡馆收固定费 300 元起，同主双店翻倍。现金不够时可以在经营面板抵押地产，租金减半，之后可赎回。索道直送对站。翻出可留用效果卡，可以立即使用或收入自己的背包，留到本人回合。罚款、送医等即时事件在翻牌后处理。运行中的对局会在本机自动保存。</p></div>' +
      '<div class="item"><b>四条探险路线</b><p>从侏罗纪餐厅、暴雨峡口、化石勘探站或落石隘口出发，只要还有步数就能选进岛。保留剩余步数，分多回合也能完成。岔口的营地线可领补给金，寻宝线多走一步，有风险也能带回宝物。到达出口后继续环岛。？抽机会，！抽命运。</p>' +
      btn(g ? 'tiles' : 'island', '看路线图', 'minor') + '</div>' +
      '<div class="item"><b>沿海招商</b><p>在入口选择继续环岛，行动结束前可按标价买入这段海岸的空地，或远程扩建本区自有地产。每个入口每圈开放一次，和普通建设共用一次机会。签约带来 1 级客流，扩建带来 2 级。经过多个入口也只能选一处。</p></div>' +
      '<div class="item"><b>伙伴与称号</b><p>足迹加 1 点亲和，相遇加 2 点。每圈同一站的奖励限领一次。3 点解锁称号，6 点升阶。出发前在探险手册切换称号、使用宝物。经过迅猛龙谷可侦察前方六站，本圈还能绕过一次围栏。</p></div>' +
      '<div class="item"><b>谁能从导览中获益</b><p>照护能拿点券并吸引少量客流。开放导览可获得行业股，更多游客也会抬高对手的租金。每级客流给全区地租加 5%，给对应股票下轮行情加 1%。股票也受全体买卖和园区新闻影响。开盘后客流回落一级。</p></div>' +
      '<div class="item"><b>园长徽章</b><p>' + BADGE_GOAL + '</p></div>' +
      ORDER.map(
        (c) =>
          '<div class="item"><b>' +
          CAST[c].name +
          ' · ' +
          CAST[c].skill +
          '</b><p>' +
          CAST[c].rules +
          '</p><p class="upgrade-copy">★ ' + BADGES[c].name + ' · ' + BADGES[c].rule + '</p></div>',
      ).join('') +
      '<p class="hint">拖动棋盘旋转，滚轮缩放，点地格查看地价。键盘聚焦棋盘后，用方向键选格、回车打开索引。对局菜单可开启镜头跟随或电脑自动快进，涉及真人的选择会停下等待。音效为本地合成。基于 taoyuchen74/naiwa-monopoly（MIT）及 Three.js；角色造型参考与制作来源见项目书。</p>';
  } else if (modal === 'replace') {
    title = '重新入园';
    body =
      '<p>开始新局将替换当前正式存档。</p>' +
      btn('new', '开始新局', 'primary') +
      btn('resume', '继续原存档');
  } else if (modal === 'aiJournal') {
    title = '电脑行动记录';
    body = g.s.aiHistory.length
      ? '<ol class="ai-journal">' + feedRows(g.s.aiHistory) + '</ol>'
      : '<p>等待电脑首次行动。</p>';
  } else if (modal === 'bankDesk') {
    title = '银行柜台';
    body = bankDesk();
  } else if (modal === 'exchange') {
    title = '园区股市';
    body = exchange({ g, p: viewer(), i: quoteIndex, lot: stockLot, operate: canOperate(), btn, esc, art });
  } else if (modal === 'manage') {
    title = '经营面板';
    body = management();
  } else if (modal === 'store') {
    title = '探险补给店';
    body = storeView();
  } else if (modal === 'inventory') {
    title = '我的背包';
    body = inventory();
  } else if (modal === 'log') {
    title = '园区流水';
    body = g.s.logs
      .map((l) => '<div class="item"><p>第 ' + l.round + ' 轮</p><b>' + esc(parkLog(l.text)) + '</b></div>')
      .join('');
  } else if (modal === 'results') {
    title = '本局结算';
    const ranked = g.ranking();
    const leaders = g.leaders();
    const podium = '<div class="podium"><div class="podium-portraits">' +
      leaders.map((p) => img(p.character)).join('') + '</div><small>河谷游园社 · 本局冠军</small><h3>' +
      leaders.map((p) => displayName(p) + '（' + (p.id + 1) + ' 席）').join('、') +
      (leaders.length > 1 ? ' 并列第一' : ' 获胜') + '</h3>' + goalLine() + '</div>';
    let rank = 1;
    body = podium + ranked.map((p, i) => {
      if (i && (g.worth(p) !== g.worth(ranked[i - 1]) || p.alive !== ranked[i - 1].alive)) rank = i + 1;
      const a = g.assets(p);
      const parts = [['现金', a.cash], ['存款', a.deposit], ['地产', a.property],
        ['股票', a.stocks], ['车辆', a.vehicle], ['贷款', -a.loan]];
      const breakdown = incomeBreakdown(p, a.total);
      return '<div class="item result-seat"><b>第 ' + rank + ' 名 · ' + displayName(p) +
       '（' + (p.id + 1) + ' 席）</b><strong>净资产 ' + money(a.total) +
       '</strong><p>过圈 ' + p.laps + ' 次 · 地产 ' + g.owned(p).length + ' 处' +
       (p.alive ? '' : ' · 已退场') + '</p>' +
       '<p class="upgrade-copy">称号 ' + friendsMade(p) + '/4 · 满阶 ' + p.affinity.filter(v => v===6).length +
       (p.badgeRound ? ' · ★ ' + BADGES[p.character].name + '触发 ' + p.badgeUses + ' 次' : '') + '</p><dl>' +
       parts.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + money(value) + '</dd></div>').join('') +
       '</dl><details class="breakdown"><summary>收支明细</summary><p class="hint">各项加起来正好等于净资产；其他收支包括罚款、利息、变卖折价等。</p><dl>' +
       breakdown.map(([name, value]) => '<div><dt>' + name + '</dt><dd>' + money(value) + '</dd></div>').join('') +
       '</dl></details></div>';
    }).join('') + btn('rematch', '按本局设置再来一局', 'primary') + btn('lobby', '返回入口');
  } else if (modal === 'bankruptcy') {
    title = '破产清算';
    body =
      '<p>清算自己的资产，按实际可支付金额偿债并退出这一局。</p>' +
      btn('bankrupt', '确认破产', 'primary') +
      btn('close', '继续筹款');
  } else if (modal.startsWith('sellAsk:')) {
    const id = Number(modal.split(':')[1]);
    title = '变卖地产';
    body =
      '<p>将「' +
      TILES[id].name +
      '」按资产价值的 65% 卖回银行' +
      (g.lien(id) ? '，先还抵押款 ' + money(g.lien(id)) + '，实得 ' + money(g.saleValue(id)) : '，得 ' + money(g.saleValue(id))) +
      '。</p>' +
      btn('sell:' + id, '确认变卖', 'primary') +
      btn('manage', '返回经营面板');
  } else if (modal.startsWith('mortgageAsk:')) {
    const id = Number(modal.split(':')[1]);
    title = '抵押地产';
    body =
      '<p>把「' + TILES[id].name + '」抵押给银行，立即获得 ' + money(g.mortgageValue(id)) + '。</p>' +
      '<p class="hint">抵押期间地产仍归你，但租金减半，也不能加盖或拆除。之后可付 ' +
      money(Math.round(g.mortgageValue(id) * REDEEM_RATE)) + ' 赎回；变卖、破产或被收购时先还抵押款。</p>' +
      btn('mortgage:' + id, '确认抵押', 'primary', !g.canMortgage(id)) +
      btn('manage', '返回经营面板');
  } else if (modal.startsWith('plot:')) {
    const id = Number(modal.split(':')[1]);
    title = TILES[id].kind === 'trail' ? '探险站点' : TILES[id].kind === 'property' ? '地价与租金' : '公共设施';
    body = plotDetail(id) + btn('tiles', '返回地格索引') + btn('close', '关闭');
  } else if (modal === 'codex') {
    const info = CODEX.find((c) => c.id === codexKind);
    title = '园区图鉴';
    body =
      '<div class="codex-tabs">' +
      CODEX.map((c) => btn('codexKind:' + c.id, c.name, c.id === codexKind ? 'primary' : 'secondary')).join('') +
      '</div><div class="codex-stage"><canvas id="codexCanvas" tabindex="0" aria-label="' +
      info.name +
      ' 的三维模型"></canvas><img id="specimenPhoto" class="still-life" hidden alt="' +
      info.name + '" src="' + art.animals[info.id] + '"><button id="specimenPlay" class="codex-play" data-act="codexPlay">' +
      icon('play') +
      '看动作</button></div><div id="specimenNotes">' + speciesDetails(info) + '</div>';
  } else if (modal.startsWith('seat:')) {
    const p = g.s.players[+modal.split(':')[1]],
      a = g.assets(p),
      self = p.id === privateViewer()?.id,
      owned = g.owned(p);
    title = displayName(p) + ' 的资产';
    body =
      '<div class="bag-owner">' +
      img(p.character) +
      '<div><b>' +
      displayName(p) +
      '</b><small>第 ' +
      (p.id + 1) +
      ' 席 · ' +
      (p.human ? '玩家' : '电脑') +
      ' · ' +
      (p.alive ? (p.skip ? '休养中' : '在园') : '已退场') +
      '</small></div></div><div class="bank-balances"><span>现金<b>' +
      money(a.cash) +
      '</b></span><span>存款<b>' +
      money(a.deposit) +
      '</b></span><span>贷款<b>' +
      money(a.loan) +
      '</b></span><span class="net">净资产<b>' +
      money(a.total) +
      '</b></span></div><div class="item"><b>园区股市</b>' +
      g.s.market
        .map((m, i) => '<div class="row quote-row">' + marketQuote(m, p.stocks[i], i) + '</div>')
        .join('') +
      '</div><div class="item"><b>名下地产 · ' +
      owned.length +
      ' 处</b>' +
      (owned
        .map(
          (o) =>
            '<div class="row"><span>' +
            o.tile.name +
            ' · ' +
            (o.tile.meal ? '餐饮' : o.level + ' 级') +
            '</span><span>租金 ' +
            money(g.rent(o.tile.id)) +
            '</span></div>',
        )
        .join('') || '<p>尚未购得地产。</p>') +
      '</div><div class="item"><b>背包</b><p>' +
      p.tickets +
      ' 点券 · 道具卡 ' +
      p.cards.length +
      ' 张' +
      (self && p.cards.length ? '（' + p.cards.map(cardName).join('、') + '）' : '') +
      ' · 留用效果卡 ' +
      p.heldEvents.length +
      ' 张' +
      (self && p.heldEvents.length
        ? '（' + p.heldEvents.map((id) => BAG_EVENTS.get(id).name).join('、') + '）'
        : '') +
      '</p></div><div class="item"><b>' +
      CAST[p.character].skill +
      '</b><p>' +
      CAST[p.character].rules +
      '</p></div>' + expeditions.badge(g,p);
  }
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  updateBankButtons();
  if (modal === 'codex') mountCodex();
  else disposeCodex();
  if (modal === 'casting')
    fitting = mountFittingRoom($('modalBody'), { seat:fittingSeat,current:chars[fittingSeat],audio,art });
}
function start(demo) {
  const game = demo === 'trail'
    ? ParkGame.start({ characters: ['whale', 'penguin'], humans: [true, false], demo })
    : ['rice', 'bonus'].includes(demo)
    ? ParkGame.start({
        characters: demo === 'rice' ? ['whale', 'penguin', 'dog', 'frog'] : ['penguin', 'frog'],
        humans: [true, false, false, false],
        demo,
      })
    : demo === 'meal'
      ? ParkGame.start({ characters: ['frog', 'whale'], humans: [true, false], demo })
      : demo === 'card'
        ? ParkGame.start({ characters: ['frog', 'dog'], humans: [false, true], demo })
         : ParkGame.start({ characters: chars.slice(0, count), humans, rounds, difficulty, randomStart, startMoney, goal });
  enterPark(game, true);
}
function act(action) {
  if (loading) return;
  audio.unlock();
  const [key, v, w] = action.split(':');
  if (key === 'canyon' && mode === 'lobby') return start('trail');
  if (key === 'casting' && mode === 'lobby' && +v >=0 && +v < count) {
    fittingSeat = +v;
    fromSetup = modal === 'setup';
    show('casting');
    return;
  }
  if (modal === 'casting' && fitting) {
    if (key === 'tryActor') return fitting.show(v);
    if (key === 'pose') return fitting.pose(v);
    if (key === 'turnFace') return fitting.turn(v);
    if (key === 'pickActor' || key === 'cancelActor') {
      if (key === 'pickActor') {
        chars[fittingSeat] = fitting.character;
        lobby();
      }
      if (fromSetup) show('setup');
      else close();
      (fromSetup ? $('modalBody') : $('coverParty')).querySelector('[data-act="casting:'+fittingSeat+'"]')?.focus();
      return;
    }
  }
  if (key === 'roam' && mode === 'lobby') {
    mode = 'tour';
    $('entry').hidden = true;
    $('table').hidden = false;
    $('table').classList.add('exploring');
    mountPark(() => {
      board ??= createBoard($('scene'), onSelect, boardInfo);
      startRoam(board, art, () => {
        $('table').classList.remove('exploring');
        lobbyMode();
      }, audio);
    });
    return;
  }
  if (key === 'skipSkill' && shot && mode === 'play') {
    clearShot(true);
    render();
    schedule();
    return;
  }
  if (key === 'feed') {
    feedOpen = !feedOpen;
    updateFeed();
    marketBoard();
    return;
  }
  if (key === 'charter') {
    if (g?.actor.human && !g.s.handoff && permits(g).length) show('charter');
    return;
  }
  if (['inventory', 'adventure'].includes(key) && !privateViewer()) return;
  if (key === 'quality') {
    const choices = Object.keys(qualityChoices);
    board.control('quality', choices[(choices.indexOf(selectedQuality()) + 1) % choices.length]);
    fillModal();
    return;
  }
  if (key === 'rematch' && g?.s.phase === 'finished') {
    enterPark(g.rematch(), true);
    return;
  }
  if (key === 'autoFast' || key === 'follow') {
    if (key === 'autoFast') autoFast = !autoFast;
    else {
      follow = !follow;
      if (!follow) board.release(0);
    }
    settings();
    render();
    fillModal();
    return;
  }
  if (key === 'quote' || key === 'exchange') {
    if (g.s.handoff) return;
    if (key === 'quote' && g.s.market[+v]) quoteIndex = +v;
    show('exchange');
    return;
  }
  if (key === 'bankDesk' || key === 'manage') {
    if (g.s.handoff) return;
    bankMessage = '';
  }
  if (key === 'roll' && g?.s.phase !== 'roll') return;
  if (
    [
      'guide',
      'pause',
      'setup',
      'demos',
      'adventure',
      'island',
      'tiles',
      'manage',
      'bankDesk',
      'aiJournal',
      'inventory',
      'log',
      'results',
      'bankruptcy',
      'codex',
      'store',
    ].includes(key) ||
    key === 'sellAsk' ||
    key === 'mortgageAsk' ||
    key === 'seat'
  ) {
    show(action);
    return;
  }
  if (key === 'bankTerm') {
    bankTerm = +v;
    fillModal();
    return;
  }
  if (key === 'plot') {
    selected = +v;
    board.select(selected);
    field();
    show(action);
    return;
  }
  if (key === 'marketToggle') {
    marketOpen = !marketOpen;
    settings();
    marketBoard();
    return;
  }
  if (key === 'lot') {
    stockLot = +v;
    fillModal();
    return;
  }
  if (key === 'holdEnd') {
    endHold = endKey();
    clearTimeout(endTimer);
    render();
    return;
  }
  if (key === 'autoEnd') {
    autoEnd = !autoEnd;
    settings();
    fillModal();
    schedule();
    return;
  }
  if (key === 'codexKind' && modal === 'codex') {
    const info = CODEX.find(c => c.id === v);
    if (!info) return;
    codexKind = v;
    for (const b of $('modalBody').querySelectorAll('.codex-tabs button'))
      b.className = b.dataset.act === action ? 'primary' : 'secondary';
    $('specimenNotes').innerHTML = speciesDetails(info);
    $('specimenPhoto').src = art.animals[v];
    $('specimenPhoto').alt = info.name;
    codex?.show(v);
    return;
  }
  if (key === 'codexPlay') {
    codex?.react();
    return;
  }
  if (key === 'tile') {
    selected = +v;
    board.select(selected);
    field();
    close();
    toast(
      TILES[selected].name +
        ' · ' +
        (facility[TILES[selected].tag] || ZONES[TILES[selected].group]),
    );
    return;
  }
  if (key === 'close') {
    close();
    return;
  }
  if (key === 'count' || key === 'addAI') {
    if (key === 'addAI') {
      if (count === 6) return;
      humans[count] = false;
      count++;
    } else count = +v;
    lobby();
    fillModal();
    return;
  }
  if (key === 'audio' || key === 'toggleSound') {
    sound = !sound;
    settings();
    if (sound) audio.prepare();
    audio.unlock();
    audio.play('coin');
    if (modal) fillModal();
    return;
  }
  if (key === 'start') {
    if (ParkGame.load(read(BANK))) show('replace');
    else start();
    return;
  }
  if (['new', 'meal', 'card', 'rice', 'bonus', 'trail'].includes(key)) {
    start(key === 'new' ? null : key);
    return;
  }
  if (key === 'resume') {
    const stored = ParkGame.load(read(BANK));
    if (stored) {
      if (stored.s.phase !== 'finished' && stored.actor.human &&
          stored.s.players.filter((p) => p.human).length > 1)
        stored.s.handoff = { playerId: stored.actor.id };
      enterPark(stored);
    }
    return;
  }
  if (key === 'lobby') {
    lobbyMode();
    return;
  }
  if (key === 'speed') {
    speed = (speed + 1) % 3;
    settings();
    render();
    if (modal) fillModal();
    schedule();
    toast('行动速度 · ' + SPEEDS[speed]);
    return;
  }
  if (!g || !g.actor.human) return;
  if (key === 'accept' && g.s.handoff?.playerId === g.actor.id) {
    g.s.handoff = null;
    if (g.s.phase === 'moving' && g.s.moveSteps === 0 && g.s.remaining > 0) presentRoll();
    save();
    render();
    schedule();
    return;
  }
  if (g.s.handoff) return;
  const p = g.player;
  const ops = {
    roll: () => g.roll(),
    route: () => g.s.phase === 'branch' && g.step(+v),
    encounter: () => g.encounter(v),
    sign: () => modal === 'charter' && g.sign(+v),
    equip: () => g.equip(+v),
    fly: () => g.fly(v === 'cancel' ? '' : v),
    relic: () => g.useRelic(+v),
    buy: () => g.buy(true),
    skipBuy: () => g.buy(false),
    bid: (v) => g.auctionBid(auctionMinimum(g) + (Number(v) || 0)),
    passBid: () => g.auctionPass(),
    takeEstate: () => g.resolveEstate(true),
    leaveEstate: () => g.resolveEstate(false),
    laugh: () => g.payRent(true),
    pay: () => g.payRent(),
    guardRent: () => g.payRent(false, true),
    steal: () => g.intercept(true),
    passCard: () => g.intercept(false),
    flip: () => g.reveal(),
    guard: () => g.effect('guard'),
    ward: () => g.effect('ward'),
    effect: () => g.effect(),
    keep: () => g.keepEvent(),
    playHeld: () => g.playHeldEvent(+v),
    ride: () => g.cable(true),
    stay: () => g.cable(false),
    end: () => g.end(),
    upgrade: () => g.upgrade(v === undefined ? p.pos : +v),
    settle: () => g.settle(),
    mortgage: () => g.mortgage(+v),
    redeem: () => g.unmortgage(+v),
    bankrupt: () => g.bankrupt(),
    bank: () => {
      const amount = Number(bankAmount);
      if (!Number.isSafeInteger(amount) || amount <= 0 || !canOperate()) return false;
      const ok = g.bank(v, amount, bankTerm);
      bankMessage = ok
        ? { deposit: '已存入', withdraw: '已取出', borrow: '已借入' }[v] + ' ' + money(amount) +
          (v === 'borrow' ? '，第 ' + p.loans.at(-1).until + ' 轮到期还 ' + money(loanDue(p.loans.at(-1))) : '')
        : '金额超过当前可办理额度。';
      return ok;
    },
    repayLoan: () => {
      const ok = g.repayLoan(+v);
      bankMessage = ok ? '已提前还清这笔贷款。' : '现金不足，无法还清这笔贷款。';
      return ok;
    },

    trade: () =>
      g.trade(+v, w === 'buy' ? stockLot : w === 'sell' ? -Math.min(stockLot, p.stocks[+v]) : +w),
    sell: () => g.sell(+v),
    shop: () => g.shop(v),
    vehicle: () => g.vehicle(+v),
    diceCount: () => g.setDiceCount(+v),
    use: () => g.card(+v, $('target' + v) ? Number($('target' + v).value) : undefined),
  };
  if (ops[key]) {
    if (key === 'bankrupt') close();
    if (key === 'sell' || key === 'mortgage') modal = 'manage';
    const ok = change(() => ops[key](v, w));
    if (ok && key === 'sign') {
      close();
      selected = +v;
      board.select(selected, false);
      if (follow) board.control('view', { mode: 'build', id: selected });
      field();
      audio.play('coin');
      toast('沿海招商 · ' + TILES[selected].name + (g.s.ownership[selected].level ? '已扩建' : '已签约'));
    }
    if (ok && modal === 'adventure' && (key === 'fly' || (key === 'relic' && [1, 2].includes(+v)))) close();
    if (['use', 'playHeld'].includes(key) && ok) {
      close();
      toast(key === 'playHeld' ? '效果卡已生效' : '已使用道具');
    }
  }
}
function selectPlot(e) {
  const place = e.target.closest('[data-place]');
  if (modal !== 'tiles' || !place || (e.type === 'keydown' && ![' ', 'Enter'].includes(e.key))) return;
  e.preventDefault();
  act('plot:' + place.dataset.place);
}
$('modalBody').addEventListener('click', selectPlot);
$('modalBody').addEventListener('keydown', selectPlot);
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');

  if (b && !b.disabled) act(b.dataset.act);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'bankAmount') {
    bankAmount = e.target.value;
    bankMessage = '';
    const status = $('modalBody').querySelector('.bank-status');
    if (status) status.textContent = '';
    updateBankButtons();
  }
});
document.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d.seat !== undefined) chars[+d.seat] = e.target.value;
  else if (d.human !== undefined) humans[+d.human] = e.target.value === 'human';
  else if (e.target.id === 'difficulty') difficulty = e.target.value;
  else if (e.target.id === 'firstSeat') randomStart = e.target.value === 'random';
  else if (e.target.id === 'rounds') rounds = +e.target.value;
  else if (e.target.id === 'startMoney') {
    startMoney = +e.target.value;
    if (goal && goal < goalFloor(startMoney)) goal = GOAL_OPTIONS.find((n) => n >= goalFloor(startMoney)) || 0;
  } else if (e.target.id === 'goal') goal = +e.target.value || 0;
  else return;
  lobby();
  if (d.seat !== undefined)
    e.target.closest('.setting').querySelector('.actor-portrait').outerHTML = actorButton(chars[+d.seat],+d.seat);
});
$('close').onclick = close;
$('turnSummary').onclick = () => ($('turnSummary').hidden = true);
$('parkEventCard').onclick = () => ($('parkEventCard').hidden = true);
$('dialog').addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
document.querySelectorAll('[data-cam]').forEach(
  (b) =>
    (b.onclick = () => {
      const k = b.dataset.cam;
      if (k === 'home') {
        board.home();
        if (follow) toast('已回到全岛视角，下次掷骰时继续跟随。');
      } else if (k === 'light') {
        const value = (Number($('scene').dataset.light || 0) + 1) % 3;
        board.control('day', value);
        toast(['日间', '黄昏', '夜游'][value]);
      } else if (k === 'local') board.control('view', { mode: 'tile', id: g.player.pos });
      else if (k === 'labels') board.labels();
      else board.zoom(k === 'plus' ? 1.16 : 1 / 1.16);
    }),
);
$('scene').addEventListener('keydown', (e) => {
  if (e.target !== $('scene') || g?.s.handoff || modal) return;
  const direction = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (direction) {
    e.preventDefault();
    onSelect(direction < 0 ? DEFAULT_BACK.get(selected) : TILES[selected].next[0]);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    show('tiles');
    $('modalBody').querySelector('[data-act="plot:' + selected + '"]')?.focus();
  }
});
$('rollStage').addEventListener('click', (e) => {
  if (e.target.closest('.roll-card')) skipDice();
});
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || $('dialog').open || e.target.closest('input, select, textarea, button'))
    return;
  e.preventDefault();
  if (diceDisplayMs) skipDice();
  else if (shot) act('skipSkill');
  else if (mode === 'play' && !$('rollPrompt').hidden) act('roll');
});
settings();
render();
