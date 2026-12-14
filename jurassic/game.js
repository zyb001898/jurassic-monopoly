import { Game } from '../dist/engine.js';
import { startExcavation, validExcavation, dig, autoDig } from './excavation.js';
import { RULES, bankClosed, stockClosed } from '../dist/rules-config.js';
import { modeConfig } from '../dist/modes.js';
import { auctionMinimum, startAuction } from '../dist/commerce.js';
import { permits, covers, grantPermit, optionsAt } from './coast.js';
import { AI_BUDGET, autoPrep, autoPath, autoEncounter, develop, invest } from './strategy.js';
import { badgeDeparture, badgeLap, badgeVisit, patrol, rebate, reimburse, validBadge } from './badges.js';
import { TRAILS, BUILD_DISCOUNT, HERBIVORE_DISCOUNT } from './expeditions.js';
import { SECTORS, MAX_HEAT, prepareIsland, validateIsland, reverseStep, visitSite, tier, attract, forecast, heatPct,
  takeFlight, encounter, equip, useRelic, readyFlight } from './visitors.js';
import { CAST, PLACES as TILES, EVENTS, BAG_EVENTS, ORDER, VEHICLE_NAMES, PARK_EVENTS, HERBIVORE_LANDS, money } from './park.js';

export const MEAL_LEVELS = 3,
  DIVIDEND_RATE = 0.06,
  CAFE_COUPONS = 5;
// 银行贷款：借款时选定期限，到期在本人回合开始时自动扣还；期限越长总利息越高。
export const LOAN_TERMS = [
    { rounds: 5, rate: 0.2 },
    { rounds: 10, rate: 0.35 },
    { rounds: 15, rate: 0.55 },
  ],
  LOAN_LIMIT = 3000,
  SHOP_TILE = 25,
  MARKET_SWING = 0.1,
  PARK_EVENT_CHANCE = 0.3,
  RUSH_RATE = 1.5;
export const loanDue = (l) => Math.round(l.principal * (1 + l.rate));
// Interest accrues evenly over the term, at least one round's worth.
export function loanPayoff(l, round) {
  const term = Math.max(1, l.until - l.from),
    used = Math.min(term, Math.max(1, round - l.from));
  return Math.round(l.principal * (1 + (l.rate * used) / term));
}
// 行业新闻：每轮开盘有一定概率触发，单支股票额外涨跌 10%–20%。
const MARKET_NEWS = [
  ['园艺博览会订单爆满', '苗圃遭遇霜冻'],
  ['索道新线获批', '索道停运检修'],
  ['化石复制品热销', '展品鉴定出现争议'],
  ['潟湖航线旺季加班', '台风季船班停航'],
  ['温泉旅舍假期订满', '火山步道临时封闭'],
  ['保育基金获新赞助', '幼龙救护成本上升'],
];
// Character numbers, tuned with tools/balance-sim.mjs (4-player AI games).
export const BALANCE = { riceFloor: 170, ricePortions: 3, riceDouble: true, riceBoost: 1.5, penguinUnit: 200, penguinCap: 6, dogEvery: 5, riceStocks: 1, riceShares: 1 };
// 抵押：银行按当前造价的一半放款，赎回付 110%；园区稽查按净资产 3% 与 200 元取高。
export const MORTGAGE_RATE = 0.5,
  REDEEM_RATE = 1.1,
  AUDIT_RATE = 0.03;
