// One lasting character upgrade per game. The expedition title can still be
// swapped or put away without losing the two accomplishments.
import { TALENT_VALUES as T } from '../dist/talents.js?v=16';
import { TRAILS, affinityTier } from './expeditions.js';
import { PLACES, money } from './park.js';
import { attract, stockOf } from './visitors.js';

export const BADGE_VALUES = {
  fan: 200,
  patrol: 155,
  rebate: 0.33,
  limit: 300,
  pollen: 45,
  feast: 12,
  tea: 18,
};
const V = BADGE_VALUES;
export const BADGES = {
  frog: {
    name: '全岛笑场',
    rule: '过圈巡演，每种已解锁称号带来 ' + V.fan + ' 元。佩戴称号时，对应探险区客流再升 2 级。',
  },
  dog: { name: '巡护委托', rule: '每次成功截牌或举盾，园区付给你 ' + V.patrol + ' 元巡护费。' },
  naishu: {
    name: '精明采购',
    rule:
      '按标价购地、沿海签约或自费建设，付款后返还实付的 ' +
      Math.round(V.rebate * 100) +
      '%，每笔最多 ' +
      V.limit +
      ' 元。',
  },
  penguin: { name: '满点滑翔', rule: '过圈奖励骰达到 6 点时，额外获得一枚风羽。' },
  whale: { name: '分享午餐', rule: '敲盆时请全岛一起开饭，所有在场玩家各得 ' + V.feast + ' 点券。' },
  naicha: {
    name: '沿途茶会',
    rule: '每次暖心补给为所在片区吸引 2 级客流，再按招徕后的客流每级赚 ' + V.tea + ' 元茶钱。',
  },
  naigou: { name: '寻宝鼻子', rule: '每次在寻宝路线上找到遗物，额外获得 1 股当地股票。' },
  naichong: {
    name: '传粉使者',
    rule: '每圈首次踏上每条支线的足迹站，领 ' + V.pollen + ' 元，带来 1 级客流。',
  },
  naidan: {
    name: '琥珀暖巢',
    rule: '每 ' + 2 * T.naidanEvery + ' 次出发，额外获得一块树脂琥珀，可换加盖卡。',
  },
};
export const BADGE_GOAL = '出发时拥有一处地产并解锁任一称号，角色技能自动升级，本局永久生效。';
export const friendsMade = (p) => p.affinity.filter(affinityTier).length;
export function progress(g, p) {
  const friends = friendsMade(p),
    plots = g.owned(p).length;
  return { friends, plots, ready: !!(friends && plots && !p.badgeRound) };
}
export function validBadge(p, round) {
  const valid = (n) => Number.isSafeInteger(n) && n >= 0;
  const { badgeRound: when = 0, badgeUses: uses = 0 } = p;
  if (!valid(when) || !valid(uses) || when > round) return false;
  return when ? !!p.affinity?.some(affinityTier) : !uses;
}
function log(g, p, message) {
  p.badgeUses++;
  g.log(g.char(p).name + '【' + BADGES[p.character].name + '】' + message);
}
function reward(g, p, amount) {
  p.money += amount;
  if (p.stats) p.stats.skillIncome += amount;
  log(g, p, '+' + money(amount));
}
export function badgeDeparture(g) {
  const p = g.player;
  if (!p.badgeRound) {
    if (!progress(g, p).ready) return;
    p.badgeRound = g.s.round;
    const name = BADGES[p.character].name;
    const msg = g.char(p).name + '获得园长徽章，技能升级为「' + name + '」。';
    g.log(msg);
    g.parkFeed(msg, 'event');
    g.cue('badge', p.id, '技能升级 · ' + name);
  }
  if (p.character === 'naicha' && p.departures % T.naichaEvery === 0) {
    const tile = PLACES[p.pos];
    attract(g, tile.group, 2, '沿途茶会');
    reward(g, p, g.s.visitors[tile.group] * V.tea);
  }
  if (p.character === 'naidan' && p.departures % (2 * T.naidanEvery) === 0) {
    p.relics[0]++;
    log(g, p, '树脂琥珀 +1');
  }
}

export function badgeLap(g, points = 0) {
  const p = g.player;
  if (!p.badgeRound) return;
  if (p.character === 'frog') {
    reward(g, p, V.fan * friendsMade(p));
    if (p.title !== -1) attract(g, TRAILS[p.title].group, 2, '全岛笑场');
  } else if (p.character === 'penguin' && points >= 6) {
    p.relics[1]++;
    log(g, p, '风羽 +1');
  } else if (p.character === 'whale') {
    for (const v of g.s.players) if (v.alive) g.coupons(v, V.feast);
    log(g, p, '在场游客各得 ' + V.feast + ' 点券。');
  }
}

// Called only on the first forward pass through an unclaimed station.
export function badgeVisit(g, tile) {
  const p = g.player;
  if (!p.badgeRound || !tile.stop || p.reverse || p.sites.includes(tile.id)) return;
  if (p.character === 'naichong' && tile.stop === 'track') {
    reward(g, p, V.pollen);
    attract(g, tile.group, 1, '传粉使者');
  } else if (p.character === 'naigou' && tile.stop === 'relic') {
    const i = stockOf(tile.group);
    p.stocks[i]++;
    log(g, p, g.s.market[i].name + ' +1 股');
  }
}
export function patrol(g, p) {
  if (p.character === 'dog' && p.badgeRound) reward(g, p, V.patrol);
}

export const rebate = (p, cost) =>
  p.badgeRound && p.character === 'naishu' ? Math.min(V.limit, Math.round(cost * V.rebate)) : 0;
export function reimburse(g, cost) {
  const n = rebate(g.player, cost);
  if (n > 0) reward(g, g.player, n);
}
