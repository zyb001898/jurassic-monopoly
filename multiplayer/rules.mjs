// The room authenticates the seat and checks the revision before this boundary.
// Only wire commands are decoded here. ParkGame still determines outcomes,
// affordability, valid card targets, penalties, rewards and turn transitions.
import { CARDS } from '../dist/content.js';
import { publicLog } from '../dist/hotseat.js';
import { auctionMinimum, LOAN_TERMS } from '../jurassic/game.js';
import { TRAILS } from '../jurassic/expeditions.js';

const natural = n => Number.isSafeInteger(n) && n >= 0;
const index = word => natural(+word) && String(+word) === word;
const keysOnly = (op, ...allowed) =>
  Object.keys(op).every(k => k === 'action' || allowed.includes(k));

// Restrict the wire surface to actual decision windows. For example roll()
// can also be called by the server during departure, but never by a client.
const finances = ['bank', 'trade', 'sell', 'mortgage'];
const preparation = [...finances, 'redeem', 'repayLoan', 'shop', 'vehicle', 'playHeld', 'use'];
const actions = new Map([
  ['roll', [...preparation, 'roll', 'equip', 'fly', 'relic', 'diceCount']],
  ['branch', ['route']],
  ['encounter', ['encounter']],
  ['excavation', ['dig']],
  ['buy', ['buy', 'skipBuy']],
  ['auction', ['bid', 'passBid']],
  ['estate', ['takeEstate', 'leaveEstate', 'use']],
  ['rent', ['laugh', 'guardRent', 'pay', 'relic']],
  ['intercept', ['steal', 'passCard']],
  ['reveal', ['flip']],
  ['cardEffect', ['effect', 'guard', 'ward', 'keep']],
  ['cable', ['ride', 'stay']],
  ['debt', [...finances, 'settle', 'bankrupt']],
  ['end', [...preparation, 'upgrade', 'sign', 'end']],
]);

function playCard(g, i, op) {
  const key = g.player.cards[i];
  if (!Object.hasOwn(CARDS, key) || !keysOnly(op, 'target')) return false;
  const self = CARDS[key].target === 'self';
  if (self ? Object.hasOwn(op, 'target') : !natural(op.target)) return false;
  return g.card(i, op.target);
}

function perform(g, op) {
  const { action } = op;
  const { phase } = g.s;
  const p = g.player;
  const parts = action.split(':');
  const [key, value, side] = parts;
  if (!actions.get(phase)?.includes(key)) return false;
  const i = Number(value);

  // These are the only three controls that read any additional form values.
  if (key === 'trade') {
    if (parts.length !== 3 || !index(value) || !g.s.market[i] ||
        !['buy', 'sell'].includes(side) || !keysOnly(op, 'lot') || ![1, 5, 10].includes(op.lot))
      return false;
    return g.trade(i, side === 'buy' ? op.lot : -Math.min(op.lot, p.stocks[i]));
  }
  if (key === 'bank') {
    const { amount, term = 1 } = op;
    if (parts.length !== 2 || !['deposit', 'withdraw', 'borrow'].includes(value) ||
        !keysOnly(op, 'amount', 'term') || !natural(amount) || amount === 0 ||
        !natural(term) || term >= LOAN_TERMS.length) return false;
    return g.bank(value, amount, term);
  }
  if (key === 'use') return parts.length === 2 && index(value) && playCard(g, i, op);

  if (!keysOnly(op)) return false;
  switch (action) {
    case 'roll': return g.roll();
    case 'end': return g.end();
    case 'buy': return g.buy(true);
    case 'skipBuy': return g.buy(false);
    case 'bid':
    case 'bid:100':
    case 'bid:500':
      return g.auctionBid(auctionMinimum(g) + (value ? i : 0));
    case 'passBid': return g.auctionPass();
    case 'takeEstate': return g.resolveEstate(true);
    case 'leaveEstate': return g.resolveEstate(false);
    case 'laugh': return g.payRent(true);
    case 'guardRent': return g.payRent(false, true);
    case 'pay': return g.payRent();
    case 'steal': return g.intercept(true);
    case 'passCard': return g.intercept(false);
    case 'flip': return g.reveal();
    case 'effect': return g.effect();
    case 'guard':
    case 'ward': return g.effect(action);
    case 'keep': return g.keepEvent();
    case 'ride': return g.cable(true);
    case 'stay': return g.cable(false);
    case 'settle': return g.settle();
    case 'bankrupt': return g.bankrupt();
    case 'encounter:care':
    case 'encounter:tour': return g.encounter(value);
    case 'fly:cancel': return !!p.flyWith && g.fly('');
    case 'fly:wind':
    case 'fly:feather': return !p.flyWith && g.fly(value);
    case 'dig:done':
    case 'dig:sell':
    case 'dig:donate': return g.dig(value);
    case 'equip:-1': return g.equip(-1);
  }
  if (parts.length !== 2) return false;
  if (key === 'shop') return Object.hasOwn(CARDS, value) && g.shop(value);
  if (!index(value)) return false;
  switch (key) {
    case 'dig': return g.dig(i);
    case 'route': return g.step(i);
    case 'sign': return g.sign(i);
    case 'upgrade': return g.tiles[i]?.kind === 'property' && g.upgrade(i);
    case 'equip': return g.equip(i);
    case 'relic': return !(i === 2 && p.shield) && !(i === 1 && p.flyWith) && g.useRelic(i);
    case 'playHeld': return g.playHeldEvent(i);
    case 'repayLoan': return g.repayLoan(i);
    case 'mortgage': return g.mortgage(i);
    case 'redeem': return g.unmortgage(i);
    case 'sell': return g.sell(i);
    case 'vehicle': return g.vehicle(i);
    case 'diceCount': return i !== p.diceCount && g.setDiceCount(i);
    default: return false;
  }
}

