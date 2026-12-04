import { ParkGame, auctionMinimum } from './game.js';
import {
  CAST,
  ORDER,
  SEATS,
  TILES,
  EVENTS,
  BAG_EVENTS,
  LANDMARKS,
  ZONES,
  CARD_NAMES,
  money,
} from './park.js';
import { CARDS, VEHICLES } from '../dist/content.js';
import { bankClosed, stockClosed, RULES } from '../dist/rules-config.js';
import { createBoard } from './board.js';
import { createCodex, CODEX } from './codex.js';
import { showDice, stepDelay, diceCubes } from './dice.js';
import { soundBank } from './audio.js';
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
  speed = Number.isInteger(config.speed) ? config.speed : config.fast ? 1 : 0,
  mode = 'lobby',
  g,
  board,
  selected = 1,
  modal = '',
  timer,
  toastTimer,
  lastCue = 0,
  saveOK = true;
let chars = ORDER.slice(0, 6),
  humans = [true, false, false, false, false, false],
  count = 4,
  rounds = 30;
// On a phone the feed would cover the map, so it starts folded unless the player chose otherwise.
let feedPref = config.feedOpen;
let feedAuto = false,
  showingDice = false,
  feedOpen = feedPref ?? !matchMedia('(max-width: 730px)').matches;
let bankAmount = '300',
  bankMessage = '',
  codexKind = 'long',
  codex = null,
  lastMoney = [];
