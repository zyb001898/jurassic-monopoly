import { Game } from '../dist/engine.js';
import { RULES, bankClosed, stockClosed } from '../dist/rules-config.js';
import { auctionMinimum, startAuction } from '../dist/commerce.js';
import { CAST, TILES, EVENTS, BAG_EVENTS, ORDER, money } from './park.js';

export const MEAL_LEVELS = 2,
  DIVIDEND_RATE = 0.06,
  CAFE_COUPONS = 5;
// 餐厅按计餐骰收费，咖啡馆收固定费并送咖啡券；两店同主时翻倍。
export function mealFee(id, level = 0, die = 1, paired = false) {
  const fee = TILES[id].tag === 'cafe' ? 300 + 100 * level : die * (150 + 50 * level);
  return fee * (paired ? 2 : 1);
}
export function mealFormula(id, level, die, paired) {
  const unit = TILES[id].tag === 'cafe' ? null : 150 + 50 * level;
  return (unit ? die + ' × ' + unit : '固定 ' + money(300 + 100 * level)) + (paired ? ' × 2（双店）' : '');
}
const AI_BUDGET = {
  easy:   { buy: 760, build: 1350, takeover: 1100, invest: 4800 },
  normal: { buy: 420, build: 950,  takeover: 700,  invest: 3800 },
  hard:   { buy: 260, build: 680,  takeover: 450,  invest: 3150 },
};

