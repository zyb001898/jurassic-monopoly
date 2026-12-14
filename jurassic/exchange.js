import { CAST, PLACES, ZONES, money } from './park.js';
import { SECTORS, forecast, RENT_PER_LEVEL } from './visitors.js';
import { stockPosition, portfolio } from '../dist/portfolio.js';
import { stockClosed } from '../dist/rules-config.js';

const mascots = ['stego', 'wing', 'mosa', 'plesio', 'rex', 'horn'];
const signed = (n) => (n > 0 ? '+' : '') + n;
const balance = (n) => (n == null ? '成本未知' : (n < 0 ? '−' : n > 0 ? '+' : '') + money(Math.abs(n)));

function chart(m, round, stock) {
  const history = m.history.slice(-12);
  if (!history.length) history.push(m.price);
  const min = Math.min(...history),
    max = Math.max(...history);
  const points = history.map((n, i) => [
    history.length === 1 ? 233 : 9 + (i * 448) / (history.length - 1),
    max === min ? 50 : 83 - ((n - min) / (max - min)) * 68,
  ]);
  const all = points.map(([x, y]) => x.toFixed(2) + ',' + y.toFixed(2)).join(' ');
  const first = round - history.length + 1;
  const coords = points.map(([x, y], i) =>
    `<circle cx="${x}" cy="${y}" r="${i === points.length - 1 ? 5 : 3.2}" data-price="${history[i]}"
      fill="currentColor" stroke="#fff8e6" stroke-width="1.7"/>`).join('');
  return (
    '<div class="chart"><div><small>近期价格 · ' +
    history.length +
    ' 轮</small>' +
    '<span>' +
    (max === min ? '本期开盘 ' + money(m.price) : '低 ' + money(min) + '　高 ' + money(max)) +
    '</span></div>' +
    `<div class="price-plot" data-stock="${stock}" tabindex="0" role="slider" aria-label="按轮次查看股价"
      aria-valuemin="${first}" aria-valuemax="${round}" aria-valuenow="${round}"
      aria-valuetext="第 ${round} 轮，${money(history.at(-1))}">
    <svg viewBox="0 0 466 99" aria-hidden="true">` +
    '<defs><linearGradient id="fill-curve" x1="0" y1="0" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>' +
    '<path d="M5 15H461M5 49H461M5 83H461" fill="none" stroke="#d1d5c3" stroke-width="1" stroke-dasharray="4 5"/>' +
    (points.length === 1
      ? ''
      : '<polygon points="9,99 ' +
        all +
        ' 457,99" fill="url(#fill-curve)"/>' +
        '<polyline fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.8" points="' +
        all +
        '"/>') +
    '<line class="price-guide" y1="4" y2="97" stroke="currentColor" stroke-dasharray="3 3"/>' +
    coords +
    '</svg><output class="price-tip" aria-hidden="true" hidden></output></div></div>'
  );
}

// The entire column around a point is interactive, even on a small screen.
// Remember the round, not a pixel offset, when a live game replaces the sheet.
export function mountExchange(root, html) {
  const previous = root.querySelector('.price-plot');
  const focused = previous && document.activeElement === previous;
  const pinned = previous?.querySelector('.price-tip:not([hidden])') && previous.closest('dialog[open]');
  const previousRound = pinned ? Number(previous.getAttribute('aria-valuenow')) : null;
  root.innerHTML = html;
  const plot = root.querySelector('.price-plot');
  const points = [...plot.querySelectorAll('[data-price]')];
  const guide = plot.querySelector('.price-guide');
  const tip = plot.querySelector('.price-tip');
  const first = Number(plot.getAttribute('aria-valuemin'));
  const last = points.length - 1;
  const view = plot.querySelector('svg').viewBox.baseVal;
  let index = last;

  function select(i) {
    i = Math.max(0, Math.min(last, i));
    if (i === index && !tip.hidden) return;
    points[index].classList.remove('inspected');
    index = i;
    const point = points[i], x = point.cx.baseVal.value, y = point.cy.baseVal.value;
    point.classList.add('inspected');
    guide.setAttribute('x1', x);
    guide.setAttribute('x2', x);
    const price = money(+point.dataset.price);
    tip.innerHTML = '第 ' + (first + i) + ' 轮 <b>' + price + '</b>';
    tip.style.setProperty('--point-x', x / view.width * 100 + '%');
    tip.style.top = y / view.height * 100 + '%';
    tip.classList.toggle('below', y < view.height / 2);
    tip.hidden = false;
    plot.setAttribute('aria-valuenow', first + i);
    plot.setAttribute('aria-valuetext', '第 ' + (first + i) + ' 轮，' + price);
  }
  function inspect(event) {
    const box = plot.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width * view.width;
    const left = points[0].cx.baseVal.value, right = points[last].cx.baseVal.value;
    select(last ? Math.round((x - left) * last / (right - left)) : 0);
  }
  function hide() {
    tip.hidden = true;
    points[index].classList.remove('inspected');
  }
  plot.onpointerdown = plot.onpointermove = plot.onpointerenter = inspect;
  plot.onpointerleave = e => { if (e.pointerType !== 'touch') hide(); };
  plot.onblur = plot.onpointercancel = hide;
  plot.onfocus = () => select(index);
  plot.onkeydown = e => {
    const next = {ArrowLeft:index-1, ArrowRight:index+1, ArrowDown:index-1, ArrowUp:index+1, Home:0, End:last};
    if (!Object.hasOwn(next, e.key)) return;
    e.preventDefault();
    select(next[e.key]);
  };
  if (previousRound !== null && previous.dataset.stock === plot.dataset.stock && previousRound >= first) {
    select(previousRound - first);
    if (focused) plot.focus({preventScroll:true});
  }
}

