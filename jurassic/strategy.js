// Computer visitors use the same revealed landing, rent rules, concessions
// and public order flow as a person. No future rolls or other players' cards.
import { stockClosed } from '../dist/rules-config.js';
import { PLACES, money } from './park.js';
import { affinityTier } from './expeditions.js';
import { HABITATS } from './species.js';
import {
  RISK_COST,
  SECTORS,
  stockOf,
  forecast,
  previewWalk,
  itinerary,
  equip,
  flightsLeft,
  flightWaivesRent,
  windLimit,
  readyFlight,
  useRelic,
} from './visitors.js';
import { permits, optionsAt } from './coast.js';
import { rebate } from './badges.js';

export const AI_BUDGET = {
  easy: { buy: 760, build: 1350, takeover: 1100, invest: 4800, lot: 1 },
  normal: { buy: 420, build: 950, takeover: 700, invest: 3800, lot: 2 },
  hard: { buy: 260, build: 680, takeover: 450, invest: 3150, lot: 3 },
};
const limit = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const adjacentBill = (g, trip) => {
  const p = g.player;
  if (!trip.arrival || p.shield || p.laugh || p.relics[2]) return 0;
  const owner = g.s.ownership[trip.tile.id]?.player;
  if (owner == null || owner === p.id) return 0;
  return g.payment(g.rent(trip.tile.id), owner);
};
export function autoPath(g, budget) {
  const p = g.player,
    t = PLACES[p.pos],
    [a, b] = t.next;
  const straight = previewWalk(g, a);
  const rent = adjacentBill(g, straight);
  if (t.stop === 'fork') {
    if (p.money < 2 * RISK_COST || p.sites.includes(b)) return a;
    const risky = previewWalk(g, b);
    const detourCost = adjacentBill(g, risky) - rent;
    if (detourCost > 230) return a;
    if (detourCost < -230) return b;
    const chance = risky.blocked ? 0.19 : p.relics[t.trail] ? 0.32 : 0.67;
    return g.rng() < chance ? b : a;
  }
  if (p.sites.includes(b) || (straight.trail.includes(7) && p.loan > 0)) return a;
  if (rent > Math.min(p.money * 0.38, 430)) return b;
  const venture = PLACES[b].trail;
  const reserve = p.money - rent - budget.buy;
  const canInvest = !p.sites.includes(t.id) && optionsAt(g, t.id).some((o) => o.price <= reserve);
  const buying =
    straight.arrival &&
    straight.tile.kind === 'property' &&
    !g.s.ownership[straight.tile.id] &&
    straight.tile.price <= reserve;
  // Investing early can secure an entire district. A second encounter is
  // attractive while a mastered trail is mostly worth revisiting for relics.
  let explore = [0.68, 0.53, 0.53, 0.213][affinityTier(p.affinity[venture])];
  if (canInvest) explore -= 0.19;
  if (buying && g.owned(p).length < 4) explore -= 0.18;
  if (p.money < budget.build) explore += 0.17;
  if (rent) explore += 0.26;
  if (g.s.blocks[b] !== undefined && !p.scouting) explore -= 0.28;
  return g.rng() < limit(explore, 0.08, 0.94) ? b : a;
}
export function autoEncounter(g) {
  const tile = PLACES[g.player.pos],
    group = tile.group;
  const p = g.player,
    stock = stockOf(group);
  // Caring is worth the extra point when a tour would miss the next rank.
  const points = p.affinity[tile.trail];
  if (affinityTier(points + 2) > affinityTier(points + 1)) return 'care';
  let own = 0,
    theirs = 0;
  for (const [id, o] of Object.entries(g.s.ownership)) {
    if (!o || PLACES[id].group !== group) continue;
    const fee = g.rent(+id, undefined, null, 1);
    if (o.player === p.id) own += fee;
    else theirs += fee;
  }
  if (theirs > own + 240 + p.stocks[stock] * 43 && g.s.visitors[group] < 4) return 'care';
  return own || p.stocks[stock] || g.rng() < 0.45 ? 'tour' : 'care';
}

// Rank both on-site and licensed opportunities. The quoted neighbouring
// rents matter even on plots that produce no immediate cash.
export function chooseProject(g, budget) {
  if (g.s.phase !== 'end' || g.player.buildsUsed) return null;
  const options = permits(g);
  const local = g.upgradeSites().filter((id) => !options.some((o) => o.tile.id === id));
  for (const id of local)
    options.push({ tile: PLACES[id], price: g.buildPrice(PLACES[id]), level: g.s.ownership[id].level + 1 });
  let best = null;
  for (const o of options) {
    const { tile, price, level } = o;
    const net = price - rebate(g.player, price);
    if (g.player.money < price || g.player.money - net < (level ? budget.build : budget.buy)) continue;
    const quote = g.investmentQuote(tile, level);
    const old = level ? g.rent(tile.id, undefined, null, 1) : 0;
    const growth = quote.tariff - old + quote.ownGain - 0.38 * quote.rivalGain;
    const value =
      growth / (net + 240) +
      (level ? 0 : 0.103) +
      0.016 * Math.min(3, g.player.stocks[stockOf(tile.group)]);
    if (value > (best?.value ?? 0)) best = { ...o, value };
  }
  return best;
}
export function develop(g, budget) {
  const pick = chooseProject(g, budget);
  if (!pick) return false;
  return pick.gate !== undefined ? g.sign(pick.tile.id) : g.upgrade(pick.tile.id);
}