const audio = soundBank();
audio.enable(sound);
audio.prepare();
function displayName(p) {
  return CAST[p.character].name;
}
function shortName(c) {
  return c === 'whale' ? '肥鱼女仆' : CAST[c].name;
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
  write(prefs, { sound, speed, feedOpen: feedPref });
  audio.enable(sound);
  document.querySelectorAll('[data-act="audio"]').forEach((b) => {
    b.innerHTML = icon(sound ? 'sound' : 'mute');
    b.title = b.ariaLabel = sound ? '关闭音效' : '开启音效';
  });
}
const facility = {
  start: '经过起点收入 400 元、25 点券，并结算过圈技。',
  bank: '经过或停留可存取款、借还款，逢第 3、10、17… 轮休息。',
  shop: '领取点券和一张卡，可购买道具或交通工具。',
  stock: '查看四家园区企业的股价，逢每第七轮休市。',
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
  const left = LANDMARKS[t.id]?.[1] || ZONES[t.group];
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
          stock: '园区股市',
          hospital: '探访与休养',
          jail: '园区检查',
          cable: '免费乘索道',
        }[t.tag];
  const quote = t.meal
    ? '点数 × 150' + (s.paired(t.id) ? ' × 2' : '')
    : t.kind === 'property'
      ? '挂牌租金 ' + money(s.rent(t.id))
      : '';
  $('fieldnote').innerHTML =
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
    (quote ? '<small>' + quote + '</small>' : '') +
    '</div></div>';
  $('fieldnote').title = facility[t.tag] || t.name;
}
function lobby() {
  const stored = ParkGame.load(read(BANK)),
    people = humans.slice(0, count).filter(Boolean).length;
  $('lobbyActions').innerHTML =
    '<button class="party-summary" data-act="setup"><span class="portrait-stack">' +
    chars.slice(0, count).map(img).join('') +
    '</span><span><b>' +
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
    btn('setup', icon('settings') + '对局设置', 'entry-option') +
    '</div><div class="entry-links">' +
    btn('demos', icon('ticket') + '技能试玩', 'quiet') +
    '</div>';
}
function stat(p) {
  switch (p.character) {
    case 'frog':
      return '大笑 × ' + p.laugh;
    case 'dog':
      return '刀 × ' + p.blade + '　盾 × ' + p.guard;
    case 'penguin':
      return '过圈奖励骰 × 200 元';
    case 'whale':
      return '本圈实收 ' + money(p.rentReceived);
    default:
      return CAST[p.character].skill;
  }
}
const SPEEDS = ['慢速解说', '快进', '极速'];
const deckOf = (card) => Object.keys(EVENTS).find((d) => EVENTS[d].includes(card)) || 'chance';
const effectIcon = (card) =>
  ({ cash: 'cash', fine: 'fare', tickets: 'pass', teleport: 'gondola', market: 'market' })[card.effect] ||
  (card.n === 30 ? 'bars' : 'ward');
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
      ' 席操作。</p>' +
      btn('accept', '已经接手', 'primary') +
      '</div>'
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
  if (ph === 'departure') {
    title = '出发准备中';
    desc = '正在结算出发效果。';
  } else if (ph === 'roll') {
    title = p.skip ? '本回合休养' : '准备出发';
    desc = p.skip ? '可先在道具包中使用恢复卡。' : t.name + ' · ' + stat(p);
    action(
      'roll',
      icon('dice') + (p.skip ? '结算休养' : p.forced ? '掷出 ' + p.forced + ' 点' : '掷骰子'),
    );
  } else if (ph === 'moving') {
    title = '沿园区前进';
    desc = t.name + ' · 还剩 ' + s.remaining + ' 步';
    card = '<div class="dice" aria-label="骰面 ' + s.dice.join('、') + '">' + diceCubes(s.dice, false) + '</div>';
  } else if (ph === 'buy') {
    title = t.name;
    desc =
      '经营权 ' +
      money(t.price) +
      ' · ' +
      (t.meal ? '租金按行走骰面计算' : '初始租金 ' + money(t.baseRent));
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
        ? i.die + ' × 150' + (i.paired ? ' × 2（双店）' : '（单店）') + ' = ' + money(i.raw)
        : '挂牌租金 ' + money(i.raw)) +
      ' · 业主 ' +
      displayName(s.players[i.owner]);
    card = '<div class="amount">' + money(p.shield ? 0 : due) + '</div>';
    if (p.laugh) action('laugh', '捧腹大笑 · 免租');
    action(
      'pay',
      p.shield ? '使用已生效的免租卡' : '支付 ' + money(due),
      p.laugh ? 'secondary' : 'primary',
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
      '。可在经营面板变卖地产或股票。';
    action('settle', '清偿账单', 'primary', p.money < s.debt.amount);
    action('bankruptcy', '申请破产', 'secondary');
  } else if (ph === 'end') {
    title = '本次行动完成';
    desc = t.name + ' · ' + stat(p);
    if (g.canUpgrade(p.pos)) action('upgrade', '建设一级 ' + money(g.buildPrice(t)), 'secondary');
    action('end', '结束回合 ' + icon('arrow'));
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
  const withheld = s.handoff;
  $('roundInfo').textContent =
    (s.demo ? '技能试玩 · ' : '') + '第 ' + s.round + ' / ' + s.maxRounds + ' 轮';
  $('panel').innerHTML =
    '<div class="turnbar"><div class="turnhead"><div class="profile">' +
    img(p.character) +
    '<div><small>第 ' +
    (p.id + 1) +
    ' 席 · ' +
    (p.human ? '玩家' : '电脑') +
    '</small><strong>' +
    shortName(p.character) +
    '</strong><span>' +
    money(p.money) +
    '</span></div></div></div>' +
    actionBox() +
    '<div class="tools">' +
    btn(
      'inventory',
      icon('bag') + '背包' + (p.heldEvents.length ? ' · ' + p.heldEvents.length : ''),
      'tool',
      !!withheld,
    ) +
    btn('manage', icon('wallet') + '经营', 'tool', !!withheld) +
    '</div></div>' +
    '<div class="ledgerbar"><div class="players">' +
    seats +
    '</div>' +
    btn('log', icon('list') + '流水', 'logbtn') +
    '</div>' +
    '<div class="tinylog" role="status">' +
      esc(s.logs[0]?.text) +
      '</div>';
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
        '<li><b>第 ' +
        e.round +
        ' 轮 · ' +
        esc(shortName(g.s.players[e.seat].character)) +
        '</b>' +
        e.lines.map((line) => '<span>' + esc(line) + '</span>').join('') +
        '</li>',
    )
    .join('');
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
    d = s.draw;
  let key = '',
    html = '';
  if (d && (s.phase === 'intercept' || s.phase === 'reveal')) {
    key = 'back:' + d.deck + ':' + s.phase;
    html =
      '<div class="card back ' +
      d.deck +
      '"><div class="card-inner">' +
      cardBack(d.deck, s.phase === 'intercept' ? '持刀人可抢牌' : '即将翻开') +
      '</div></div>';
  } else if (d && s.phase === 'cardEffect') {
    const e = EVENTS[d.deck][d.index];
    key = 'face:' + d.deck + ':' + d.index;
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
      '</span></header><div class="card-art">' +
      icon(effectIcon(e)) +
      '</div><h4>' +
      e.name +
      '</h4><p>' +
      e.text +
      '</p><footer>' +
      displayName(s.players[d.holder]) +
      ' 持有</footer></div></div></div>';
  }
  if (el.dataset.key === key) return;
  const flip = key.startsWith('face:') && el.dataset.key === 'back:' + d?.deck + ':reveal';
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
  if (ready) {
    $('rollActor').textContent = shortName(p.character) + ' · 轮到你了';
    $('rollLabel').textContent = p.skip
      ? '结算休养'
      : p.forced
        ? '掷出 ' + p.forced + ' 点'
        : '掷骰出发';
  }
  const history = s.aiHistory;
  $('aiFeed').hidden =
    !s.players.some((q) => !q.human) || !!s.handoff || (!history.length && p.human);
  const toggle = btn('feed', icon('list') + '电脑动态 ' + (feedOpen ? '▴' : '▾'), 'feed-toggle');
  $('aiFeed').innerHTML =
    toggle +
    (feedOpen
      ? '<div class="feed-body">' +
        (history.length
          ? '<ol>' + feedRows(history.slice(-3)) + '</ol>'
          : '<p>等待首次行动。</p>') +
        btn('aiJournal', '查看完整记录', 'text-link') +
        '</div>'
      : '');
  $('aiFeed').firstElementChild.setAttribute('aria-expanded', String(feedOpen));
  $('speedLabel').textContent = speed + 1 + '×';
  cardStage();
}
function render() {
  const playing = mode === 'play';
  $('entry').hidden = playing;
  $('table').hidden = !playing;
  if (!playing) {
    lobby();
    return;
  }
  board.sync(g.s, stepDelay(g.player.human, speed));
  gamePanel();
  field();
  overlays();
}
function onSelect(id) {
  selected = id;
  board.select(id);
  field();
}
// Build the 3D board while the lobby is idle so that starting a game is instant.
function prewarm() {
  if (mode !== 'lobby' || board) return;
  board = createBoard($('scene'), onSelect);
  board.pause(true);
  board.select(null);
  board.warm();
}
function setGame(game) {
  mode = 'play';
  g = game;
  showingDice = g.s.phase === 'moving' && g.s.moveSteps === 0 && g.s.remaining > 0;
  $('rollStage').hidden = !showingDice;
  if (showingDice)
    showDice($('rollStage'), g.s.dice, displayName(g.player), g.player.reverse, speed, {
      compact: !g.player.human,
    });
  modal = '';
  lastMoney = [];
  lastCue = g.s.cue?.id || 0;
  selected = g.player.pos;
  $('entry').hidden = true;
  $('table').hidden = false;
  board ??= createBoard($('scene'), onSelect);
  board.pause(false);
  board.select(selected);
  save();
  render();
  schedule();
}
function schedule() {
  clearTimeout(timer);
  if (mode !== 'play' || modal || document.hidden || g.s.phase === 'finished' || g.s.handoff)
    return;
  if (showingDice) {
    timer = setTimeout(
      () => {
        showingDice = false;
        $('rollStage').hidden = true;
        schedule();
      },
      speed === 0 ? 1650 : speed === 1 ? 1000 : 620,
    );
    return;
  }
  const ph = g.s.phase,
    auto = ['moving', 'departure', 'rice'].includes(ph) || !g.actor.human;
  if (!auto) return;
  const delay =
    ph === 'moving'
      ? stepDelay(g.player.human, speed)
      : ph === 'departure'
        ? 180
        : speed === 0
          ? 1250
          : speed === 1
            ? 580
            : 320;
  timer = setTimeout(() => change(() => g.aiMove()), delay);
}
document.addEventListener('visibilitychange', schedule);
function change(fn) {
  const s = g.s,
    before = s.phase,
    pos = g.player.pos,
    actor = g.actor.id,
    oldCurrent = s.current;
  const ok = fn();
  if (ok === false) {
    toast('当前条件不满足，请检查余额或使用时机。');
    return false;
  }
  const rolled = ['roll', 'departure'].includes(before) && s.phase === 'moving';
  if (rolled) {
    showingDice = true;
    showDice($('rollStage'), s.dice, displayName(g.player), g.player.reverse, speed, {
      compact: !g.player.human,
    });
    audio.play('roll');
  }
  if (s.cue && s.cue.id !== lastCue) {
    lastCue = s.cue.id;
    audio.play(s.cue.kind);
    toast(s.cue.caption || '索道已抵达');
  } else if (before === 'moving' && g.player.pos !== pos) audio.play('step');
  else if (['buy', 'rent', 'rice'].includes(before)) audio.play('coin');
  else if (before === 'reveal') audio.play('flip');
  if (
    (s.current === oldCurrent && g.player.pos !== pos) ||
    before === 'roll' ||
    (before === 'end' && s.phase === 'roll')
  ) {
    selected = g.player.pos;
    board.select(selected);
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
  if (modal) fillModal();
  schedule();
  return true;
}
function disposeCodex() {
  codex?.dispose();
  codex = null;
}
function mountCodex() {
  disposeCodex();
  const canvas = $('codexCanvas');
  if (canvas) codex = createCodex(canvas, codexKind);
}
function skipDice() {
  if (!showingDice) return;
  showingDice = false;
  $('rollStage').hidden = true;
  schedule();
}
function show(name) {
  clearTimeout(timer);
  disposeCodex();
  if (mode === 'play') board.pause(true);
  modal = name;
  fillModal();
  if (!$('dialog').open) $('dialog').showModal();
}
function close() {
  disposeCodex();
  if ($('dialog').open) $('dialog').close();
  modal = '';
  if (mode === 'play') board.pause(false);
  schedule();
}
function lobbyMode() {
  close();
  clearTimeout(timer);
  mode = 'lobby';
  showingDice = false;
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
          ? '本回合经过银行，或停在银行时可办理。'
          : '银行营业中，本回合可办理业务。';
  return (
    '<section class="item bank-desk"><b>侏罗纪银行</b><p>' +
    reason +
    '</p><div class="bank-balances"><span>现金<b>' +
    money(p.money) +
    '</b></span><span>存款<b>' +
    money(p.deposit) +
    '</b></span><span>贷款<b>' +
    money(p.loan) +
    '</b></span></div><label>办理金额 <input id="bankAmount" class="field" type="number" min="1" step="1" value="' +
    esc(bankAmount) +
    '" ' +
    (allowed ? '' : 'disabled') +
    '></label>' +
    editButtons(
      [
        ['deposit', '存入'],
        ['withdraw', '取出'],
        ['borrow', '借款'],
        ['repay', '还款'],
      ].map(([k, l]) => btn('bank:' + k, l, 'minor', !allowed)),
    ) +
    '<p class="bank-status" role="status">' +
    esc(bankMessage) +
    '</p><small>贷款额度 ' +
    money(RULES.loanLimit) +
    ' · 第 3、10、17… 轮银行休息</small></section>'
  );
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
    borrow: Math.max(0, RULES.loanLimit - p.loan),
    repay: debt ? 0 : Math.min(p.money, p.loan),
  };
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
  const n = g.s.players.length;
  for (let i = 1; i < n; i++) {
    const q = g.s.players[(a.id + i) % n];
    if (q.human) return q;
  }
  return a;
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
    (stockClosed(g.s.round) ? '本轮休市。' : '每轮更新股价。') +
    ' 每次操作 1 股。</p>' +
    g.s.market
      .map(
        (m, i) =>
          '<div class="row"><span>' +
          m.name +
          ' ' +
          money(m.price) +
          ' · ' +
          p.stocks[i] +
          ' 股</span><span>' +
          btn('trade:' + i + ':1', '买', 'minor', !stock || debt || p.money < m.price) +
          ' ' +
          btn('trade:' + i + ':-1', '卖', 'minor', !stock || !p.stocks[i]) +
          '</span></div>',
      )
      .join('') +
    '</div>' +
    '<div class="item"><b>名下地产</b>' +
    (g
      .owned(p)
      .map(
        (o) =>
          '<div class="row"><span>' +
          o.tile.name +
          ' · ' +
          o.level +
          ' 级</span>' +
          btn(
            'sellAsk:' + o.tile.id,
            '变卖 ' + money(Math.round(g.cost(o.tile, o.level) * RULES.propertySaleRatio)),
            'minor',
            !active,
          ) +
          '</div>',
      )
      .join('') || '<p>尚未购得地产。</p>') +
    '</div>' +
    '<div class="item"><b>交通工具</b><p>' +
    VEHICLES[p.vehicle].name +
    ' · 最多 ' +
    VEHICLES[p.vehicle].dice +
    ' 骰，在补给店升级。</p>' +
    editButtons(
      VEHICLES.slice(1).map((v) =>
        btn(
          'vehicle:' + v.id,
          v.name + ' ' + money(v.price),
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
        icon(effectIcon(card)) +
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
        CARDS[k].icon +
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
  const shop = Object.keys(CARDS)
    .map((k) =>
      btn(
        'shop:' + k,
        '<span class="mini-art">' +
          CARDS[k].icon +
          '</span><b>' +
          cardName(k) +
          '</b><small>' +
          g.cardPrice(k) +
          ' 点券</small>',
        'shop-card',
        !active ||
          !g.canShop() ||
          p.tickets < g.cardPrice(k) ||
          p.shopUsed >= 2 ||
          p.cards.length >= RULES.handLimit,
      ),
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
    '<h3>探险补给店</h3><p class="hint">停在补给店可购买道具，每次行动限购两张。</p><div class="shop-grid">' +
    shop +
    '</div>'
  );
}
function fillModal() {
  let title = '',
    body = '';
  if (modal === 'setup') {
    title = '对局设置';
    body =
      '<div class="setup-count"><strong>游客人数</strong><div class="counter">' +
      [2, 3, 4, 5, 6].map((n) => btn('count:' + n, n, n === count ? 'on' : '')).join('') +
      '</div></div>' +
      Array.from(
        { length: count },
        (_, i) =>
          '<div class="setting seat-setting">' +
          img(chars[i]) +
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
      btn('close', '完成设置', 'primary');
  } else if (modal === 'pause') {
    title = '对局菜单';
    body =
      '<p class="hint">' +
      (g.s.demo ? '独立技能试玩' : saveOK ? '当前进度已自动保存' : '浏览器未允许自动保存') +
      '</p>' +
      btn('close', '继续游园', 'primary') +
      btn('speed', '行动速度 · ' + SPEEDS[speed]) +
      btn('toggleSound', sound ? '关闭音效' : '开启音效') +
      btn('guide', '游园手册') +
      btn('lobby', '返回开始界面');
  } else if (modal === 'demos') {
    title = '技能试玩';
    body = [
      ['meal', '奶蛙 · 双店免租', '掷 6 走到双店餐厅，决定是否免去 1,800 元。'],
      ['rice', '蓝色大肥鱼女仆 · 敲盆收米', '整圈零实收，向三位游客逐人收取园区最低租金。'],
      ['card', '刀盾狗 · 抢牌与举盾', '在翻牌前决定是否出刀，再看是否值得用盾。'],
      ['bonus', '咕咕嘎嘎 · 奖励骰', '跨过入口，独立再掷一骰，每点得 200 元。'],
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
    body =
      '<div class="tilegrid">' +
      TILES.map(
        (t) =>
          '<button style="--zone:' +
          t.color +
          '" data-act="tile:' +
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
      '<div class="guideart"><span class="kicker">RIVER VALLEY FIELD GUIDE</span><strong>河谷探险指南</strong><span>36 格 · 24 块地产 · 9 位游客</span></div><div class="item"><b>怎么赢</b><p>每人带 4,800 元和 60 点券入园。掷骰、买地、在自己的地上建设，并向落地的游客收租。到期按存活状态与净资产结算，同分并列。最后一人存活时提前结束。</p></div><div class="item"><b>过圈与经营</b><p>正向走过入口得 400 元和 25 点券，并结算角色技能。餐厅、咖啡馆按第一枚移动骰 × 150 元收费，同主双店翻倍。索道直送对站。翻出可留用效果卡，可以立即使用或收入自己的背包，留到本人回合。罚款、送医等即时事件在翻牌后处理。运行中的对局会在本机自动保存。</p></div>' +
      ORDER.map(
        (c) =>
          '<div class="item"><b>' +
          CAST[c].name +
          ' · ' +
          CAST[c].skill +
          '</b><p>' +
          CAST[c].rules +
          '</p></div>',
      ).join('') +
      '<p class="hint">拖动棋盘旋转，滚轮缩放，点地格查看地价。音效为本地合成。基于 taoyuchen74/naiwa-monopoly（MIT）及 Three.js；角色造型参考与制作来源见项目书。</p>';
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
  } else if (modal === 'manage') {
    title = '经营面板';
    body = management();
  } else if (modal === 'inventory') {
    title = '我的背包';
    body = inventory();
  } else if (modal === 'log') {
    title = '园区流水';
    body = g.s.logs
      .map((l) => '<div class="item"><p>第 ' + l.round + ' 轮</p><b>' + esc(l.text) + '</b></div>')
      .join('');
  } else if (modal === 'results') {
    title = '本局结算';
    const ranked = g.ranking();
    let rank = 1;
    body = ranked
      .map((p, i) => {
        if (i && (g.worth(p) !== g.worth(ranked[i - 1]) || p.alive !== ranked[i - 1].alive))
          rank = i + 1;
        return (
          '<div class="item"><b>第 ' +
          rank +
          ' 名 · ' +
          displayName(p) +
          ' · ' +
          money(g.worth(p)) +
          '</b><p>过圈 ' +
          p.laps +
          ' 次 · 名下 ' +
          g.owned(p).length +
          ' 处地产' +
          (p.alive ? '' : ' · 已退场') +
          '</p></div>'
        );
      })
      .join('');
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
      '」按资产价值的 65% 卖回银行。</p>' +
      btn('sell:' + id, '确认变卖', 'primary') +
      btn('manage', '返回经营面板');
  } else if (modal === 'codex') {
    const info = CODEX.find((c) => c.id === codexKind);
    title = '园区图鉴';
    body =
      '<div class="codex-tabs">' +
      CODEX.map((c) => btn('codexKind:' + c.id, c.name, c.id === codexKind ? 'primary' : 'secondary')).join('') +
      '</div><div class="codex-stage"><canvas id="codexCanvas" aria-label="' +
      info.name +
      ' 的三维模型"></canvas><button class="codex-play" data-act="codexPlay">' +
      icon('play') +
      '落地表演</button></div><div class="item"><b>' +
      info.name +
      ' · ' +
      info.tag +
      '</b><p>' +
      info.era +
      '。' +
      info.text +
      '</p><p>' +
      info.show +
      '</p></div>';
  } else if (modal.startsWith('seat:')) {
    const p = g.s.players[+modal.split(':')[1]],
      a = g.assets(p),
      self = p.id === viewer().id,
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
      '</b></span><span>净资产<b>' +
      money(a.total) +
      '</b></span></div><div class="item"><b>园区股市</b>' +
      g.s.market
        .map((m, i) => '<div class="row"><span>' + m.name + ' ' + money(m.price) + '</span><span>' + p.stocks[i] + ' 股</span></div>')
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
      '</p></div>';
  }
  $('modalTitle').textContent = title;
  $('modalBody').innerHTML = body;
  updateBankButtons();
  if (modal === 'codex') mountCodex();
  else disposeCodex();
}
function start(demo) {
  close();
  const game = ['rice', 'bonus'].includes(demo)
    ? ParkGame.start({
        characters: demo === 'rice' ? ['whale', 'penguin', 'dog', 'frog'] : ['penguin', 'frog'],
        humans: [true, false, false, false],
        demo,
      })
    : demo === 'meal'
      ? ParkGame.start({ characters: ['frog', 'whale'], humans: [true, false], demo })
      : demo === 'card'
        ? ParkGame.start({ characters: ['frog', 'dog'], humans: [false, true], demo })
        : ParkGame.start({ characters: chars.slice(0, count), humans, rounds });
  setGame(game);
  board.intro();
}
function act(action) {
  audio.unlock();
  const [key, v, w] = action.split(':');
  if (key === 'feed') {
    feedOpen = !feedOpen;
    feedPref = feedOpen;
    feedAuto = false;
    settings();
    overlays();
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
      'tiles',
      'manage',
      'bankDesk',
      'aiJournal',
      'inventory',
      'log',
      'results',
      'bankruptcy',
      'codex',
    ].includes(key) ||
    key === 'sellAsk' ||
    key === 'seat'
  ) {
    show(action);
    return;
  }
  if (key === 'codexKind') {
    codexKind = v;
    fillModal();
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
  if (['new', 'meal', 'card', 'rice', 'bonus'].includes(key)) {
    start(key === 'new' ? null : key);
    return;
  }
  if (key === 'resume') {
    const stored = ParkGame.load(read(BANK));
    if (stored) {
      close();
      setGame(stored);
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
  if (key === 'accept') {
    g.s.handoff = null;
    save();
    render();
    schedule();
    return;
  }
  if (g.s.handoff) return;
  const p = g.player;
  const ops = {
    roll: () => g.roll(),
    buy: () => g.buy(true),
    skipBuy: () => g.buy(false),
    bid: (v) => g.auctionBid(auctionMinimum(g) + (Number(v) || 0)),
    passBid: () => g.auctionPass(),
    takeEstate: () => g.resolveEstate(true),
    leaveEstate: () => g.resolveEstate(false),
    laugh: () => g.payRent(true),
    pay: () => g.payRent(),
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
    upgrade: () => g.upgrade(p.pos),
    settle: () => g.settle(),
    bankrupt: () => g.bankrupt(),
    bank: () => {
      const amount = Number(bankAmount);
      if (!Number.isSafeInteger(amount) || amount <= 0 || !canOperate()) return false;
      const ok = g.bank(v, amount);
      bankMessage = ok
        ? { deposit: '已存入', withdraw: '已取出', borrow: '已借入', repay: '已偿还' }[v] +
          ' ' +
          money(amount)
        : '金额超过当前可办理额度。';
      return ok;
    },

    trade: () => g.trade(+v, +w),
    sell: () => g.sell(+v),
    shop: () => g.shop(v),
    vehicle: () => g.vehicle(+v),
    diceCount: () => g.setDiceCount(+v),
    use: () => g.card(+v, $('target' + v) ? Number($('target' + v).value) : undefined),
  };
  if (ops[key]) {
    if (key === 'bankrupt') close();
    if (key === 'sell') modal = 'manage';
    const ok = change(() => ops[key](v, w));
    if (['use', 'playHeld'].includes(key) && ok) {
      close();
      toast(key === 'playHeld' ? '效果卡已生效' : '已使用道具');
    }
  }
}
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
  else if (e.target.id === 'rounds') rounds = +e.target.value;
  else return;
  lobby();
  if (d.seat !== undefined)
    e.target.closest('.setting').querySelector('img').src = art[chars[+d.seat]];
});
$('close').onclick = close;
$('dialog').addEventListener('cancel', (e) => {
  e.preventDefault();
  close();
});
document.querySelectorAll('[data-cam]').forEach(
  (b) =>
    (b.onclick = () => {
      const k = b.dataset.cam;
      if (k === 'home') board.home();
      else if (k === 'labels') board.labels();
      else board.zoom(k === 'plus' ? 1.16 : 1 / 1.16);
    }),
);
// The feed would cover the tiles while the map is zoomed in, so fold it away there.
new MutationObserver(() => {
  if (mode !== 'play' || modal) return;
  const near = $('scene').dataset.detail === 'near';
  if (near && feedOpen) {
    feedAuto = true;
    feedOpen = false;
    overlays();
  } else if (!near && feedAuto) {
    feedAuto = false;
    feedOpen = true;
    overlays();
  }
}).observe($('scene'), { attributes: true, attributeFilter: ['data-detail'] });
$('rollStage').addEventListener('click', (e) => {
  if (e.target.closest('.roll-card')) skipDice();
});
document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || $('dialog').open || e.target.closest('input, select, textarea, button'))
    return;
  e.preventDefault();
  if (showingDice) skipDice();
  else if (mode === 'play' && !$('rollPrompt').hidden) act('roll');
});
settings();
render();
setTimeout(prewarm, 250);
