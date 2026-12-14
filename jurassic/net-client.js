// One authenticated socket per active tab. Only a room code travels in an invitation.
// A reload resumes the tab. Opening a fresh tab never silently takes over a seat.
const RECENT = 'rv.jurassic.net.v1', ACTIVE = RECENT + '.active';
const codeOf = value => /^\d{6}$/.test(value || '') ? String(value) : '';
const credentialKey = code => RECENT + '.' + code;
function get(key, tab = false) {
  try { return (tab ? sessionStorage : localStorage).getItem(key) || ''; } catch { return ''; }
}
function put(key, value, tab = false) {
  try {
    const store = tab ? sessionStorage : localStorage;
    if (value) store.setItem(key, value);
    else store.removeItem(key);
    return true;
  } catch { return false; }
}
export function invitationOrigins(url, lan) {
  if (/^(localhost|127\.[\d.]+|\[::1\]|0\.0\.0\.0)$/i.test(url.hostname)) return lan;
  return [url.origin];
}
export function socketAddress(url) {
  return (url.protocol === 'https:' ? 'wss://' : 'ws://') + url.host + '/ws';
}
export function networkClient({ update, snapshot, exit, message }) {
  let socket, retry, heartbeat, lastSeen, attempts = 0, wanted = false, connected = false;
  let room = null, seat = -1, rev = -1, session, pending, joining, playing = false;
  let code = codeOf(new URL(location.href).searchParams.get('room'));
  let name = get(RECENT + '.name'), error = '', origins = [], origin = '', persisted = true;
  let recent = codeOf(get(RECENT));
  let lastRequest = '', repeatedUntil = 0;
  function saved(id) {
    const token = id && get(credentialKey(id));
    return token ? { code: id, token } : null;
  }
  function stop() {
    clearTimeout(retry);
    clearInterval(heartbeat);
    const old = socket;
    socket = null;
    old?.close();
    connected = false;
    pending = null;
  }
  function clearTab() {
    put(ACTIVE, '', true);
    if (location.search.includes('room=')) history.replaceState(null, '', location.pathname);
  }
  function reset(forget = false) {
    stop();
    if (forget && session && saved(session.code)?.token === session.token) {
      put(credentialKey(session.code), '');
      if (session.code === recent) put(RECENT, recent = '');
    }
    clearTab();
    room = null;
    seat = rev = -1;
    session = joining = null;
    wanted = playing = false;
    code = error = '';
    origin = '';
    lastRequest = '';
    attempts = 0;
  }
  function saveSession() {
    recent = session.code;
    persisted = put(credentialKey(recent), session.token) && put(RECENT, recent) && put(ACTIVE, recent, true);
    if (location.search.includes('room=')) history.replaceState(null, '', location.pathname);
  }
  function transmit(payload) {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(payload));
    return true;
  }
  function send(msg) {
    if (!connected || pending) return false;
    const type = msg.type;
    if (type === 'resume' || type === 'join') {
      const id = type === 'join' ? codeOf(msg.code) : recent;
      const remembered = saved(id);
      if (remembered) {
        joining = remembered;
        msg = { type: 'resume', ...remembered };
      } else if (type === 'resume') return false;
    }
    if (type === 'ready' || type === 'start') msg = { ...msg, settingsVersion: room.settingsVersion };
    if (!transmit(msg)) return false;
    error = '';
    pending = msg;
    if (!playing) update();
    return true;
  }
  function receive(data) {
    lastSeen = Date.now();
    if (data.type === 'pong') return;
    if (data.type === 'hello') {
      origins = invitationOrigins(location, data.lan || []);
      if (!origins.includes(origin)) origin = origins[0] || '';
      attempts = 0;
      error = '';
      if (session || joining) {
        pending = { type:'resume', ...(session || joining) };
        transmit(pending);
      } else connected = true;
      update();
    } else if (data.type === 'session') {
      session = { code: String(data.code), token: data.token };
      saveSession();
    } else if (data.type === 'state') {
      // A different player leaving can advance rev before our command arrives.
      // Only our own response releases the single in-flight operation.
      const ack = data.ack && pending?.type === 'action' ? pending.op : null;
      if (data.ack) pending = null;
      if (joining && !session) { session = joining; saveSession(); }
      joining = null;
      connected = true;
      error = '';
      room = data.room;
      seat = data.seat;
      const me = room.seats[seat];
      if (me && me.name !== name) put(RECENT + '.name', name = me.name);
      const changed = data.rev !== rev;
      rev = data.rev;
      if (data.state) {
        playing = true;
        snapshot(data.state, ack, changed);
      } else update();
    } else if (data.type === 'error') {
      const failed = pending;
      pending = null;
      if (failed?.type === 'resume' || data.fatal) {
        session ||= joining;
        const id = session?.code;
        reset(true);
        if (id) code = id;
        exit(data.message || '房间已关闭，请重新加入。');
        return;
      }
      error = data.message || '操作未生效，请检查当前回合。';
      update();
      if (playing) message(error);
    } else if (data.type === 'left' || data.type === 'replaced') {
      const replaced = data.type === 'replaced';
      reset(!replaced);
      exit(replaced ? '本席已在其他页面恢复。' : '');
    }
  }
  function connect() {
    stop();
    if (!wanted) return;
    const ws = socket = new WebSocket(socketAddress(location));
    lastSeen = Date.now();
    ws.onmessage = e => {
      if (socket === ws) receive(JSON.parse(e.data));
    };
    ws.onerror = () => ws.close();
    function lost() {
      if (socket !== ws) return;
      stop();
      if (!wanted) return;
      error = (session || joining) ? '连接中断，正在重连原席位…'
        : '未连上联机服务。请运行 npm run multiplayer，打开终端显示的地址。';
      retry = setTimeout(connect, Math.min(10000, 700 * 2 ** attempts++));
      update();
    }
    ws.onclose = event => {
      if (socket !== ws) return;
      if (event.code === 4001) receive({ type: 'replaced' });
      else lost();
    };
    heartbeat = setInterval(() => {
      if (Date.now() - lastSeen > 26000) lost();
      else transmit({ type:'ping' });
    }, 8000);
  }
  window.addEventListener('online', () => { if (wanted && !connected) connect(); });
  window.addEventListener('offline', () => socket?.close());
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', e => { if (wanted && e.persisted) connect(); });
  return {
    get room() { return room; }, get seat() { return seat; },
    get playing() { return playing; }, get connected() { return connected; },
    get rev() { return rev; }, get error() { return error; },
    get persisted() { return persisted; },
    initial() {
      const active = codeOf(get(ACTIVE, true));
      if (active && (!code || active === code)) joining = saved(active);
      return Boolean(joining || code);
    },
    open() {
      if (wanted) return;
      wanted = true;
      if (location.protocol === 'file:') {
        error = '离线文件仅支持单机。请运行 npm run multiplayer，再打开终端显示的联机地址。';
        return;
      }
      connect();
    },
    props() {
      const invite = room && origin ? origin + '/?room=' + room.code : '';
      return { room, seat, name, code, invite, origins, online: connected,
        canResume: !!saved(recent), resumeCode: recent, busy: !!pending,
        error: error || (!persisted ? '浏览器未允许保存席位凭证，刷新后可能无法恢复。' : ''),
        send, selectOrigin(value) { if (origins.includes(value)) { origin = value; update(); } } };
    },
    send,
    play(op) {
      if (!playing || !connected || pending) return false;
      // A local round trip can finish between the two clicks of a double
      // click. Repeated purchases and deposits would then have distinct revs.
      const request = JSON.stringify(op);
      if (request === lastRequest && performance.now() < repeatedUntil) return false;
      if (!send({ type:'action', rev, op })) return false;
      lastRequest = /^(bank|trade|shop|repayLoan):/.test(op.action) ? request : '';
      repeatedUntil = performance.now() + 350;
      return true;
    },
    detach() { reset(false); },
  };
}
