import { qrcode } from 'qrcode-generator';
import { CAST, ORDER, SEATS, money } from './park.js';
import { goalFloor, GOAL_OPTIONS } from './game.js';

const escapeText = (value) => String(value ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const disable = (disabled) => disabled ? ' disabled' : '';
const button = (key, text, kind = 'secondary', disabled = false) =>
  `<button type="button" class="${kind}" data-net="${key}"${disable(disabled)}>${text}</button>`;
const status = ({online, busy}) =>
  `<span class="net-status${online ? '' : ' offline'}" role="status">${!online ? '未连接' : busy ? '同步中' : '已连接'}</span>`;
const errorLine = (error) =>
  `<p id="netError" role="alert"${error ? '' : ' hidden'}>${escapeText(error)}</p>`;
const nickname = (name) =>
  `<label class="net-name">昵称<input id="netName" class="field" autocomplete="nickname" placeholder="输入 1 至 12 个字" value="${escapeText(name)}" maxlength="24"></label>`;

function home(props) {
  const { name, code, canResume, resumeCode, online, busy, art, error } = props;
  const locked = busy || !online;
  return `<div class="net-banner">
    <div>${status(props)}<strong>好友探险队</strong><p>2 至 6 席 · 可邀请电脑同行</p></div>
    <img src="${art.animals.long}" alt=""><img src="${art.animals.wing}" alt="">
  </div>
  <div class="net-home">
    ${nickname(name)}
    ${errorLine(error)}
    ${button('create', '创建房间', code ? 'secondary' : 'primary', locked)}
    <div class="net-divider">已有房间号</div>
    <div class="net-join">
      <input class="field" id="netCode" aria-label="房间号" placeholder="6 位房间号" autocomplete="off"
        inputmode="numeric" maxlength="6" value="${escapeText(code)}">
      ${button('join', '加入房间', code ? 'primary' : 'secondary', locked)}
    </div>
    ${button('resume', '重返房间' + (canResume ? ' · ' + escapeText(resumeCode) : ''), 'net-return', !canResume || locked)}
    ${button('back', '返回游戏大厅', 'net-back')}
  </div>`;
}

let lastCode, lastSvg;
function qrImage(invite) {
  if (lastCode !== invite) {
    const qr = qrcode(0, 'M');
    qr.addData(invite);
    qr.make();
    lastSvg = qr.createSvgTag({ scalable: true, cellSize: 2, margin: 8 });
    lastCode = invite;
  }
  return lastSvg;
}

function invitation(props) {
  const { room, invite, origins = [] } = props;
  const choices = origins.length > 1
    ? `<select class="field" id="netOrigin" aria-label="邀请地址">${origins.map(origin =>
      `<option value="${escapeText(origin)}"${invite?.startsWith(origin + '/') ? ' selected' : ''}>${escapeText(origin)}</option>`
    ).join('')}</select>` : '';
  const share = invite ? `<div class="net-link">
      <input id="netInvite" class="field" aria-label="邀请链接" readonly value="${escapeText(invite)}">
      ${button('copy', '复制邀请链接', 'net-copy')}
    </div>
    <p id="netCopyStatus" role="status">${invite.startsWith('https://')
      ? '好友可扫码或打开链接加入，临时网址关闭后失效。'
      : '连接同一局域网后，扫码或打开链接加入。'}</p>`
    : '<p>未找到可分享的地址。请检查网络，或从局域网地址打开游戏。</p>';
  return `<section class="net-invite">
    <div>
      <div class="net-number">房间号 <strong id="netRoomCode">${escapeText(room.code)}</strong>${status(props)}</div>
      ${choices}${share}
    </div>
    ${invite ? `<div class="net-qr" role="img" aria-label="邀请好友二维码">${qrImage(invite)}</div>` : ''}
  </section>`;
}

function roster({room, seat, art, locked}) {
  const {seats, settings, host} = room;
  const {count, ai} = settings;
  const full = seats.every(Boolean);
  const amend = seat === host ? `<div class="net-bots">
    ${button('removeAI', '− 移除电脑', 'minor', locked || !ai)}
    ${button('addAI', '＋ 添加电脑', 'minor', locked || (full && count >= 6))}
  </div>` : '';
  const rows = seats.map((player, i) => {
    const number = String(i + 1).padStart(2, '0');
    if (!player) return `<li data-net-seat="${i}" class="net-empty"><b>${number}</b>等待好友加入</li>`;
    const { character, name, human, online, ready, offlineSince } = player;
    const roles = (host === i ? '<em>房主</em>' : '') + (seat === i ? '<em>我</em>' : '');
    const state = human ? online ? '在线' : '离线' : '电脑';
    const canRemove = human && !online && host === seat && !!offlineSince;
    const stateLabel = !human || (online && ready) ? '已准备' : online ? '未准备' : '等待重连';
    const right = canRemove
      ? `<button type="button" class="minor" data-net="replace" data-replace="${i}">移出</button>`
      : `<strong class="${stateLabel === '已准备' ? 'net-ready' : ''}">${stateLabel}</strong>`;
    return `<li data-net-seat="${i}" class="${i === seat ? 'net-mine' : ''}">
      <b>${number}</b><img src="${art[character]}" style="--seat:${SEATS[i]}" alt="">
      <div><div class="net-player"><b title="${escapeText(name)}">${escapeText(name)}</b>${roles}</div>
        <span>${CAST[character].name} · ${state}</span></div>
      ${right}
    </li>`;
  }).join('');
  return `<section class="net-party">
    <header><h3>探险队 · ${seats.filter(Boolean).length}/${count} 席</h3>${amend}</header>
    <ol>${rows}</ol>
  </section>`;
}

function profile({room, seat, art, locked}) {
  const me = room.seats[seat];
  const cards = ORDER.map(character => {
    const player = room.seats.find(p => p?.character === character);
    const selected = character === me.character;
    const unavailable = player?.human && !selected;
    const hint = unavailable ? '已有玩家选择' : player && !selected ? '与电脑交换' : CAST[character].skill;
    return `<button type="button" data-character="${character}" aria-pressed="${selected}"
      title="${hint}"${disable(locked || unavailable)}>
      <img src="${art[character]}" alt="">${CAST[character].name}
    </button>`;
  }).join('');
  return `<section class="net-profile">
    <div>${nickname(me.name)}${button('profile', '保存昵称', 'secondary', locked)}</div>
    <div class="net-choice"><h3>我的角色</h3><span>${CAST[me.character].name} · ${CAST[me.character].skill}</span></div>
    <div class="net-cast">${cards}</div>
  </section>`;
}

function settingsPanel({room, seat, locked}) {
  const {settings, seats, host} = room;
  const disabled = host !== seat || locked;
  const minSeats = seats.filter(Boolean).length;
  const menu = (key, name, list) => {
    const opts = list.map(([value, text, off]) =>
      `<option value="${value}"${settings[key] === value ? ' selected' : ''}${disable(off)}>${text}</option>`
    ).join('');
    return `<label>${name}<select data-setting="${key}" class="field"${disable(disabled)}>${opts}</select></label>`;
  };
  const goals = GOAL_OPTIONS.filter(n => n >= goalFloor(settings.startMoney));
  return `<section class="net-settings">
    <h3>对局设置 <small>房主修改后，全员需重新准备</small></h3>
    <div>
      ${menu('count', '总人数', [2, 3, 4, 5, 6].map(n => [n, n + ' 席', n < minSeats]))}
      ${menu('rounds', '轮数', [10, 20, 30, 50].map(n => [n, n + ' 轮']))}
      ${menu('difficulty', '电脑难度', [['easy','轻松'],['normal','普通'],['hard','进阶']])}
      ${menu('startMoney', '初始资金', [3600, 4800, 6400, 8000].map(n => [n, money(n)]))}
      ${menu('goal', '目标净资产', [[0, '不设目标'], ...goals.map(n => [n, money(n)])])}
      ${menu('randomStart', '先手', [[false, '第一席'], [true, '随机']])}
    </div>
  </section>`;
}

function waiting(props) {
  const {room, seat, locked, error} = props;
  const {seats, host} = room;
  const ready = seats[seat].ready;
  const missing = seats.filter(p => !p).length;
  const offline = seats.some(p => p?.human && !p.online);
  const waitingFor = seats.filter(p => p?.human && !p.ready).length;
  const info = missing ? '还差 ' + missing + ' 位队员' : offline ? '等待离线队员重连'
    : waitingFor ? '还有 ' + waitingFor + ' 人未准备' : host === seat ? '全员就绪，出发吧！' : '等待房主开始游戏';
  return `${invitation(props)}
    <div class="net-body">
      ${roster(props)}
      <div class="net-options">${profile(props)}${settingsPanel(props)}</div>
    </div>
    <footer class="net-actions">
      ${errorLine(error)}
      <div>${button('leave', '退出房间', 'net-leave', locked)}
        <span role="status">${info}</span>
        ${button('ready', ready ? '取消准备' : '准备', ready ? 'secondary' : 'primary', locked)}
        ${seat === host ? button('start', '开始游戏', 'primary', locked || missing || offline || waitingFor) : ''}
      </div>
    </footer>`;
}

async function copyLink(panel) {
  const input = panel.querySelector('#netInvite');
  const note = panel.querySelector('#netCopyStatus');
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(input.value);
      copied = true;
    } catch { /* Continue with the selected text on LAN or without permission. */ }
  }
  if (!copied && input.isConnected) {
    input.focus();
    input.select();
    try { copied = document.execCommand('copy'); } catch { /* Text remains selected. */ }
  }
  note.textContent = copied ? '邀请链接已复制，可以发给好友了。' : '已选中邀请链接，请长按或按复制快捷键。';
}