export class ParkGame extends Game {
  static start({
    characters = ORDER.slice(0, 4),
    humans = [true, false, false, false],
    rounds = 30,
    difficulty = 'normal',
    randomStart = false,
    seed = Date.now(),
    demo = null,
  } = {}) {
    if (characters.length < 2 || characters.length > 6 || characters.some((c) => !CAST[c]))
      throw Error('角色设置有误');
    const s = Game.create({
      playerCount: characters.length,
      seatTypes: characters.map((_, i) => (humans[i] ? 'human' : 'ai')),
      rounds,
      randomStart,
      difficulty,
      seed,
    }).s;
    Object.assign(s, {
      parkVersion: 1,
      maxRounds: rounds,
      randomStart,
      demo,
      logs: [],
      aiHistory: [],
      cue: null,
      cueId: 0,
      invoice: null,
      draw: null,
      rice: null,
      billing: null,
      diners: {},
    });
    s.mode.rounds = rounds;
    s.players.forEach((p, i) =>
      Object.assign(p, {
        character: characters[i],
        money: 4800,
        laps: 0,
        backtracks: 0,
        rentReceived: 0,
        laugh: 0,
        blade: 0,
        guard: 0,
        heldEvents: [],
        passedOwn: [],
        broker: false,
      }),
    );
    ['河谷园艺', '翼龙索道', '化石工坊', '古海航运'].forEach((n, i) => (s.market[i].name = n));
    const g = new ParkGame(s);
    g.log('园区开门，每位游客带着 4,800 元和 60 点券出发。');
    if (randomStart) g.log('随机先手：第 ' + (s.current + 1) + ' 席' + g.char().name + '先出发。');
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
        Array.isArray(p.stocks) && p.stocks.length === 4) ||
      !Array.isArray(s.market) || s.market.length !== 4 ||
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
    s.difficulty ??= 'normal';
    s.randomStart ??= false;
    s.diners ??= {};
    for (const p of s.players) {
      p.difficulty ??= s.difficulty;
      p.passedOwn ??= [];
      p.broker ??= false;
    }
    for (const m of s.market) {
      m.previous ??= m.price;
      m.history ??= [m.price];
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
    const { players, maxRounds, randomStart, difficulty, demo } = this.s;
    return ParkGame.start({
      characters: players.map((p) => p.character),
      humans: players.map((p) => p.human),
      rounds: maxRounds, randomStart, difficulty, demo,
    });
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
    return [(pos + (reverse ? 35 : 1)) % 36];
  }
  log(msg) {
    super.log(
      msg
        .replaceAll('奶币', '元')
        .replaceAll('奶家股市', '园区股市')
        .replaceAll('奶家大富翁', '园区大富翁'),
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
    return o.tile?.meal ? MEAL_LEVELS : super.buildingLimit(o);
  }
  levelCap(id) {
    return TILES[id]?.meal ? MEAL_LEVELS : 5;
  }
  // Builds are allowed where the pawn stopped, or on own lots it walked past this turn.
  buildable(id, cost) {
    const s = this.s,
      p = this.player,
      o = s.ownership[id];
    if (!TILES[id] || s.phase !== 'end' || o?.player !== p.id || o.level >= this.levelCap(id))
      return false;
    const here = p.pos === id && p.buildSite === id,
      passed = (p.passedOwn || []).includes(id);
    return (here || passed) && p.buildsUsed < 1 && p.money >= cost;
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
    if (!super.construct(id, type)) return false;
    this.afterBuild(id);
    return true;
  }
  upgrade(id) {
    const level = this.s.ownership[id]?.level;
    if (level === 0) return this.construct(id, 'residence');
    if (!super.upgrade(id)) return false;
    this.afterBuild(id);
    return true;
  }
  afterBuild(id) {
    if (TILES[id].group <= 1) this.nudge(0, 0.03, '河谷片区新建设施');
  }
  cardTargets(key) {
    return super
      .cardTargets(key)
      .filter((t) => key !== 'build' || (this.s.ownership[t.id]?.level ?? 0) < this.levelCap(t.id));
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
    for (const m of s.market) {
      const old = m.price;
      m.price = Math.max(20, Math.min(500, Math.round(m.price * (0.95 + this.rng() * 0.1))));
      m.previous = old;
      m.change = m.price - old;
      m.history = [...(m.history || []), m.price].slice(-20);
    }
    for (const p of s.players) {
      if (!p.alive) continue;
      const interest = Math.floor(p.deposit * RULES.depositInterest),
        fee = Math.round(p.loan * RULES.loanInterest);
      p.deposit += interest;
      p.loan += fee;
      if (interest || fee)
        this.log(this.char(p).name + '：存款利息 +' + interest + '，贷款利息 +' + fee + '（计入本金）。');
    }
    // Dividends are paid on the market's weekly rest day.
    if (stockClosed(s.round))
      for (const p of s.players) {
        if (!p.alive) continue;
        const total = p.stocks.reduce(
          (n, q, i) => n + q * Math.floor(s.market[i].price * DIVIDEND_RATE),
          0,
        );
        if (total > 0) this.income(p, total, '股票分红');
      }
    this.log('第 ' + s.round + ' 轮开始，园区股市行情已更新。');
  }
  // 34 号地质馆：落地当回合买入股票按九折成交。
  trade(stock, qty) {
    const p = this.player,
      m = this.s.market[stock];
    if (!(p.broker && qty > 0 && m)) return super.trade(stock, qty);
    const list = m.price;
    m.price = Math.max(1, Math.round(list * 0.9));
    let ok;
    try {
      ok = super.trade(stock, qty);
    } finally {
      m.price = list;
    }
    if (ok) this.log('地质馆认购九折成交。');
    return ok;
  }
  end() {
    const p = this.player;
    if (!super.end()) return false;
    p.broker = false;
    p.passedOwn = [];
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
    if (TILES[id].meal) return mealFee(id, level, die, this.paired(id));
    const base = this.baseRent(id, level);
    const support = o
      ? this.owned(this.s.players[o.player])
          .filter((e) => e.tile.id !== id && !e.tile.meal && e.tile.group === TILES[id].group)
          .reduce((n, e) => n + this.baseRent(e.tile.id, e.level), 0)
      : 0;
    return base + Math.min(base, Math.round(support * 0.35));
  }
  rent(id, level, visitor = this.player, die = this.s.dice[0] || 1) {
    return this.facilityFee(id, this.nominalRent(id, level, visitor, die));
  }
  minimumRent() {
    const v = Object.keys(this.s.ownership)
      .map((id) => this.rent(+id, undefined, this.player, 1))
      .filter((n) => n > 0);
    return v.length ? Math.min(...v) : 100;
  }
  step() {
    const s = this.s,
      p = this.player;
    if (s.phase !== 'moving') return false;
    if (!s.remaining) {
      p.reverse = false;
      this.land();
      return true;
    }
    const from = p.pos;
    p.pos = this.routes(from, { reverse: p.reverse })[0];
    s.remaining--;
    s.moveSteps++;
    if (s.moveSteps === 1) p.passedOwn = [];
    if (p.pos === 7) p.bankAccess = true;
    if (s.remaining > 0 && !p.reverse && s.ownership[p.pos]?.player === p.id)
      (p.passedOwn ||= []).push(p.pos);
    if (s.blocks[p.pos] !== undefined) {
      delete s.blocks[p.pos];
      s.remaining = 0;
      this.log('施工围栏截停了棋子。');
    }
    if (from === 0 && p.reverse) p.backtracks++;
    if (p.pos === 0 && !p.reverse) {
      if (p.backtracks) p.backtracks--;
      else this.completeLap();
    }
    return true;
  }
  completeLap() {
    const s = this.s,
      p = this.player,
      received = p.rentReceived;
    p.rentReceived = 0;
    p.laps++;
    this.income(p, RULES.startIncome, '经过起点');
    this.coupons(p, RULES.startCoupons);
    if (p.character === 'frog') {
      p.laugh++;
      this.log('奶蛙获得一次「捧腹大笑」。');
    }
    if (p.character === 'dog') {
      p.blade++;
      p.guard++;
      this.log('刀盾狗获得一把刀和一面盾。');
    }
    if (p.character === 'penguin') {
      const die = this.int(6) + 1;
      p.money += die * 200;
      const msg = '奖励骰 ' + die + ' × 200 = ' + money(die * 200);
      this.log('咕咕嘎嘎！' + msg);
      this.cue('chirp', p.id, msg);
    }
    if (p.character === 'whale' && !received) {
      const payers = Array.from(
        { length: s.players.length - 1 },
        (_, i) => (p.id + i + 1) % s.players.length,
      ).filter((i) => s.players[i].alive);
      s.rice = { owner: p.id, payers, rate: this.minimumRent() };
      s.phase = 'rice';
      this.log('敲盆收大米饭，每位游客支付 ' + money(s.rice.rate) + '。');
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
      if (p.pos === 19) this.nudge(2, 0.03, '化石勘探站迎来访客');
      if (p.pos === 11) this.nudge(1, -0.08, '暴雨影响索道运行');
      this.drawCard(t.tag);
      return;
    }
    if (t.tag === 'stock') {
      p.broker = true;
      this.log('来到地质馆，本回合买入股票享九折。');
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
      this.log('搭乘索道直达' + TILES[this.player.pos].name + '。');
      this.cue('cable');
      this.nudge(1, 0.04, '游客乘坐索道');
    }
    this.s.phase = 'end';
    return true;
  }
  collectProperty(id) {
    const s = this.s,
      o = s.ownership[id],
      fee = this.rent(id);
    if (!o || !fee) {
      this.log('该设施暂停收费。');
      return;
    }
    s.invoice = { tile: id, raw: fee, owner: o.player, die: s.dice[0], paired: this.paired(id) };
    s.phase = 'rent';
  }
  payRent(useLaugh = false) {
    const s = this.s,
      p = this.player,
      i = s.invoice;
    if (s.phase !== 'rent' || !i || (useLaugh && !p.laugh)) return false;
    s.invoice = null;
    s.phase = 'end';
    if (TILES[i.tile].meal) {
      s.diners ??= {};
      s.diners[i.tile] = (s.diners[i.tile] || 0) + 1;
    }
    if (useLaugh || p.shield) {
      if (useLaugh) {
        p.laugh--;
        this.cue('laugh', p.id, '哈哈哈！省下 ' + money(this.payment(i.raw, i.owner)));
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
    if (TILES[i.tile].group >= 4) this.nudge(3, 0.02, '古海片区收租');
    this.bill(p.id, i.raw, i.owner, 'rent', TILES[i.tile].name + '租金', 'end');
    return true;
  }
  payment(n, to, p = this.player) {
    return this.s.billing?.kind === 'rice' ? n : super.payment(n, to, p);
  }
  recordTransfer(to, amount, kind) {
    const k = this.s.billing?.kind || kind;
    super.recordTransfer(to, amount, k);
    if (k === 'rent' && Number.isInteger(to) && amount > 0)
      this.s.players[to].rentReceived += amount;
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
  }
  settle() {
    if (!super.settle()) return false;
    this.closeBill();
    return true;
  }
  bankrupt() {
    if (!super.bankrupt()) return false;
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
      s.rice = null;
      s.phase = 'moving';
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
    s.draw = null;
    s.phase = 'end';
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
    s.draw = null;
    s.phase = 'end';
    if (defense) {
      if (defense === 'guard') p.guard--;
      else p.eventWard = false;
      this.log(this.char(p).name + '挡下「' + e.name + '」，免除惩罚。');
      this.cue('guard', p.id, '挡住了！');
      return true;
    }
    this.applyEvent(p, e);
    return true;
  }
  applyEvent(p, e) {
    if (e.effect === 'cash') this.income(p, e.n, '领取奖励');
    if (e.effect === 'tickets') this.coupons(p, e.n);
    if (e.effect === 'teleport' || e.effect === 'rest') {
      p.pos = e.n;
      p.history = [];
      p.buildSite = null;
      if (e.effect === 'rest') p.skip = 1;
    }
    if (e.effect === 'market') {
      const m = this.s.market[0];
      this.nudge(0, Math.min(500, m.price + e.n) / m.price - 1, '恐龙展开幕');
    }
    if (e.bagId === 'fossil-award') this.nudge(2, 0.03, '化石获奖带动关注');
    if (e.effect === 'fine') this.bill(p.id, e.n, null, 'fine', e.name, 'end');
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
    if (s.phase === 'rice') return this.nextRice();
    if (s.phase === 'departure') return this.roll();
    if (s.phase === 'roll') {
      if (p.skip && p.cards.includes('recover')) this.card(p.cards.indexOf('recover'));
      if (Math.min(p.money, p.deposit) > 0 && p.money < 1500 && this.canBank())
        this.bank('withdraw', Math.min(1000, p.deposit));
      if (p.money > budget.invest && !stockClosed(s.round) && !p.aiTradeDone) {
        this.trade(s.round % 4, 1);
        p.aiTradeDone = true;
      }
      if (p.heldEvents.length && this.playHeldEvent(0)) return true;
      return this.roll();
    }
    if (s.phase === 'buy') return this.buy(p.money >= t.price + budget.buy);
    if (s.phase === 'auction') return this.aiAuction();
    if (s.phase === 'estate') return this.resolveEstate(p.money > this.takeoverPrice(p.pos) + budget.takeover);
    if (s.phase === 'rent') return this.payRent(!p.shield && p.laugh > 0);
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
      const own = this.owned(p).sort((a, b) => a.tile.price - b.tile.price);
      if (own.length) return this.sell(own[0].tile.id);
      return this.bankrupt();
    }
    if (s.phase === 'end') {
      const site = this.upgradeSites()[0];
      if (site !== undefined && p.money > this.buildPrice(TILES[site]) + budget.build) this.upgrade(site);
      if (p.broker && !stockClosed(s.round) && p.money > budget.invest * 0.6) {
        const pick = s.market.reduce((b, m, i) => (m.change > s.market[b].change ? i : b), 0);
        const lot = Math.min(5, Math.floor((p.money - budget.invest * 0.6) / s.market[pick].price));
        if (lot > 0) this.trade(pick, lot);
        p.broker = false;
      }
      if (this.canShop() && p.tickets >= 45 && !p.cards.includes('steal')) this.shop('steal');
      if (this.canShop() && p.money > 3200 && !p.vehicle) this.vehicle(1);
      if (this.canBank() && !bankClosed(s.round) && p.money > 3500) this.bank('deposit', 500);
      return this.end();
    }
    return false;
  }
}
export { auctionMinimum };
