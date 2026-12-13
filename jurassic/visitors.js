import { validPermits } from './coast.js';
import { RULES } from '../dist/rules-config.js';
import { PLACES, ZONES, money } from './park.js';
import { TRAILS, affinityTier, MAX_AFFINITY } from './expeditions.js';
import { HABITATS } from './species.js';

export const SECTORS = [
  { name: '河谷园艺', zone: 1, price: 100 },
  { name: '翼龙索道', zone: 2, price: 100 },
  { name: '化石工坊', zone: 5, price: 100 },
  { name: '古海航运', zone: 4, price: 100 },
  { name: '火山温泉', zone: 3, price: 93 },
  { name: '龙谷保育', zone: 0, price: 126 },
];
export const stockOf = (group) => SECTORS.findIndex((m) => m.zone === group);
export const demand = (orders) => Math.max(-8, Math.min(8, orders * 0.5));
export const RENT_PER_LEVEL = 5;
export const MAX_HEAT = 5;
export const CAMP_CASH = 240;
export const RISK_COST = 180;
export const LUCKY_CASH = 390;
export const heatPct = (g, id) => g.s.visitors[PLACES[id].group] * RENT_PER_LEVEL;
export const forecast = (g, stock) => {
  const m = g.s.market[stock], heat = g.s.visitors[SECTORS[stock].zone];
  return { heat, flow: demand(m.orders), lift: demand(m.orders) + heat };
};
export function prepareIsland(s) {
  s.visitors ??= ZONES.map(() => 0);
  s.adventureSeq ??= 0;
  s.adventure ??= null;
  for (const [i, {price, name}] of SECTORS.entries()) {
    const m = s.market[i] ??= { price, previous: price, history: [price], change: 0 };
    m.name = name;
    m.orders ??= 0;
    m.lastOrders ??= 0;
    m.lastLift ??= 0;
  }
  for (const p of s.players) {
    p.history ??= [];
    p.affinity ??= TRAILS.map(() => 0);
    p.relics ??= TRAILS.map(() => 0);
    p.sites ??= [];
    p.permits ??= [];
    p.title ??= -1;
    p.flights ??= 0;
    p.flying ??= false;
    p.flyWith ??= '';
    p.visits ??= 0;
    p.scouting ??= false;
    p.stockBook ??= p.stocks.map((q) => ({ cost: q ? null : 0, realized: 0, unpriced: 0 }));
    p.stockTrades ??= [];
    while (p.stocks.length < SECTORS.length) p.stocks.push(0);
    while (p.stockBook.length < SECTORS.length) p.stockBook.push({cost: 0, realized: 0, unpriced: 0});
  }
}
const natural = (x) => Number.isSafeInteger(x) && x >= 0;
function vector(v, size, check) {
  return Array.isArray(v) && v.length === size && v.every(check);
}
export function validateIsland(s) {
  const active = s.players[s.current];
  if (['branch','moving','encounter'].includes(s.phase) && (!natural(s.remaining) || s.remaining>24)) return false;
  if (s.phase === 'branch' && (s.remaining < 1 ||
       PLACES[active.pos]?.next?.length !== 2 || active.reverse)) return false;
  if (s.phase === 'encounter' && (PLACES[active.pos]?.stop !== 'bond' ||
       !Array.isArray(active.sites) || !active.sites.includes(active.pos))) return false;
  if (s.visitors != null && !vector(s.visitors, ZONES.length, n => natural(n) && n <= MAX_HEAT)) return false;
  if (!s.market.every(m => Number.isSafeInteger(m.orders ?? 0))) return false;
  return s.players.every((p) => {
    const equipped = p.title ?? -1;
    return natural(p.pos) && !!PLACES[p.pos] && validPermits(p.permits) &&
      (p.affinity == null || vector(p.affinity, TRAILS.length, v => natural(v) && v <= MAX_AFFINITY)) &&
      (p.relics == null || vector(p.relics, TRAILS.length, natural)) &&
      (p.sites == null || (Array.isArray(p.sites) && p.sites.every(k => natural(k) && PLACES[k]))) &&
      (p.history == null || (Array.isArray(p.history) && p.history.every(k => natural(k) && PLACES[k]))) &&
      (equipped === -1 || (natural(equipped) && TRAILS[equipped] && affinityTier(p.affinity?.[equipped]))) &&
      ['','wind','feather'].includes(p.flyWith ?? '') && natural(p.flights ?? 0) &&
      (p.flyWith !== 'wind' || (equipped === 1 && affinityTier(p.affinity[1])>(p.flights??0))) &&
      (p.flyWith !== 'feather' || p.relics?.[1] > 0) &&
      p.stocks.every(natural) && (p.stockBook == null || vector(p.stockBook, p.stocks.length,
        b => b && (b.cost === null || natural(b.cost)) && Number.isSafeInteger(b.realized) && natural(b.unpriced)));
  });
}
export function attract(g, group, count, source) {
  const before = g.s.visitors[group], level = Math.max(0, Math.min(MAX_HEAT, before + count));
  if (level === before) return;
  g.s.visitors[group] = level;
  const msg = source + ' · ' + ZONES[group] + ' 客流 ' + level + ' 级，租金 +' + level * RENT_PER_LEVEL + '%';
  g.parkFeed(msg, 'trade');
  g.log(msg);
}
export function tier(p, i) {
  return p?.title === i ? affinityTier(p.affinity[i]) : 0;
}
export function flightsLeft(p) {
  return Math.max(0, tier(p, 1) - p.flights);
}
export function equip(g, i) {
  const p = g.player;
  if (g.s.phase !== 'roll' || p.flyWith || p.title === i || !Number.isInteger(i) ||
    (i !== -1 && (!TRAILS[i] || !affinityTier(p.affinity[i])))) return false;
  p.title = i;
  g.log(g.char().name + (i === -1 ? '收起了称号。' : '佩戴「' + TRAILS[i].title + '」。'));
  return true;
}
export function readyFlight(g, source) {
  const p = g.player;
  if (g.s.phase !== 'roll' || p.skip || p.flying || !['wind','feather',''].includes(source) ||
      (source === 'wind' && !flightsLeft(p)) || (source === 'feather' && !p.relics[1])) return false;
  p.flyWith = source;
  return true;
}
export function takeFlight(g) {
  const p = g.player, s = g.s;
  if (!p.flyWith) return;
  const die = g.int(6) + 1;
  if (p.flyWith === 'feather') p.relics[1]--;
  else p.flights++;
  p.flyWith = '';
  p.flying = true;
  s.dice.push(die);
  s.moveTotal += die;
  s.remaining += die;
  g.log('翼龙乘风加掷 ' + die + ' 点，本次共走 ' + s.remaining + ' 步，落地免租。');
  g.cue('flight', p.id, '乘风 +' + die + ' · 落地免租');
}
export function useRelic(g, i) {
  const p = g.player, s = g.s;
  if (!Number.isInteger(i) || !p.relics[i]) return false;
  if (i === 2) {
    if (s.phase !== 'rent' || !s.invoice) return false;
    const amount = s.invoice.raw;
    s.invoice = null;
    s.phase = 'end';
    g.log('熔岩龙鳞挡下 ' + money(amount) + ' 账单。');
    g.cue('scale', p.id, '熔岩龙鳞 · 免租');
  } else {
    if (s.phase !== 'roll') return false;
    if (i === 1) return readyFlight(g, 'feather');
    if (i === 0) {
      if (p.cards.length >= RULES.handLimit) return false;
      g.giveCard(p, 'build');
      g.log('用琥珀换到一张园区工程队。');
    } else if (i === 3) {
      p.stocks[3] += 2;
      g.log('星砂贝换到 2 股古海航运。');
    } else return false;
  }
  p.relics[i]--;
  return true;
}