// Limit order size and keep a property reserve. Reduce concentrated positions
// on weak guidance, or sell a few shares for near-term bills. A rest day is
// a real closure even for the computer seats.
export function marketOrder(g, budget) {
  const s = g.s,
    p = g.player;
  if (stockClosed(s.round) || !['roll', 'end'].includes(s.phase) || p.aiTradeDone)
    return null;
  const reserve =
    budget.build +
    (p.loans || [])
      .filter((l) => l.until <= s.round + 1)
      .reduce((v, l) => v + Math.round(l.principal * (1 + l.rate)), 0);
  const ownedDistricts = new Set(g.owned(p).map((o) => o.tile.group));
  const candidates = s.market.map((m, i) => {
    const { heat, lift } = forecast(g, i);
    const owned = ownedDistricts.has(SECTORS[i].zone);
    const held = p.stocks[i],
      ratio = m.price / SECTORS[i].price;
    const momentum = limit(m.change / Math.max(1, m.previous), -0.15, 0.15);
    const rotation = (i + p.id + s.round) % s.market.length;
    const score =
      lift +
      0.25 * heat +
      (owned ? 0.65 : 0) +
      momentum * 3 -
      0.17 * held -
      0.81 * Math.max(0, ratio - 1.12) +
      0.018 * rotation;
    return { i, held, score, price: m.price, lift, heat, ratio };
  });
  const orders = candidates.sort((a, b) => a.score - b.score);
  const cut = orders.find(
    (c) => c.held && (p.money < reserve || c.lift <= -2 || (c.held > 2 && c.price > 451)),
  );
  if (cut) {
    const qty = -Math.min(
      cut.held,
      Math.max(1, Math.ceil((reserve - p.money) / cut.price), Math.ceil(cut.held * 0.33)),
    );
    return {
      ...cut,
      qty,
      reason: p.money < reserve ? '预留经营现金' : cut.price > 451 ? '高位减仓' : '净卖出增加',
    };
  }
  if (p.money <= Math.max(reserve, budget.invest)) return null;
  const add = orders.reverse().find((c) => c.price < 470 && c.held < 10 && c.lift >= 0);
  if (!add) return null;
  const lot = add.lift >= 2 ? budget.lot : 1;
  const qty = Math.min(lot, 10 - add.held, Math.floor((p.money - reserve) / add.price));
  if (!qty) return null;
  return {
    ...add,
    qty,
    reason: add.heat ? '看好客流' : add.lift > 0 ? '买盘活跃' : '分散投资',
  };
}

export function invest(g, budget) {
  const order = marketOrder(g, budget);
  if (!order || !g.trade(order.i, order.qty)) return false;
  g.player.aiTradeDone = true;
  const { name } = g.s.market[order.i];
  const { price } = g.player.stockTrades[0];
  g.log(order.reason + ' · ' + name + '每股 ' + money(price));
  return true;
}

// Free builders have a range limit but do not use the regular build slot.
// Exchange amber only once a suitable lot is in range.
function sendBuilders(g) {
  const p = g.player;
  if (!p.cards.includes('build') && !p.relics[0]) return;
  let best = null;
  for (const { id, level } of g.cardTargets('build')) {
    const q = g.investmentQuote(PLACES[id], level + 1);
    const gain = q.tariff - g.rent(id, level, null, 1) + q.ownGain - 0.38 * q.rivalGain;
    if (gain > (best?.gain ?? 0)) best = { id, gain };
  }
  if (!best) return;
  if (!p.cards.includes('build') && !useRelic(g, 0)) return;
  g.card(p.cards.indexOf('build'), best.id);
}

export function autoPrep(g) {
  const p = g.player;
  if (p.skip) return;
  const ahead = itinerary(PLACES[p.pos].next[0], 6);
  const match = ahead.some(
    (id) => HABITATS.get(id)?.group === '植食' && g.s.ownership[id] && g.s.ownership[id].player !== p.id,
  );
  const priority = [
    match && 2,
    windLimit(p.affinity[1]) > p.flights && 1,
    ahead.some((id) => HABITATS.get(id)?.group === '海生') && 3,
    0,
    2,
  ].find((i) => i !== false && affinityTier(p.affinity[i]));
  if (priority !== undefined) equip(g, priority);
  if (flightsLeft(p)) readyFlight(g, 'wind');
  else if (p.relics[1]) readyFlight(g, 'feather');
  if (p.relics[3]) useRelic(g, 3);

  sendBuilders(g);
  for (const key of ['ward', 'shield']) {
    if (!p.cards.includes(key) || g.cardHint(key)) continue;
    if (
      key === 'shield' &&
      (flightWaivesRent(p) ||
        p.laugh ||
        p.relics[2] ||
        !ahead.some((id) => {
          const owner = g.s.ownership[id]?.player;
          return owner != null && owner !== p.id && g.rent(id) > 0;
        }))
    )
      continue;
    g.card(p.cards.indexOf(key));
  }
}