// 目标净资产模式：目标至少是起始现金的 1.5 倍，界面只给整数档位。
export const GOAL_OPTIONS = [10000, 15000, 20000, 30000];
export const goalFloor = (cash) => Math.ceil((cash * 1.5) / 1000) * 1000;
const emptyStats = () => ({ rentReceived: 0, rentPaid: 0, cardIncome: 0, stockIncome: 0, skillIncome: 0, lapIncome: 0 });
// 餐厅按计餐骰收费，咖啡馆收固定费并送咖啡券；两店同主时翻倍。
export function mealFee(id, level = 0, die = 1, paired = false) {
  const fee = TILES[id].tag === 'cafe' ? 300 + 100 * level : die * (100 + 50 * level);
  return fee * (paired ? 2 : 1);
}
export function mealFormula(id, level, die, paired) {
  const unit = TILES[id].tag === 'cafe' ? null : 100 + 50 * level;
  return (unit ? die + ' × ' + unit : '固定 ' + money(300 + 100 * level)) + (paired ? ' × 2（双店）' : '');
}
export class ParkGame extends Game {
  static start({
    characters = ORDER.slice(0, 4),
    humans = [true, false, false, false],
    rounds = 30,
    difficulty = 'normal',
    randomStart = false,
    startMoney = 4800,
    goal = 0,
    seed = Date.now(),
    demo = null,
  } = {}) {
    if (characters.length < 2 || characters.length > 6 || characters.some((c) => !CAST[c]))
      throw Error('角色设置有误');
    goal = goal > 0 ? Math.max(goal, goalFloor(startMoney)) : 0;
    const goalMode = goal > 0;
    const mode = goalMode
      ? modeConfig({ id: 'standard', rounds, cash: startMoney, tickets: 60 })
      : undefined;
    if (mode && goalMode) mode.goal = { type: 'netWorth', target: goal };
    const s = Game.create({
      playerCount: characters.length,
      seatTypes: characters.map((_, i) => (humans[i] ? 'human' : 'ai')),
      rounds,
      randomStart,
      difficulty,
      seed,
      startingCash: startMoney,
      startingTickets: 60,
      mode,
    }).s;
    Object.assign(s, {
      parkVersion: 1,
      maxRounds: rounds,
      randomStart,
      startMoney,
      demo,
      logs: [],
      aiHistory: [],
      cue: null,
      cueId: 0,
      invoice: null,
      draw: null,
      rice: null,
      billing: null,
      excavation: null,
      diners: {},
      parkEvent: null,
      parkEventSeq: 0,
      parkFeed: [],
    });
    s.mode.rounds = rounds;
    s.players.forEach((p, i) =>
      Object.assign(p, {
        character: characters[i],
        money: startMoney,
        laps: 0,
        backtracks: 0,
        rentReceived: 0,
        laugh: characters[i] === 'frog' ? 1 : 0,
        blade: 0,
        guard: characters[i] === 'dog' ? 1 : 0,
        heldEvents: [],
        passedOwn: [],
        stats: emptyStats(),
        loans: [],
        pendingDraw: null,
      }),
    );
    prepareIsland(s);
    for (const id in s.ownership) if (s.ownership[id]) s.ownership[id].mortgaged ??= false;
    const g = new ParkGame(s);
    g.log('园区开门，每位游客带着 ' + money(startMoney) + ' 和 60 点券出发。');
    if (randomStart) g.log('随机先手：第 ' + (s.current + 1) + ' 席' + g.char().name + '先出发。');
    if (demo === 'trail') {
      g.player.pos = TRAILS[1].gate;
      g.player.forced = 6;
      g.log('风蚀峡谷试玩 · 掷出 6 点，选择进岛，再决定要不要攀上崖巢。');
    }
    if (demo === 'meal') {
      g.player.pos = 35;
      g.player.forced = 6;
      for (const id of [5, 21])
        s.ownership[id] = { player: 1, level: 0, buildingType: 'residence' };
      g.log('双店免租试玩：下一步过起点，掷 6 后到达餐厅。');
    }
    if (demo === 'rice' || demo === 'bonus') {
      g.player.pos = 35;
      g.player.forced = 1;
      g.log('技能试玩：跨入园区入口，结算完整一圈。');
    }
    if (demo === 'card') {
      g.player.pos = 11;
      s.players[1].blade = 1;
      s.players[1].guard = 1;
      g.drawCard('fate', 0);
    }
    if (demo === 'museum') {
      g.player.pos = 33;
      startExcavation(g);
      g.s.excavation.rocks = ['plant', 'skull', 'amber'];
    }
    return g;
  }
  static load(s) {
    if (
      s?.parkVersion !== 1 ||
      !Array.isArray(s.players) ||
      s.players.length < 2 ||
      s.players.length > 6 ||
      !s.players[s.current] ||
      !s.players.every((p, i) => p?.id === i && Object.hasOwn(CAST, p.character) &&
        TILES[p.pos] && Number.isFinite(p.money) && Array.isArray(p.cards) &&
        Array.isArray(p.stocks) && p.stocks.length === s.market?.length) ||
      !Array.isArray(s.market) || ![4, SECTORS.length].includes(s.market.length) ||
      !s.market.every((m) => m && Number.isFinite(m.price) &&
        (m.previous == null || Number.isFinite(m.previous)) &&
        (m.history == null || (Array.isArray(m.history) && m.history.every(Number.isFinite)))) ||
      !s.ownership || !s.blocks || !Array.isArray(s.dice) ||
      !Array.isArray(s.logs)
    )
      return null;
    if (['intercept', 'reveal', 'cardEffect'].includes(s.phase)) {
      const d = s.draw;
      if (!d || !Object.hasOwn(EVENTS, d.deck) || !EVENTS[d.deck][d.index] ||
          !s.players[d.holder] || !Array.isArray(d.candidates) ||
          (s.phase === 'intercept' && !s.players[d.candidates[0]])) return null;
    }
    if ((s.phase === 'auction' && !s.players[s.auction?.actor]) ||
        (s.phase === 'debt' && !s.debt) || (s.phase === 'rent' && !s.invoice) ||
        (s.phase === 'rice' && !Array.isArray(s.rice?.payers))) return null;
    for (const p of s.players) {
      if (p.heldEvents === undefined) p.heldEvents = [];
      if (!Array.isArray(p.heldEvents) || !p.heldEvents.every((id) => BAG_EVENTS.has(id)))
        return null;
    }
    if (!validateIsland(s) || !validExcavation(s) || !s.players.every(p=>validBadge(p,s.round))) return null;
    prepareIsland(s);
    s.excavation ??= null;
    s.difficulty ??= 'normal';
    s.randomStart ??= false;
    s.startMoney ??= 4800;
    s.diners ??= {};
    s.parkEvent ??= null;
    s.parkEventSeq ??= 0;
    s.parkFeed ??= [];
    for (const p of s.players) {
      p.difficulty ??= s.difficulty;
      p.passedOwn ??= [];
      delete p.broker;
      delete p.brokerTurns;
      p.pendingDraw ??= null;
      p.stats = { ...emptyStats(), ...(p.stats || {}) };
      p.loans ??= p.loan > 0 ? [{ principal: p.loan, rate: 0, from: s.round, until: s.round + 10 }] : [];
      if (!Array.isArray(p.loans) || !p.loans.every((l) => l && Number.isSafeInteger(l.principal) &&
        l.principal > 0 && Number.isFinite(l.rate) && Number.isInteger(l.from) && Number.isInteger(l.until)))
        return null;
    }
    for (const m of s.market) {
      m.previous ??= m.price;
      m.history ??= [m.price];
    }
    for (const id in s.ownership) {
      if (s.ownership[id]) s.ownership[id].mortgaged ??= false;
    }
    s.aiHistory ??= [];
    if (!Array.isArray(s.aiHistory)) return null;
    s.aiHistory = s.aiHistory
      .slice(-80)
      .filter(
        (entry) =>
          entry &&
          Number.isInteger(entry.round) &&
          Number.isInteger(entry.seat) &&
          s.players[entry.seat] &&
          Array.isArray(entry.lines) &&
          entry.lines.every((line) => typeof line === 'string'),
      );
    return new ParkGame(s);
  }
  rematch() {
    const { players, maxRounds, randomStart, difficulty, demo, startMoney } = this.s;
    const goal = this.s.mode?.goal?.type === 'netWorth' ? this.s.mode.goal.target : 0;
    return ParkGame.start({
      characters: players.map((p) => p.character),
      humans: players.map((p) => p.human),
      rounds: maxRounds, randomStart, difficulty, demo, startMoney, goal,
    });
  }
  // 出发结算之后再发放本作角色的出发奖励。
  roll(...args) {
    const p = this.player,
      fresh = !p.talentReady;
    const ok = super.roll(...args);
    if (ok && this.s.phase === 'moving') {
      this.s.rolledBy = this.s.current;
      takeFlight(this);
    }
    if (ok && fresh && p.talentReady) badgeDeparture(this);
    if (ok && fresh && p.talentReady && p.character === 'dog' && p.departures % BALANCE.dogEvery === 0) {
      p.blade++;
      p.guard++;
      this.log('刀盾狗第 ' + p.departures + ' 次出发，获得一把刀和一面盾。');
    }
    return ok;
  }
  startAuction() {
    return startAuction(this, true);
  }
  get tiles() {
    return TILES;
  }
  char(p = this.player) {
    return CAST[p.character];
  }
  routes(pos, { reverse = false } = {}) {
    return reverse ? [reverseStep(this.player, pos)] : TILES[pos].next;
  }
  equip(i) { return equip(this,i); }
  fly(source) { return readyFlight(this,source); }
  encounter(choice) { return encounter(this,choice); }
  useRelic(i) { return useRelic(this,i); }
  buildPrice(t, type) {
    return Math.ceil(super.buildPrice(t, type) * (100 - BUILD_DISCOUNT[tier(this.player, 0)]) / 100);
  }
  log(msg) {
    super.log(
      msg
        .replaceAll('奶币', '元')
        .replaceAll('奶家股市', '园区股市')
        .replaceAll('奶家大富翁', '园区大富翁')
        .replaceAll('奶蛙自行车', VEHICLE_NAMES[1])
        .replaceAll('奶罐小车', VEHICLE_NAMES[2]),
    );
  }
  cue(kind, player = this.s.current, caption = '') {
    this.s.cue = { kind, player, caption, id: ++this.s.cueId };
  }
  get actor() {
    const s = this.s;
    const id =
      s.phase === 'intercept'
        ? s.draw.candidates[0]
        : ['reveal', 'cardEffect'].includes(s.phase)
          ? s.draw.holder
          : s.phase === 'auction'
            ? s.auction.actor
            : s.current;
    return s.players[id];
  }
  // Dining venues expand twice; ordinary lots keep the upstream five levels.
  buildingLimit(o) {
    if (o.mortgaged) return o.level;
    return o.tile?.meal ? MEAL_LEVELS : super.buildingLimit(o);
  }
  levelCap(id) {
    return TILES[id]?.meal ? MEAL_LEVELS : 5;
  }
  // Price a proposed lot with the ordinary rent rules, including the impact
  // of a new neighbour on other lots. No events, transactions or RNG draws.
  investmentQuote(tile, level) {
    const { id, group } = tile, p = this.player;
    const visitors = this.s.visitors.slice();
    visitors[group] = Math.min(MAX_HEAT, visitors[group] + (level ? 2 : 1));
    const ownership = {
      ...this.s.ownership,
      [id]: { player:p.id, buildingType:'residence', ...this.s.ownership[id], level },
    };
    const view = new ParkGame({ ...this.s, ownership, visitors });
    const tariff = view.rent(id, level, null, 1);
    let ownGain = 0, rivalGain = 0;
    for (const [key, o] of Object.entries(ownership)) {
      if (!o || +key === id || TILES[key].group !== group) continue;
      const delta = view.rent(+key, undefined, null, 1) - this.rent(+key, undefined, null, 1);
      if (o.player === p.id) ownGain += delta;
      else rivalGain += delta;
    }
    return { tariff, ownGain, rivalGain, heat:visitors[group] };
  }
  // A shore permit shares the normal once-per-turn build action. A new
  // concession costs the full list price and opens at level zero.
  sign(id) {
    const offer = permits(this).find(o => o.tile.id === id);
    if (!offer?.affordable) return false;
    if (offer.level) return this.upgrade(id);
    const { tile, price } = offer, p = this.player;
    p.money -= price;
    p.buildsUsed++;
    this.s.ownership[id] = {player:p.id, level:0, buildingType:'residence', mortgaged:false};
    const msg = this.char().name + '沿海签约「' + tile.name + '」';
    this.log(msg + ' −' + money(price));
    this.parkFeed(msg, 'trade');
    attract(this,tile.group,1,tile.name+'开业');
    reimburse(this,price);
    return true;
  }
  // Construction is possible at the stop, along the path or within a licensed strip.
  buildable(id, cost) {
    const s = this.s,
      p = this.player,
      o = s.ownership[id];
    if (!TILES[id] || s.phase !== 'end' || o?.player !== p.id || o.mortgaged || o.level >= this.levelCap(id))
      return false;
    const here = p.pos === id && p.buildSite === id,
      passed = (p.passedOwn || []).includes(id);
    return (here || passed || covers(p,id)) && p.buildsUsed < 1 && p.money >= cost;
  }
  canConstruct(id, type = 'residence') {
    return type === 'residence' && this.s.ownership[id]?.level === 0 &&
      this.buildable(id, this.buildPrice(TILES[id], type));
  }
  canUpgrade(id) {
    return this.buildable(id, this.buildPrice(TILES[id]));
  }
  // Own lots that can still be raised this turn: the current stop first, then those passed.
  upgradeSites() {
    const p = this.player;
    return [p.pos, ...(p.passedOwn || [])].filter((id, i, all) =>
      all.indexOf(id) === i && this.canUpgrade(id));
  }
  construct(id, type) {
    const cash = this.player.money;
    if (!super.construct(id, type)) return false;
    reimburse(this,cash-this.player.money);
    this.afterBuild(id);
    return true;
  }
  upgrade(id) {
    const level = this.s.ownership[id]?.level;
    if (level === 0) return this.construct(id, 'residence');
    const cash = this.player.money;
    if (!super.upgrade(id)) return false;
    reimburse(this,cash-this.player.money);
    this.afterBuild(id);
    return true;
  }
  afterBuild(id) {
    const {group, name} = TILES[id];
    if (group <= 1) this.nudge(0, 0.06, '河谷片区新建设施');
    attract(this,group,2,name + '扩建');
  }
  cardTargets(key) {
    return super
      .cardTargets(key)
      .filter((t) => key !== 'build' || (this.s.ownership[t.id]?.level ?? 0) < this.levelCap(t.id))
      .filter((t) => !['build', 'demolish'].includes(key) || t.obstacle || !this.s.ownership[t.id]?.mortgaged);
  }
  // Event-driven price moves; the per-round random drift is kept small in marketTick.
  nudge(stock, pct, reason) {
    const m = this.s.market[stock];
    if (!m) return;
    const old = m.price;
    m.price = Math.max(20, Math.min(500, Math.round(old * (1 + pct))));
    if (m.price === old) return;
    m.change = m.price - m.previous;
    m.history ??= [old];
    m.history[m.history.length - 1] = m.price;
    m.news = { round: this.s.round, text: reason, pct };
    this.log('「' + m.name + '」' + (pct > 0 ? '上涨 ' : '下跌 ') + Math.round(Math.abs(pct) * 100) +
      '%：' + reason + '。');
  }
  marketTick() {
    const s = this.s;
    for (const [index, m] of s.market.entries()) {
      const old = m.price;
      m.lastOrders = m.orders;
      m.lastLift = forecast(this,index).lift;
      m.orders = 0;
      const drift = 2 * MARKET_SWING * (this.rng() - .5);
      m.price = Math.max(20, Math.min(500, Math.round(old * (1 + drift + m.lastLift / 100))));
      m.previous = old;
      m.change = m.price - old;
      m.history = [...(m.history || []), m.price].slice(-20);
    }
    s.visitors = s.visitors.map(v => Math.max(0,v - 1));
    if (this.rng() < 0.35) {
      const i = this.int(s.market.length),
        up = this.rng() < 0.5,
        pct = (0.1 + this.rng() * 0.1) * (up ? 1 : -1);
      this.nudge(i, pct, MARKET_NEWS[i][up ? 0 : 1]);
    }
    if (s.round > 1 && this.rng() < PARK_EVENT_CHANCE) this.parkEvent(this.int(PARK_EVENTS.length));
    for (const p of s.players) {
      if (!p.alive) continue;
      const interest = Math.floor(p.deposit * RULES.depositInterest);
      p.deposit += interest;
      if (interest) this.log(this.char(p).name + '：存款利息 +' + interest + '。');
      this.syncLoan(p);
    }
    // Dividends are paid on the market's weekly rest day.
    if (stockClosed(s.round))
      for (const p of s.players) {
        if (!p.alive) continue;
        const total = p.stocks.reduce(
          (n, q, i) => n + q * Math.floor(s.market[i].price * DIVIDEND_RATE),
          0,
        );
        if (total > 0) {
          const got = this.income(p, total, '股票分红');
          if (p.stats) p.stats.stockIncome += got;
        }
      }
    this.log('第 ' + s.round + ' 轮开始，园区股市行情已更新。');
  }
  // 园区动态：只记所有人都看得到的公开事件。
  parkFeed(text, type = 'info') {
    const s = this.s;
    s.parkFeed = [...(s.parkFeed || []), { round: s.round, text, type }].slice(-40);
  }
  buy(yes) {
    const ok = super.buy(yes);
    if (ok && yes) {
      const t = TILES[this.player.pos];
      this.parkFeed(this.char().name + '购入「' + t.name + '」', 'trade');
      reimburse(this,t.price);
    }
    return ok;
  }
  // 变卖已抵押的地产时，先从卖价里还清银行的抵押款。
  sell(id) {
    const lien = this.lien(id),
      p = this.player;
    if (!super.sell(id)) return false;
    if (lien) {
      p.money -= lien;
      this.log(this.char().name + '先还清「' + TILES[id].name + '」的抵押款 −' + money(lien) + '。');
    }
    this.parkFeed(this.char().name + '变卖「' + TILES[id].name + '」', 'trade');
    return true;
  }
  // 园区突发事件在开盘时结算，只涉及银行进出，不会让任何人进入欠款。
  parkEvent(index) {
    const s = this.s,
      e = PARK_EVENTS[index],
      alive = s.players.filter((p) => p.alive),
      owner = (id) => s.players[s.ownership[id]?.player];
    if (!e) return false;
    s.parkEvent = { id: e.id, round: s.round, seq: ++s.parkEventSeq };
    s.parkFeed = [...(s.parkFeed || []), { round: s.round, text: e.name + '：' + e.text, type: 'event' }].slice(-40);
    this.log('园区突发事件「' + e.name + '」：' + e.text);
    if (e.id === 'meteor') for (const p of alive) p.pendingDraw = 'fate';
    if (e.id === 'sunspot')
      for (const id of HERBIVORE_LANDS) {
        const p = owner(id);
        if (p?.alive) this.income(p, e.n, TILES[id].name + '植物疯长');
      }
    if (e.id === 'migration' || e.id === 'rexnight') {
      const p = owner(e.id === 'migration' ? 12 : 18);
      if (p?.alive) this.income(p, e.n, e.name);
      if (e.id === 'migration') this.nudge(1, 0.1, e.name);
      else this.nudge(2, 0.08, e.name);
    }
    if (e.id === 'anniversary')
      for (const p of alive) {
        this.income(p, e.n, e.name);
        this.coupons(p, 10);
      }
    if (e.id === 'storm')
      for (const p of alive) {
        const levels = this.owned(p).reduce((n, o) => n + o.level, 0),
          fee = Math.min(Math.max(0, p.money), levels * e.n);
        if (!fee) continue;
        p.money -= fee;
        this.log(this.char(p).name + '缴纳暴雨维修费 ' + money(fee) + '（' + levels + ' 级建筑）。');
      }
    if (e.id === 'airdrop') for (const p of alive) this.giveCard(p);
    if (e.id === 'craze') for (let i = 0; i < s.market.length; i++) this.nudge(i, 0.1, e.name);
    if (e.id === 'audit') {
      const top = Math.max(...alive.map((p) => this.worth(p)));
      const fee = Math.max(e.n, Math.round((top * AUDIT_RATE) / 10) * 10);
      for (const p of alive.filter((q) => this.worth(q) === top)) {
        const paid = Math.min(Math.max(0, p.money), fee);
        p.money -= paid;
        this.log(this.char(p).name + '净资产最高，补缴园区税 ' + money(paid) + '。');
      }
    }
    return true;
  }
  rushActive() {
    return this.s.parkEvent?.id === 'rush' && this.s.parkEvent.round === this.s.round;
  }
  // 流星雨：轮到自己时先翻一张命运卡，结算完回到掷骰。
  drawPending() {
    const p = this.player;
    if (this.s.phase !== 'roll' || !p.alive || !p.pendingDraw) return false;
    const deck = p.pendingDraw;
    p.pendingDraw = null;
    this.log(this.char(p).name + '在流星雨下翻开一张' + (deck === 'fate' ? '命运' : '机会') + '卡。');
    this.drawCard(deck);
    this.s.draw.resume = 'roll';
    return true;
  }
  syncLoan(p) {
    p.loan = (p.loans || []).reduce((n, l) => n + loanPayoff(l, this.s.round), 0);
  }
  loanRoom(p = this.player) {
    return Math.max(0, LOAN_LIMIT - (p.loans || []).reduce((n, l) => n + l.principal, 0));
  }
  // 借款仍需经过或停在银行；还款随时可在本人回合办理。
  bank(kind, amount, term = 1) {
    if (kind === 'borrow') return this.borrow(amount, term);
    if (kind === 'repay') return false;
    return super.bank(kind, amount);
  }
  borrow(amount, term = 1) {
    const p = this.player,
      value = Math.round(+amount),
      plan = LOAN_TERMS[term];
    if (!this.canBank() || !plan || !Number.isSafeInteger(value) || value <= 0 || value > this.loanRoom(p))
      return false;
    const loan = { principal: value, rate: plan.rate, from: this.s.round, until: this.s.round + plan.rounds };
    p.loans.push(loan);
    p.money += value;
    this.syncLoan(p);
    this.log(this.char(p).name + '借入 ' + money(value) + '，第 ' + loan.until + ' 轮到期还 ' + money(loanDue(loan)) + '。');
    return true;
  }
  canRepay(i, p = this.player) {
    const l = p.loans?.[i];
    return !!l && p === this.player && this.manageable() && this.s.phase !== 'debt' &&
      p.money >= loanPayoff(l, this.s.round);
  }
  repayLoan(i) {
    const p = this.player;
    if (!this.canRepay(i)) return false;
    const [l] = p.loans.splice(i, 1),
      paid = loanPayoff(l, this.s.round);
    p.money -= paid;
    this.syncLoan(p);
    this.log(this.char(p).name + '提前还清一笔贷款，本息 ' + money(paid) + '。');
    return true;
  }
  // 到期贷款在本人回合开始时自动扣还，现金不足先动用存款，仍不足则进入欠款结算。
  collectLoans() {
    const s = this.s,
      p = this.player;
    if (s.phase !== 'roll' || !p.alive) return false;
    const due = p.loans.filter((l) => l.until <= s.round);
    if (!due.length) return false;
    p.loans = p.loans.filter((l) => l.until > s.round);
    const total = due.reduce((n, l) => n + loanDue(l), 0);
    this.syncLoan(p);
    this.log(this.char(p).name + '的贷款到期，自动还款 ' + money(total) + '。');
    this.bill(p.id, total, null, 'loan', '贷款到期还款', 'roll');
    return true;
  }
  dig(choice) { return dig(this, choice); }
  trade(stock, qty) {
    const m = this.s.market[stock];
    if (!m || !Number.isInteger(stock)) return false;
    const ok = super.trade(stock, qty);
    if (ok) m.orders += Number(qty);
    return ok;
  }
  end() {
    const p = this.player;
    if (!super.end()) return false;
    p.passedOwn = [];
    p.permits = [];
    p.flying = false;
    p.flightRentFree = false;
    delete p.legacyWind;
    p.flyWith = '';
    this.s.rolledBy = null;
    if (this.goalReached()) {
      this.finish();
      return true;
    }
    if (!this.collectLoans()) this.drawPending();
    return true;
  }
  goal() {
    const goal = this.s.mode?.goal;
    return goal?.type === 'netWorth' ? goal.target : 0;
  }
  goalReached() {
    const target = this.goal();
    return !!target && this.s.phase !== 'finished' &&
      this.s.players.some((q) => q.alive && this.worth(q) >= target);
  }
  // 抵押：按当前造价的一半向银行借款，地产仍归自己但租金减半，期间不能加盖或拆除。
  // 变卖、破产清算或被收购时先还银行；赎回需付抵押款的 110%。
  mortgageValue(id) {
    const o = this.s.ownership[id];
    return o ? Math.round(this.cost(TILES[id], o.level, o.buildingType || 'residence') * MORTGAGE_RATE) : 0;
  }
  lien(id) {
    return this.s.ownership[id]?.mortgaged ? this.mortgageValue(id) : 0;
  }
  redeemPrice(id) {
    return Math.round(this.lien(id) * REDEEM_RATE);
  }
  saleValue(id) {
    const o = this.s.ownership[id];
    if (!o) return 0;
    return Math.round(this.cost(TILES[id], o.level, o.buildingType || 'residence') * RULES.propertySaleRatio) - this.lien(id);
  }
  canMortgage(id) {
    const o = this.s.ownership[id];
    return !!(o && o.player === this.player.id && !o.mortgaged && this.manageable());
  }
  canRedeem(id) {
    const o = this.s.ownership[id];
    return !!(o && o.player === this.player.id && o.mortgaged && this.manageable() &&
      this.s.phase !== 'debt' && this.player.money >= this.redeemPrice(id));
  }
  mortgage(id) {
    if (!this.canMortgage(id)) return false;
    const p = this.player,
      value = this.mortgageValue(id);
    this.s.ownership[id].mortgaged = true;
    p.money += value;
    this.log(this.char().name + '抵押「' + TILES[id].name + '」+' + money(value) + '，租金减半。');
    this.parkFeed(this.char().name + '抵押「' + TILES[id].name + '」', 'trade');
    return true;
  }
  unmortgage(id) {
    if (!this.canRedeem(id)) return false;
    const p = this.player,
      price = this.redeemPrice(id);
    p.money -= price;
    this.s.ownership[id].mortgaged = false;
    this.log(this.char().name + '赎回「' + TILES[id].name + '」−' + money(price) + '，租金恢复。');
    this.parkFeed(this.char().name + '赎回「' + TILES[id].name + '」', 'trade');
    return true;
  }
  // 净资产里，抵押地产只算扣掉抵押款后的部分。
  assets(p = this.player) {
    const a = super.assets(p),
      lien = this.owned(p).reduce((n, o) => n + this.lien(o.tile.id), 0);
    return { ...a, property: a.property - lien, mortgage: lien, total: a.total - lien };
  }
  demolish(id) {
    return this.s.ownership[id]?.mortgaged ? false : super.demolish(id);
  }
  // 被收购卡买走的已抵押地产：原主从收购款里先还银行，新主拿到无抵押的地。
  card(index, target) {
    const s = this.s,
      key = this.player.cards[index],
      liens = Object.keys(s.ownership)
        .filter((id) => s.ownership[id]?.mortgaged)
        .map((id) => [+id, s.ownership[id].player, this.lien(+id)]);
    if (!super.card(index, target)) return false;
    if (key === 'build') this.afterBuild(target);
    for (const [id, owner, lien] of liens) {
      const o = s.ownership[id];
      if (!o || o.player === owner) continue;
      const seller = s.players[owner],
        paid = Math.min(lien, Math.max(0, seller.money));
      seller.money -= paid;
      o.mortgaged = false;
      this.log(this.char(seller).name + '用收购款还清「' + TILES[id].name + '」的抵押款 −' + money(paid) + '。');
    }
    return true;
  }
  baseRent(id, level = 0) {
    return Math.round(TILES[id].baseRent * [1, 2, 3, 4.2, 5.5, 7][level]);
  }
  paired(id) {
    const o = this.s.ownership[id];
    return !!(TILES[id]?.meal && o && this.s.ownership[id === 5 ? 21 : 5]?.player === o.player);
  }
  nominalRent(
    id,
    level = this.s.ownership[id]?.level ?? 0,
    _visitor = this.player,
    die = this.s.dice[0] || 1,
  ) {
    const o = this.s.ownership[id];
    if (o && this.s.players[o.player].skip) return 0;
    const rush = (this.rushActive() ? RUSH_RATE : 1) * (1 + heatPct(this,id) / 100);
    if (TILES[id].meal) {
      const fee = Math.round(mealFee(id, level, die, this.paired(id)) * rush);
      return o?.mortgaged ? Math.round(fee * 0.5) : fee;
    }
    const base = this.baseRent(id, level);
    const support = o
      ? this.owned(this.s.players[o.player])
          .filter((e) => e.tile.id !== id && !e.tile.meal && e.tile.group === TILES[id].group)
          .reduce((n, e) => n + this.baseRent(e.tile.id, e.level), 0)
      : 0;
    const rent = Math.round((base + Math.min(base, Math.round(support * 0.35))) * rush);
    return o?.mortgaged ? Math.round(rent * 0.5) : rent;
  }
  rent(id, level, visitor = this.player, die = this.s.dice[0] || 1) {
    const gross = this.facilityFee(id, this.nominalRent(id, level, visitor, die));
    if (!visitor || this.s.ownership[id]?.player === visitor.id) return gross;
    if (visitor.flying && visitor.flightRentFree) return 0;
    const discount = HERBIVORE_LANDS.includes(id) ? HERBIVORE_DISCOUNT[tier(visitor, 2)] : 0;
    return Math.round(gross * (100 - discount) / 100);
  }
  minimumRent() {
    const v = Object.keys(this.s.ownership)
      .map((id) => this.rent(+id, undefined, null, 1))
      .filter((n) => n > 0);
    return v.length ? Math.min(...v) : 100;
  }
  step(choice) {
    const s = this.s, p = this.player;
    if (s.phase !== 'moving' && s.phase !== 'branch') return false;
    if (s.phase === 'branch' && choice === undefined) return false;
    if (!s.remaining) {
      p.reverse = false;
      this.land();
      return true;
    }
    const from = p.pos, options = this.routes(from, { reverse: p.reverse });
    if (choice !== undefined && !options.includes(choice)) return false;
    if (options.length > 1 && choice === undefined) {
      s.phase = 'branch';
      return true;
    }
    if (p.reverse) p.history.pop();
    else {
      p.history.push(from);
      p.history = p.history.slice(-80);
    }
    p.pos = choice ?? options[0];
    if (options.length > 1) this.log(this.char().name + '选择前往「' + TILES[p.pos].name + '」。');
    s.phase = 'moving';
    s.remaining--;
    s.moveSteps++;
    if (s.moveSteps === 1) p.passedOwn = [];
    if (p.pos === 7) p.bankAccess = true;
    if (s.remaining > 0 && !p.reverse && s.ownership[p.pos]?.player === p.id)
      (p.passedOwn ||= []).push(p.pos);
    if (s.blocks[p.pos] !== undefined) {
      if (p.scouting) {
        p.scouting = false;
        this.log('迅猛龙发出信号，成功绕开施工围栏。');
        this.cue('scout',p.id,'迅猛龙带路 · 越过围栏');
      } else {
        delete s.blocks[p.pos];
        s.remaining = 0;
        this.log('施工围栏截停了队伍。');
      }
    }
    if (grantPermit(p,from,p.pos)) {
      const available = optionsAt(this,from).length;
      if (available) this.log('沿海招商开放 · 本回合可在沿岸 ' + available + ' 处地产中选择一处签约或扩建。');
    }
    badgeVisit(this,TILES[p.pos]);
    visitSite(this, TILES[p.pos]);
    if (from === 0 && p.reverse) p.backtracks++;
    if (p.pos === 0 && !p.reverse) {
      if (p.backtracks) p.backtracks--;
      else this.completeLap();
    }
    return true;
  }
  // teleport：巡护车等卡牌直达入口，没有本回合的移动骰。
  completeLap({ teleport = false } = {}) {
    const s = this.s,
      p = this.player,
      received = p.rentReceived;
    p.rentReceived = 0;
    p.laps++;
    p.flights = 0;
    p.sites = [];
    p.scouting = false;
    const pay = this.income(p, RULES.startIncome, '经过起点');
    if (p.stats) p.stats.lapIncome += pay;
    this.coupons(p, RULES.startCoupons);
    if (p.character === 'frog') {
      p.laugh++;
      this.log('奶蛙获得一次「捧腹大笑」。');
      badgeLap(this);
    }
    if (p.character === 'penguin') {
      // 走过起点时按本回合移动骰点数之和计，封顶 penguinCap 点；没有本回合骰子时另掷一枚。
      const own = !teleport && s.rolledBy === p.id && Array.isArray(s.dice) && s.dice.length;
      const dice = own ? s.dice : [this.int(6) + 1];
      const sum = dice.reduce((a, b) => a + b, 0),
        pts = Math.min(sum, BALANCE.penguinCap),
        unit = BALANCE.penguinUnit;
      p.money += pts * unit;
      if (p.stats) p.stats.skillIncome += pts * unit;
      const msg = '奖励骰 ' + (dice.length > 1 ? dice.join('+') + ' = ' : '') + sum +
        (sum > pts ? '（封顶 ' + pts + '）' : '') + ' × ' + unit + ' = ' + money(pts * unit);
      this.log('咕咕嘎嘎！' + msg);
      badgeLap(this,pts);
      this.cue('chirp', p.id, msg);
      this.s.cue.face = pts;
    }
    if (p.character === 'whale') {
      const payers = Array.from(
        { length: s.players.length - 1 },
        (_, i) => (p.id + i + 1) % s.players.length,
      ).filter((i) => s.players[i].alive);
      const boost = received || !BALANCE.riceDouble ? 1 : BALANCE.riceBoost;
      // Share at most three servings. Extra guests lower each person's bill.
      const unit = Math.round(Math.max(BALANCE.riceFloor, this.minimumRent()) * boost);
      const shared = payers.length > BALANCE.ricePortions;
      const rate = shared ? Math.floor(unit * BALANCE.ricePortions / payers.length) : unit;
      // 敲盆时顺手收下 riceStocks 支不同的随机股票，各 riceShares 股（零成本，计入持仓）。
      if (BALANCE.riceStocks > 0) {
        const pool = s.market.map((_, i) => i),
          picks = Array.from({ length: Math.min(pool.length, BALANCE.riceStocks) }, () => pool.splice(this.int(pool.length), 1)[0]);
        for (const i of picks) p.stocks[i] += BALANCE.riceShares;
        this.log('大肥鱼敲盆时收到' + picks.map((i) => '「' + s.market[i].name + '」').join('') + '各 ' +
          BALANCE.riceShares + ' 股。');
      }
      s.rice = { owner: p.id, payers, rate };
      s.phase = 'rice';
      this.log('敲盆收大米饭' + (boost > 1 ? '（整圈没收到租金，按 ' + boost + ' 倍收）' : '') +
        (shared ? '，' + payers.length + ' 位游客平摊 ' + BALANCE.ricePortions + ' 份饭钱' : '') +
        '，每位支付 ' + money(rate) + '。');
      badgeLap(this);
      this.cue('bowl', p.id, '开饭啦，收大米饭！');
    }
  }
  land() {
    const s = this.s,
      p = this.player,
      t = TILES[p.pos];
    p.buildSite = null;
    s.phase = 'end';
    if (t.kind === 'property') {
      super.land();
      return;
    }
    if (t.kind === 'event') {
      if (p.pos === 19) this.nudge(2, 0.06, '化石勘探站迎来访客');
      if (p.pos === 11) this.nudge(1, -0.15, '暴雨影响索道运行');
      this.drawCard(t.tag);
      return;
    }
    if (t.tag === 'stock') {
      startExcavation(this);
      return;
    }
    if (t.tag === 'cable') {
      s.phase = 'cable';
      return;
    }
    if (t.tag === 'shop') {
      this.coupons(p, 30);
      this.giveCard(p);
      this.log('抵达补给店，获得 30 点券和一张道具卡。');
    }
    if (t.tag === 'hospital' || t.tag === 'jail')
      this.log(t.tag === 'hospital' ? '探访野外医院，行动正常。' : '通过园区隔离检查，结束移动。');
  }
  cable(ride) {
    if (this.s.phase !== 'cable') return false;
    if (ride) {
      this.player.pos = this.player.pos === 9 ? 27 : 9;
      this.player.history = [];
      this.log('搭乘索道直达' + TILES[this.player.pos].name + '。');
      this.cue('cable');
      this.nudge(1, 0.08, '游客乘坐索道');
    }
    this.s.phase = 'end';
    return true;
  }
  collectProperty(id) {
    const s = this.s,
      o = s.ownership[id],
      fee = this.rent(id);
    if (!o || !fee) {
      const label = this.player.flying && this.player.flightRentFree ? '乘风落地，本次免租。' : '该设施暂停收费。';
      this.log(label);
      return;
    }
    const list = this.rent(id, undefined, null);
    if (fee < list) this.log('霸王龙挚友减免 ' + HERBIVORE_DISCOUNT[tier(this.player, 2)] + '% · 省下 ' + money(list - fee) + '。');
    s.invoice = { tile: id, raw: fee, list, owner: o.player, die: s.dice[0], paired: this.paired(id) };
    s.phase = 'rent';
  }
  // 刀盾狗的盾也能挡一半租金（与大笑、免租卡不叠加）。
  payRent(useLaugh = false, useGuard = false) {
    const s = this.s,
      p = this.player,
      i = s.invoice;
    if (s.phase !== 'rent' || !i || (useLaugh && !p.laugh) || (useGuard && (useLaugh || !this.canGuardRent())))
      return false;
    s.invoice = null;
    s.phase = 'end';
    if (TILES[i.tile].meal) {
      s.diners ??= {};
      s.diners[i.tile] = (s.diners[i.tile] || 0) + 1;
    }
    if (useLaugh || p.shield) {
      if (useLaugh) {
        p.laugh--;
        const saved = this.payment(i.raw, i.owner);
        if (p.stats) p.stats.skillIncome += saved;
        this.cue('laugh', p.id, '哈哈哈！省下 ' + money(saved));
      } else p.shield = false;
      this.log(
        this.char().name +
          '用' +
          (useLaugh ? '捧腹大笑' : '免租卡') +
          '免去 ' +
          money(i.raw) +
          '，实付 0 元。',
      );
      return true;
    }
    if (TILES[i.tile].tag === 'cafe') {
      this.coupons(p, CAFE_COUPONS);
      this.log('咖啡馆赠送 ' + CAFE_COUPONS + ' 点券咖啡券。');
    }
    if (TILES[i.tile].group >= 4) this.nudge(3, 0.04, '古海片区收租');
    let raw = i.raw;
    if (useGuard) {
      p.guard--;
      patrol(this,p);
      const saved = this.payment(raw, i.owner) - this.payment(Math.ceil(raw / 2), i.owner);
      raw = Math.ceil(raw / 2);
      if (p.stats) p.stats.skillIncome += saved;
      this.log(this.char().name + '举盾挡下一半租金，挂牌 ' + money(i.raw) + ' 按 ' + money(raw) + ' 结算。');
      this.cue('shieldRent', p.id, '我的盾！租金减半');
    }
    this.bill(p.id, raw, i.owner, 'rent', TILES[i.tile].name + '租金', 'end');
    return true;
  }
  canGuardRent() {
    const p = this.player;
    return this.s.phase === 'rent' && p.character === 'dog' && p.guard > 0 && !p.shield;
  }
  payment(n, to, p = this.player) {
    return ['rice', 'loan'].includes(this.s.billing?.kind) ? n : super.payment(n, to, p);
  }
  recordTransfer(to, amount, kind) {
    const k = this.s.billing?.kind || kind;
    super.recordTransfer(to, amount, k);
    if (k === 'rent' && Number.isInteger(to) && amount > 0) {
      this.s.players[to].rentReceived += amount;
      if (this.s.players[to].stats) this.s.players[to].stats.rentReceived += amount;
      if (this.player.stats) this.player.stats.rentPaid += amount;
    }
    if (k === 'rice' && Number.isInteger(to) && amount > 0 && this.s.players[to].stats)
      this.s.players[to].stats.skillIncome += amount;
    if (k === 'rice' && Number.isInteger(to))
      this.log(
        this.char(this.s.players[to]).name +
          '向' +
          this.char().name +
          '募米实收 ' +
          money(amount) +
          '。',
      );
  }
  // 角色出发技能（标签带【】）的现金收入计入技能收益。
  income(p, n, label) {
    const amount = super.income(p, n, label);
    if (p.stats && String(label).startsWith('【')) p.stats.skillIncome += amount;
    return amount;
  }
  bill(payer, amount, to, kind, label, resume) {
    const s = this.s;
    s.billing = { turn: s.current, resume, kind };
    s.current = payer;
    if (this.charge(amount, to, label)) this.closeBill();
  }
  closeBill() {
    const s = this.s,
      b = s.billing;
    if (!b) return;
    s.billing = null;
    if (s.phase === 'finished') return;
    s.current = b.turn;
    s.phase = b.resume;
    if (b.kind === 'loan') this.drawPending();
  }
  settle() {
    if (!super.settle()) return false;
    this.closeBill();
    return true;
  }
  // 破产清算：银行先收回已抵押地产，只把扣掉抵押款后的净值并入清算款。
  bankrupt() {
    const s = this.s,
      p = this.player,
      name = this.char().name;
    if (s.phase !== 'debt' || !s.debt) return false;
    for (const o of this.owned(p))
      if (o.mortgaged) {
        p.money += Math.max(0, this.saleValue(o.tile.id));
        delete s.ownership[o.tile.id];
      }
    if (!super.bankrupt()) return false;
    this.parkFeed(name + '破产退出', 'bad');
    this.closeBill();
    return true;
  }
  nextRice() {
    const s = this.s,
      r = s.rice;
    if (s.phase !== 'rice' || !r) return false;
    const payer = r.payers.shift();
    if (payer !== undefined) this.bill(payer, r.rate, r.owner, 'rice', '敲盆募米', 'rice');
    if (!r.payers.length && s.phase === 'rice') {
      s.phase = r.resume || 'moving';
      s.rice = null;
    }
    return true;
  }
  drawCard(deck, index = this.int(EVENTS[deck].length)) {
    const s = this.s,
      drawer = s.current;
    const candidates = Array.from(
      { length: s.players.length - 1 },
      (_, i) => (drawer + i + 1) % s.players.length,
    ).filter((i) => s.players[i].alive && s.players[i].blade > 0);
    s.draw = { deck, index, drawer, holder: drawer, candidates };
    s.phase = candidates.length ? 'intercept' : 'reveal';
  }
  intercept(take) {
    const s = this.s,
      d = s.draw;
    if (s.phase !== 'intercept') return false;
    const id = d.candidates.shift();
    if (take) {
      s.players[id].blade--;
      patrol(this,s.players[id]);
      d.holder = id;
      d.candidates = [];
      this.log(this.char(s.players[id]).name + '举刀抢走一张未揭晓的牌。');
      this.cue('blade', id, '我的刀盾？');
    }
    if (!d.candidates.length) s.phase = 'reveal';
    return true;
  }
  reveal() {
    const s = this.s;
    if (s.phase !== 'reveal') return false;
    s.phase = 'cardEffect';
    const d = s.draw;
    this.log(
      this.char(s.players[d.holder]).name + '翻开「' + EVENTS[d.deck][d.index].name + '」。',
    );
    return true;
  }
  keepEvent() {
    const s = this.s;
    if (s.phase !== 'cardEffect') return false;
    const { deck, index, holder } = s.draw;
    const card = EVENTS[deck][index],
      recipient = s.players[holder];
    if (!card.bagId) return false;
    recipient.heldEvents.push(card.bagId);
    s.phase = s.draw.resume || 'end';
    s.draw = null;
    this.log(this.char(recipient).name + '把「' + card.name + '」收入背包。');
    return true;
  }
  canPlayEvent() {
    return this.player.alive && !this.s.handoff && ['roll', 'end'].includes(this.s.phase);
  }
  playHeldEvent(slot) {
    if (!this.canPlayEvent() || !Number.isInteger(slot)) return false;
    const p = this.player,
      card = BAG_EVENTS.get(p.heldEvents[slot]);
    if (!card) return false;
    p.heldEvents.splice(slot, 1);
    this.log(this.char(p).name + '从背包打出「' + card.name + '」。');
    this.applyEvent(p, card);
    return true;
  }
  effect(defense = null) {
    const s = this.s,
      d = s.draw;
    if (s.phase !== 'cardEffect') return false;
    const p = s.players[d.holder],
      e = EVENTS[d.deck][d.index];
    if (
      defense &&
      (!e.bad || (defense === 'guard' ? !p.guard : defense === 'ward' ? !p.eventWard : true))
    )
      return false;
    s.phase = d.resume || 'end';
    s.draw = null;
    if (defense) {
      if (defense === 'guard') {
        p.guard--;
        patrol(this,p);
      } else p.eventWard = false;
      this.log(this.char(p).name + '挡下「' + e.name + '」，免除惩罚。');
      this.cue('guard', p.id, '挡住了！');
      return true;
    }
    this.applyEvent(p, e);
    return true;
  }
  applyEvent(p, e) {
    const s = this.s,
      name = this.char(p).name;
    if (e.effect === 'cash') {
      const got = this.income(p, e.n, '领取奖励');
      if (p.stats) p.stats.cardIncome += got;
    }
    if (e.card) this.giveCard(p, e.card);
    if (e.effect === 'item') this.giveCard(p);
    if (e.effect === 'tickets') {
      if (e.n > 0) this.coupons(p, e.n);
      else {
        const lost = Math.min(p.tickets, -e.n);
        p.tickets -= lost;
        this.log(name + '损失 ' + lost + ' 点券。');
      }
    }
    if (e.effect === 'shield') {
      if (p.shield) this.income(p, 200, '已有免租，改领现金');
      else {
        p.shield = true;
        this.log(name + '获得一次免租。');
      }
    }
    if (e.effect === 'upgrade') {
      const site = this.owned(p)
        .filter((o) => !o.mortgaged && o.level < this.levelCap(o.tile.id))
        .sort((a, b) => a.level - b.level || a.tile.id - b.tile.id)[0];
      if (site) {
        const o = s.ownership[site.tile.id];
        if (o.level === 0) o.buildingType = 'residence';
        o.level++;
        this.afterBuild(site.tile.id);
        this.log('工程队把「' + site.tile.name + '」加盖到 ' + o.level + ' 级。');
      } else this.income(p, e.n, '没有可加盖的地');
    }
    if (e.effect === 'collect') {
      let total = 0;
      for (const q of s.players) {
        if (q === p || !q.alive) continue;
        const gift = Math.min(e.n, Math.max(0, q.money));
        q.money -= gift;
        p.money += gift;
        if (gift) { this.log(this.char(q).name + '送上贺礼 ' + money(gift) + '。'); total += gift; }
      }
      if (p.stats) p.stats.cardIncome = (p.stats.cardIncome || 0) + total;
    }
    if (e.effect === 'shares') {
      p.stocks[e.stock] += e.n;
      this.log(name + '获赠 ' + e.n + ' 股「' + s.market[e.stock].name + '」。');
    }
    if (e.effect === 'season') {
      const lots = this.owned(p).length;
      if (lots) {
        const got = this.income(p, lots * e.n, '旅游旺季（' + lots + ' 块地）');
        if (p.stats) p.stats.cardIncome += got;
      }
      else this.log(name + '名下还没有地产，这次旺季没赶上。');
    }
    if (e.effect === 'repair') {
      const levels = this.owned(p).reduce((n, o) => n + o.level, 0);
      if (levels) this.bill(p.id, levels * e.n, null, 'fine', e.name + '（' + levels + ' 级）', s.phase);
      else this.log(name + '名下没有建筑，免缴年检费。');
    }
    if (e.effect === 'shopTrip') {
      p.pos = SHOP_TILE;
      p.history = [];
      p.buildSite = null;
      this.coupons(p, e.n);
      this.cue('cable', p.id, '补给车抵达探险补给店');
      this.log(name + '搭补给车来到探险补给店，获得 ' + e.n + ' 点券，可以马上挑选。');
    }
    if (e.effect === 'lap') {
      p.pos = 0;
      p.history = [];
      p.buildSite = null;
      this.cue('cable', p.id, '巡护车抵达园区入口');
      if (p === this.player && ['end', 'roll'].includes(s.phase)) {
        const back = s.phase;
        s.remaining = 0;
        this.completeLap({ teleport: true });
        if (s.rice) s.rice.resume = back;
      } else {
        const pay = this.income(p, RULES.startIncome, '巡护车直达入口');
        if (p.stats) p.stats.lapIncome += pay;
      }
    }
    if (e.effect === 'teleport' || e.effect === 'rest') {
      p.pos = e.n;
      p.history = [];
      p.buildSite = null;
      if (e.effect === 'rest') p.skip = 1;
    }
    if (e.effect === 'market') {
      const i = e.stock ?? 0;
      p.stocks[i] += 1;
      this.log(name + '获赠 1 股「' + s.market[i].name + '」。');
    }
    if (e.effect === 'market' && e.stock !== undefined) this.nudge(e.stock, e.pct, e.name);
    else if (e.effect === 'market') {
      const m = this.s.market[0];
      this.nudge(0, Math.min(500, m.price + e.n) / m.price - 1, '恐龙展开幕');
    }
    if (e.bagId === 'fossil-award') this.nudge(2, 0.06, '化石获奖带动关注');
    if (e.effect === 'fine') this.bill(p.id, e.n, null, 'fine', e.name, s.phase);
  }
  aiMove() {
    const s = this.s,
      actor = this.actor,
      phase = s.phase,
      round = s.round;
    const oldHead = s.logs[0],
      pos = actor.pos;
    if (s.handoff) return false;
    const ok = this.advanceAutomatic();
    if (!ok || actor.human) return ok;
    const last = s.logs.indexOf(oldHead);
    const lines = s.logs
      .slice(0, last < 0 ? s.logs.length : last)
      .reverse()
      .map((entry) => entry.text);
    if (phase === 'moving' && actor.pos !== pos) {
      lines.unshift(
        '第 ' +
          s.moveSteps +
          ' 步 · ' +
          TILES[actor.pos].name +
          (s.remaining ? '，还剩 ' + s.remaining + ' 步' : '，抵达落点'),
      );
    } else if (phase === 'moving' && s.draw) {
      lines.unshift(
        '从' + (s.draw.deck === 'chance' ? '机会' : '命运') + '牌堆抽出一张未揭晓的牌。',
      );
    } else if (phase === 'end') {
      lines.push('结束回合。');
    } else if (!lines.length) {
      const summary = {
        intercept: '本次放弃抢牌。',
        cable: '留在索道站。',
        cardEffect: '已执行翻开卡牌的效果。',
        auction: '已完成本次竞拍决定。',
        estate: '进入地产结算。',
        rice: '本次募米结清。',
      };
      if (summary[phase]) lines.push(summary[phase]);
    }
    if (lines.length) {
      s.aiHistory.push({ round, seat: actor.id, lines });
      s.aiHistory = s.aiHistory.slice(-80);
    }
    return true;
  }
  advanceAutomatic() {
    const s = this.s,
      p = this.player,
      a = this.actor,
      t = TILES[p.pos],
      budget = AI_BUDGET[this.aiDifficulty(p)] || AI_BUDGET.normal;
    if (s.phase === 'moving') return this.step();
    if (s.phase === 'branch') return this.step(autoPath(this, budget));
    if (s.phase === 'encounter') return this.encounter(autoEncounter(this));
    if (s.phase === 'excavation') return autoDig(this, budget);
    if (s.phase === 'rice') return this.nextRice();
    if (s.phase === 'departure') return this.roll();
    if (s.phase === 'roll') {
      if (p.skip && p.cards.includes('recover')) this.card(p.cards.indexOf('recover'));
      if (Math.min(p.money, p.deposit) > 0 && p.money < 1500 && this.canBank())
        this.bank('withdraw', Math.min(1000, p.deposit));
      invest(this,budget);
      if (p.heldEvents.length && this.playHeldEvent(0)) return true;
      autoPrep(this);
      return this.roll();
    }
    if (s.phase === 'buy') return this.buy(p.money >= t.price && p.money - t.price + rebate(p, t.price) >= budget.buy);
    if (s.phase === 'auction') return this.aiAuction();
    if (s.phase === 'estate') return this.resolveEstate(p.money > this.takeoverPrice(p.pos) + budget.takeover);
    if (s.phase === 'rent') {
      if (!p.shield && p.laugh > 0) return this.payRent(true);
      if (!p.shield && p.relics[2]) return this.useRelic(2);
      return this.payRent(false, this.canGuardRent() && s.invoice.raw >= 400);
    }
    if (s.phase === 'cable') return this.cable(this.int(2) === 1);
    if (s.phase === 'intercept') return this.intercept(s.draw.deck === 'chance' || a.guard > 0);
    if (s.phase === 'reveal') return this.reveal();
    if (s.phase === 'cardEffect') {
      const d = s.draw,
        card = EVENTS[d.deck][d.index],
        bad = card.bad;
      if (card.bagId && (a.id !== s.current || ['teleport', 'market'].includes(card.effect)))
        return this.keepEvent();
      return this.effect(bad && a.guard ? 'guard' : bad && a.eventWard ? 'ward' : null);
    }
    if (s.phase === 'debt') {
      if (this.settle()) return true;
      const stock = p.stocks.findIndex((n) => n > 0);
      if (stock >= 0 && this.trade(stock, -p.stocks[stock])) return true;
      const unmortgaged = this.owned(p).filter((o) => !o.mortgaged);
      if (unmortgaged.length && this.mortgage(unmortgaged[0].tile.id)) return true;
      const own = this.owned(p).sort((a, b) => a.tile.price - b.tile.price);
      if (own.length) return this.sell(own[0].tile.id);
      return this.bankrupt();
    }
    if (s.phase === 'end') {
      const pledged = this.owned(p).find((o) => o.mortgaged);
      if (pledged && this.canRedeem(pledged.tile.id) &&
        p.money - this.redeemPrice(pledged.tile.id) > budget.build) this.unmortgage(pledged.tile.id);
      develop(this,budget);
      if (this.canShop() && p.tickets >= 45 && !p.cards.includes('steal')) this.shop('steal');
      if (this.canShop() && p.money > 3200 && !p.vehicle) this.vehicle(1);
      if (this.canBank() && !bankClosed(s.round) && p.money > 3500) this.bank('deposit', 500);
      return this.end();
    }
    return false;
  }
}
export { auctionMinimum };