export function applyAction(g, seat, op) {
  // In auctions and interception windows, actor may differ from current.
  if (!natural(seat) || seat !== g.actor?.id || !g.actor.human || !g.actor.alive ||
      !op || typeof op !== 'object' || Array.isArray(op) || !Object.hasOwn(op, 'action') ||
      typeof op.action !== 'string' || op.action.length > 64 ||
      (Object.getPrototypeOf(op) !== Object.prototype && Object.getPrototypeOf(op) !== null))
    return false;
  if (perform(g, op) !== true) return false;
  // Game.end() prepares a hotseat handoff. A remote seat never needs one.
  g.s.handoff = null;
  return true;
}

// A wire view is deliberately not a save. Only fields needed by the game
// renderer or read-only calculations are projected. In particular, the seed,
// future command queue, credentials and any new top-level fields stay local.
const boardKeys = [
  'version', 'parkVersion', 'rules', 'mapVersion', 'talents', 'difficulty', 'firstPlayer',
  'randomStart', 'startMoney', 'round', 'maxRounds', 'current', 'phase', 'dice', 'rolledBy',
  'remaining', 'moveTotal', 'moveSteps', 'ownership', 'blocks', 'pickups', 'market',
  'visitors', 'affinityVersion', 'auction', 'billing', 'debt', 'rice', 'invoice', 'diners',
  'parkEvent', 'parkEventSeq', 'cue', 'cueId', 'adventure', 'adventureSeq', 'winner',
];
const playerKeys = [
  'id', 'character', 'human', 'alive', 'difficulty', 'money', 'tickets', 'deposit', 'loan',
  'loans', 'stocks', 'vehicle', 'diceCount', 'pos', 'history', 'buildSite', 'bankAccess',
  'cardsUsed', 'buildsUsed', 'shopUsed', 'slowTurns', 'departures', 'eventWard', 'insuranceTurns',
  'operatingUntilRound', 'skip', 'spirit', 'spiritTurns', 'shield', 'reverse', 'forced', 'laps',
  'backtracks', 'rentReceived', 'laugh', 'blade', 'guard', 'passedOwn', 'stats', 'affinity',
  'sites', 'permits', 'title', 'flights', 'flying', 'flyWith', 'flightRentFree', 'visits',
  'badgeRound', 'badgeUses', 'scouting',
];
function pick(source, fields) {
  const out = {};
  for (const key of fields) if (Object.hasOwn(source, key)) out[key] = source[key];
  return out;
}

function playerView(p, seat) {
  const out = pick(p, playerKeys);
  const own = p.id === seat;
  for (const k of ['cards', 'heldEvents', 'relics', 'stockTrades'])
    out[k] = own ? p[k] : Array(p[k].length).fill(null);
  out.stockBook = own ? p.stockBook : p.stocks.map(() => ({ cost: null, realized: 0, unpriced: 0 }));
  if (!own) out.flyWith = '';
  return out;
}

export function viewFor(g, seat) {
  const s = g.s;
  const out = pick(s, boardKeys);
  out.handoff = null;
  out.mode = pick(s.mode, ['id', 'rounds', 'allowedCards', 'goal']);
  out.players = s.players.map(p => playerView(p, seat));
  out.draw = s.draw && pick(s.draw, ['deck', 'drawer', 'holder', 'candidates', 'resume']);
  if (s.phase === 'cardEffect') out.draw.index = s.draw.index;
  out.excavation = s.excavation && pick(s.excavation, ['rock', 'prize', 'stock']);

  // Logs are shared even with only one human. Scrub purchases and rewards
  // here, before a spectator ever receives an AI history or a toast.
  const redact = line => {
    let safe = publicLog(s, line, true)
      .replace(/翻开「[^」]+」/g, '翻开效果卡')
      .replace(/把「[^」]+」收入背包/g, '把效果卡收入背包')
      .replace(/用琥珀换到一张园区工程队/g, '用遗物兑换了一张道具卡');
    for (const trail of TRAILS) safe = safe.replaceAll(trail.prize, '探险遗物');
    return safe;
  };
  out.logs = s.logs.map(({ round, text }) => ({ round, text: redact(text) }));
  out.aiHistory = s.aiHistory.map(({ round, seat, lines }) => ({ round, seat, lines: lines.map(redact) }));
  out.parkFeed = s.parkFeed.map(({ round, type, text }) => ({ round, type, text: redact(text) }));
  if (s.adventure?.tone === 'relic' && s.adventure.player !== seat)
    out.adventure = { ...s.adventure, text: '获得探险遗物' };
  return structuredClone(out);
}