function restoreDraft(root, room) {
  const previous = root.querySelector('.net-shell');
  if (!previous || previous.dataset.room !== (room?.code ?? '')) return () => { root.scrollTop = 0; };
  const scroll = root.scrollTop;
  const drafts = [...previous.querySelectorAll('input:not([readonly])')];
  const active = document.activeElement;
  return () => {
    for (const input of drafts) {
      const field = root.querySelector('#' + input.id);
      if (input.defaultValue !== input.value) field.value = input.value;
      if (active === input) {
        field.focus({preventScroll:true});
        field.setSelectionRange(input.selectionStart, input.selectionEnd);
      }
    }
    root.scrollTop = scroll;
  };
}

// Use a dedicated command namespace: neither clicks nor settings here should
// reach the single-player controller or touch its preferences.
export function renderLobby(root, props) {
  const { room, seat, online, busy, send, back, selectOrigin } = props;
  const locked = !online || busy;
  const restore = restoreDraft(root, room);
  const panel = document.createElement('div');
  panel.className = 'net-shell';
  panel.dataset.room = room?.code ?? '';
  panel.innerHTML = room ? waiting({ ...props, locked }) : home(props);
  root.replaceChildren(panel);
  restore();

  const nameField = panel.querySelector('#netName');
  const codeField = panel.querySelector('#netCode');
  const message = panel.querySelector('#netError');
  const warn = (field, text) => {
    message.hidden = false;
    message.textContent = text;
    field.focus();
  };
  const configure = settings => send({ type: 'settings', settings });
  function run(type, target) {
    if (type === 'back') return back();
    if (type === 'copy') return copyLink(panel);
    if (locked) return;
    if (['create', 'join', 'profile'].includes(type)) {
      const name = nameField.value.trim();
      if (!name || [...name].length > 12) return warn(nameField, '请输入 1 至 12 个字的昵称。');
      if (type !== 'join') return send({type, name});
      const code = codeField.value.trim();
      if (!/^\d{6}$/.test(code)) return warn(codeField, '请输入 6 位数字房间号。');
      return send({type, code, name});
    }
    if (type === 'ready') return send({type, ready: !room.seats[seat].ready});
    if (type === 'replace') return send({type, seat: Number(target.dataset.replace)});
    if (type === 'removeAI') return configure({ ai: room.settings.ai - 1 });
    if (type === 'addAI') {
      const {ai, count} = room.settings;
      return configure({ai: ai + 1, count: room.seats.every(Boolean) ? count + 1 : count});
    }
    if (['start', 'resume', 'leave'].includes(type)) return send({type});
  }

  panel.onclick = event => {
    const target = event.target.closest('button');
    if (!target || target.disabled) return;
    const character = target.dataset.character;
    if (character) {
      if (!locked && room.seats[seat].character !== character) send({ type: 'profile', character });
    } else run(target.dataset.net, target);
  };
  panel.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing || event.repeat || ![nameField, codeField].includes(event.target)) return;
    event.preventDefault();
    run(room ? 'profile' : (event.target === codeField || codeField.value ? 'join' : 'create'));
  };
  panel.onchange = ({target}) => {
    if (target.id === 'netOrigin') return selectOrigin(target.value);
    const key = target.dataset.setting;
    if (!key || locked || room.host !== seat) return;
    const value = key === 'difficulty' ? target.value :
      key === 'randomStart' ? target.value === 'true' : Number(target.value);
    configure({[key]: value});
  };
  const invite = panel.querySelector('#netInvite');
  if (invite) invite.onclick = () => invite.select();
  // The server also checks the grace period. The button becomes available
  // even if no other room message arrives in the meantime.
  for (const btn of panel.querySelectorAll('[data-replace]')) {
    const player = room.seats[+btn.dataset.replace];
    const enable = () => {
      if (!btn.isConnected) return;
      const remain = Math.ceil((player.offlineSince + 60_000 - Date.now()) / 1000);
      btn.disabled = locked || remain > 0;
      btn.textContent = remain > 0 ? remain + ' 秒后可移出' : '移出房间';
      if (remain > 0) setTimeout(enable, 1000);
    };
    enable();
  }
}