export const DEFAULT_BACK = new Map();
for (const t of PLACES) for (const to of t.next) {
  if (!DEFAULT_BACK.has(to)) DEFAULT_BACK.set(to,t.id);
}
export function reverseStep(p, pos) {
  const prev = p.history[p.history.length - 1];
  return PLACES[prev]?.next.includes(pos) ? prev : DEFAULT_BACK.get(pos);
}
export function itinerary(start, length, risky = false) {
  const path = [];
  let t = PLACES[start];
  for (let n = 0; n < length; n++) {
    path.push(t.id);
    t = PLACES[t.next[risky && t.kind === 'trail' && t.next.length > 1 ? 1 : 0]];
  }
  return path;
}
export function scoutingReport(g) {
  const p = g.player;
  if (!p.scouting) return [];
  const path = itinerary(PLACES[p.pos].next[0],6);
  return path.map((id,i) => {
    const t = PLACES[id], owner = g.s.ownership[id]?.player;
    const risk = owner != null && owner !== p.id;
    return {id, name:t.name, steps:i+1, fence:g.s.blocks[id] !== undefined,
      rent:risk ? g.rent(id,undefined,p,t.tag === 'diner' ? 6 : undefined) : 0,
      fork:t.next.length>1, own:owner===p.id};
  });
}
export function adventureNote(g, tile, text, tone = 'reward') {
  const s = g.s, p = g.player;
  s.adventure = { id: ++s.adventureSeq, player:p.id, tile:tile.id, text, tone, round:s.round };
  g.log(g.char().name + ' · ' + tile.name + ' · ' + text);
}
function befriend(g, t, value) {
  const p = g.player, i = t.trail, before = p.affinity[i], trail = TRAILS[i];
  p.affinity[i] = Math.min(MAX_AFFINITY, before + value);
  const rank = affinityTier(p.affinity[i]), unlocked = rank > affinityTier(before);
  if (unlocked && p.title === -1) p.title = i;
  const caption = (p.affinity[i] === before ? '亲和已满' : '亲和 +' + (p.affinity[i]-before)) +
    (unlocked ? ' · ' + (rank === 2 ? '升阶' : '解锁') + '「' + trail.title + '」' : ' · ' + p.affinity[i] + '/6');
  if (unlocked) {
    g.cue('bond',p.id,caption);
    g.parkFeed(g.char().name + '与' + trail.name + '的伙伴结成羁绊，' + caption, 'event');
  }
  return caption;
}
export function visitSite(g, tile) {
  const p = g.player, s = g.s;
  if (p.reverse || p.sites.includes(tile.id)) return;
  if (HABITATS.get(tile.id)?.group === '海生' && tier(p,3)) {
    const amount = tier(p,3) === 1 ? 150 : 260;
    p.sites.push(tile.id);
    g.income(p, amount, '【古海引航员】');
    adventureNote(g, tile, '古海引航员 +' + money(amount));
  }
  if (HABITATS.get(tile.id)?.id === 'raptor') {
    p.scouting = true;
    p.sites.push(tile.id);
    adventureNote(g, tile, '迅猛龙小队探路 · 可查看前方六格并绕开一处围栏', 'scout');
  }
  if (tile.kind !== 'trail') return;
  p.sites.push(tile.id);
  const t = TRAILS[tile.trail];
  switch (tile.stop) {
    case 'track':
      return adventureNote(g, tile, t.name + ' · ' + befriend(g, tile, 1));
    case 'camp':
      g.income(p, CAMP_CASH, '补给营地');
      return adventureNote(g, tile, '补给金 +' + money(CAMP_CASH));
    case 'hazard':
      if (g.rng() < 0.5) {
        const loss = Math.min(Math.max(0, p.money), RISK_COST);
        p.money -= loss;
        return adventureNote(g, tile, t.risk + ' −' + money(loss), 'loss');
      }
      g.income(p, LUCKY_CASH, t.fortune);
      return adventureNote(g, tile, t.fortune + ' +' + money(LUCKY_CASH));
    case 'relic':
      p.relics[tile.trail]++;
      return adventureNote(g, tile, '获得' + t.prize + ' ×1', 'relic');
    case 'bond':
      s.phase = 'encounter';
      break;
    case 'outlook':
      g.coupons(p, 15);
      return adventureNote(g, tile, '瞭台打卡 · 点券 +15');
  }
}
// Promote the local area for everyone, or quietly care for the animal for a personal reward.
export function encounter(g, choice) {
  const p = g.player, s = g.s, tile = PLACES[p.pos];
  if (s.phase !== 'encounter' || tile.stop !== 'bond' || !['care', 'tour'].includes(choice)) return false;
  const t = TRAILS[tile.trail], tour = choice === 'tour';
  p.visits++;
  attract(g, t.group, tour ? 3 : 1, t.name + (tour ? '开放导览' : '生态修复'));
  if (tour) {
    const index = stockOf(t.group);
    p.stocks[index]++;
    g.log('导览酬谢 · 赠送 1 股' + s.market[index].name + '。');
  } else {
    g.coupons(p, 20);
    g.log('照顾伙伴获得 20 点券。');
  }
  adventureNote(g, tile, befriend(g, tile, 2), 'bond');
  s.phase = 'moving';
  return true;
}
export function autoPath(g) {
  const p = g.player, t = PLACES[p.pos], [a,b] = t.next;
  if (t.stop === 'fork') return p.money < RISK_COST * 2 || g.rng() < .35 ? a : b;
  const side = PLACES[b], coast = PLACES[itinerary(a, g.s.remaining).at(-1)];
  const owner = g.s.ownership[coast.id]?.player;
  if (p.sites.includes(side.id) || (coast.kind === 'bank' && p.loan > 0)) return a;
  if (owner !== undefined && owner !== p.id && !p.flying && !p.shield && !p.laugh) return b;
  const needsLand = coast.kind === 'property' && owner === undefined && g.owned(p).length < 3;
  return g.rng() < (needsLand ? .31 : p.affinity[side.trail] === 6 ? .25 : .68) ? b : a;
}
export function autoPrep(g) {
  const p = g.player;
  if (p.skip) return;
  const ahead = itinerary(PLACES[p.pos].next[0], 6);
  const match = ahead.some(id => HABITATS.get(id)?.group === '植食' && g.s.ownership[id] && g.s.ownership[id].player !== p.id);
  const priority = [
    match && 2, affinityTier(p.affinity[1]) > p.flights && 1, ahead.some(id => HABITATS.get(id)?.group === '海生') && 3, 0, 2,
  ].find(i => i !== false && affinityTier(p.affinity[i]));
  if (priority !== undefined) equip(g,priority);
  if (flightsLeft(p)) readyFlight(g,'wind');
  else if (p.relics[1]) readyFlight(g,'feather');
  if (p.relics[3]) useRelic(g,3);
  if (p.relics[0] && !p.cards.includes('build') && g.cardTargets('build').length) useRelic(g,0);
}