// A dedicated exchange for the map shortcut. The finance sheet still includes
// compact quotes next to land and bank actions for fast debt settlement.
export function exchange({ g, p, i, lot, operate, btn, esc, art }) {
  const s = g.s,
    m = s.market[i],
    zone = SECTORS[i].zone;
  const { heat, flow, lift } = forecast(g, i);
  const pf = portfolio(g, p),
    pos = stockPosition(g, p, i);
  const closed = stockClosed(s.round),
    live = operate && g.manageable() && !closed;
  const news = m.news && m.news.round >= s.round - 1 ? esc(m.news.text) : '';
  const price = m.price;
  const buy = price * lot,
    qty = Math.min(lot, pos.qty);
  const buying = live && s.phase !== 'debt';
  const change = m.price - m.previous,
    trend = change < 0 ? 'low' : 'high';
  const selected = s.market
    .map((x, k) => {
      const a = forecast(g, k);
      const delta = x.price - x.previous,
        sign = delta > 0 ? '▲ ' : delta < 0 ? '▼ ' : '';
      return (
        '<button type="button" data-act="quote:' +
        k +
        '" aria-pressed="' +
        (k === i) +
        '" class="listing">' +
        '<span><b>' +
        esc(x.name) +
        '</b><small>' +
        ZONES[SECTORS[k].zone] +
        ' · ' +
        a.heat +
        ' 级</small></span>' +
        '<span><b>' +
        money(x.price) +
        '</b><small class="' +
        (delta < 0 ? 'low' : 'high') +
        '">' +
        sign +
        (delta ? Math.abs(delta) : '持平') +
        '</small></span></button>'
      );
    })
    .join('');
  const district = PLACES.filter((a) => a.group === zone && a.kind === 'property');
  const owned = district.filter((a) => s.ownership[a.id]?.player === p.id);
  const others = district.filter((a) => s.ownership[a.id] != null && s.ownership[a.id].player !== p.id);
  const status = closed
    ? '今日休市 · 已派发红利'
    : !live
      ? '仅查看 · 出发前或行动结束时可交易'
      : s.phase === 'debt'
        ? '待清偿 · 只可卖出'
        : '交易开放 · 第 ' + (Math.floor(s.round / 7) + 1) * 7 + ' 轮分红';
  return (
    '<section class="exchange"><div class="exchange-balance"><div><b>' +
    esc(CAST[p.character].name) +
    '</b><small>' +
    status +
    '</small></div>' +
    '<div><small>现金</small><b>' +
    money(p.money) +
    '</b></div><div><small>持仓市值</small><b>' +
    money(pf.value) +
    '</b></div>' +
    '<div><small>浮动盈亏</small><b>' +
    balance(pf.unrealized) +
    '</b></div></div>' +
    '<div class="ledger-split"><nav aria-label="六支行业股" class="listings">' +
    selected +
    '</nav>' +
    '<div class="company ' +
    trend +
    '"><header><div><b>' +
    esc(m.name) +
    '</b><strong>' +
    money(m.price) +
    '</strong> ' +
    '<span>' +
    (change ? '较上轮 ' + signed(change) : '持平') +
    '</span></div><img class="field-pet" alt="" src="' +
    art.animals[mascots[i]] +
    '"></header>' +
    chart(m, s.round, i) +
    (news ? '<p class="market-news">' + news + '</p>' : '') +
    '<div class="market-factors"><span>' +
    ZONES[zone] +
    '客流 ' +
    heat +
    ' 级<b>+' +
    heat +
    '%</b></span>' +
    '<span>全岛净成交 ' +
    signed(m.orders) +
    ' 股<b>' +
    signed(flow) +
    '%</b></span><span>下轮影响<b>' +
    signed(lift) +
    '%</b></span></div>' +
    '<p class="market-area">区内租金 +' +
    heat * RENT_PER_LEVEL +
    '%　你的地产 ' +
    owned.length +
    ' 块　对手地产 ' +
    others.length +
    ' 块</p>' +
    '<div class="position"><b>持有 ' +
    pos.qty +
    ' 股</b><span>均价 ' +
    (pos.average == null ? '—' : '¥' + pos.average.toLocaleString('en-US', { maximumFractionDigits: 2 })) +
    '</span>' +
    '<span>已实现 ' +
    balance(pos.realized) +
    '</span></div>' +
    '<div class="order"><div class="lot-switch" role="group" aria-label="每次交易股数">' +
    [1, 5, 10].map((n) => btn('lot:' + n, n + ' 股', 'minor' + (n === lot ? ' on' : ''))).join('') +
    '</div>' +
    btn('trade:' + i + ':buy', '买入 ' + money(buy), 'primary', !buying || buy > p.money) +
    btn(
      'trade:' + i + ':sell',
      qty ? '卖 ' + qty + ' 股 ' + money(qty * m.price) : '卖出',
      'secondary',
      !live || !qty,
    ) +
    '</div></div></div>' +
    '<p class="hint">每级客流给行业股增加 1% 涨幅，每净买入 1 股增加 0.5%，净卖出则扣减。买卖影响最高为 ±8%。下轮价格还受行情波动和园区新闻影响。分红日休市。</p>' +
    '</section>'
  );
}
