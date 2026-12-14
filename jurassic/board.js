import { createIsland } from './isle/world.js';
import { TILES, PLACES, SEATS } from './park.js';
import { renderAtlas } from './atlas.js';

// Keeps the same surface when WebGL drops out: a notice first, the flat board as a last resort.
export function createBoard(host, onSelect, info = {}) {
  const notice = document.createElement('div');
  notice.className = 'scene-notice';
  notice.hidden = true;
  notice.textContent = '立体画面暂时丢失，正在尝试恢复…';
  host.append(notice);
  let lostTimer = 0,
    lastState,
    selectedTile;
  let impl =
    createIsland(host, onSelect, {
      info,
      lost() {
        notice.hidden = false;
        clearTimeout(lostTimer);
        lostTimer = setTimeout(() => {
          if (!impl.lost?.()) return;
          impl.dispose();
          impl = flatBoard(host, onSelect, info);
          if (lastState) impl.sync(lastState);
          impl.select(selectedTile);
          notice.textContent = '已切换到平面棋盘。';
          setTimeout(() => (notice.hidden = true), 2600);
        }, 3500);
      },
      restored() {
        clearTimeout(lostTimer);
        notice.hidden = true;
      },
    }) || flatBoard(host, onSelect, info);
  return {
    control: (...args) => impl.control?.(...args),
    sync(state, stepMs, leadMs = 0) {
      lastState = state;
      impl.sync(state, stepMs, leadMs);
    },
    select(id, center = true) {
      selectedTile = id;
      impl.select(id, center);
    },
    track: (id) => impl.track?.(id),
    release: (ms) => impl.release?.(ms),
    project: (tile, player) => impl.project?.(tile, player) || null,
    zoom: (k) => impl.zoom(k),
    home: () => impl.home(),
    labels: () => impl.labels(),
    pause: (v) => impl.pause(v),
    intro: () => impl.intro?.(),
    lost: () => !!impl.lost && impl.lost(),
  };
}

// Keep the exact same branching graph and selection when WebGL 2 is unavailable.
function flatBoard(host, onSelect, info) {
  const pane = document.createElement('section');
  pane.className = 'flatboard';
  pane.setAttribute('aria-label', '平面路线图');
  pane.innerHTML = '<div class="chart-window"></div><div class="shore-index" aria-label="环岛站点"></div>';
  const map = pane.firstChild,
    index = pane.lastChild;
  host.append(pane);
  let state,
    selected,
    scale = 1,
    names = true;
  host.dataset.detail = 'overview';
  host.dataset.ready = 'yes';
  host.dataset.camera = 'atlas';
  const keys = TILES.map((t) => {
    const b = document.createElement('button');
    b.style.background = t.color;
    const mark = t.tag === 'chance' ? '?' : t.tag === 'fate' ? '!' : '';
    if (mark) b.className = 'event-square ' + t.tag;
    b.innerHTML = (mark ? '<strong>' + mark + '</strong>' : '') + (t.id + 1) + ' ' + t.name + '<em></em>';
    b.onclick = () => onSelect(t.id);
    index.append(b);
    return b;
  });
  const choose = (e) => {
    const node = e.target.closest('[data-place]');
    if (!node) return;
    e.preventDefault();
    onSelect(+node.dataset.place);
  };
  map.onclick = choose;
  function manualScroll() {
    if (scale > 1) info.manualCamera?.();
  }
  map.addEventListener('wheel', manualScroll, { passive: true });
  map.addEventListener('touchmove', manualScroll, { passive: true });
  map.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') choose(e);
  };
  function render() {
    const occupants = {},
      owners = {};
    const current = state?.players[state?.current]?.pos ?? -1;
    const options = state?.phase === 'branch' ? PLACES[current].next : [];
    const active = map.contains(document.activeElement) ? document.activeElement?.dataset.place : null;
    for (const p of state?.players || []) if (p.alive) (occupants[p.pos] ??= []).push(SEATS[p.id]);
    for (const [id, own] of Object.entries(state?.ownership || {})) if (own) owners[id] = SEATS[own.player];
    map.innerHTML = renderAtlas({
      current,
      options,
      focus: selected,
      interactive: true,
      labels: names,
      occupants,
      owners,
    });
    const svg = map.firstChild;
    svg.style.width = svg.style.height = scale * 100 + '%';
    if (active != null) svg.querySelector('[data-place="' + active + '"]')?.focus({ preventScroll: true });
    keys.forEach((b, i) => {
      b.style.outline = i === selected ? '2px solid #53482e' : '';
      b.setAttribute('aria-pressed', String(i === selected));
      const tag = b.querySelector('em');
      tag.textContent = (state?.players || [])
        .filter((p) => p.alive && p.pos === i)
        .map((p) => '●' + (p.id + 1))
        .join(' ');
      tag.hidden = !tag.textContent;
    });
  }
  // A board refresh should preserve a user's scroll position. Only explicit
  // selections and camera tracking may recenter the zoomed map.
  function centerOn(id) {
    if (!Number.isInteger(id)) return;
    host.dataset.focus = String(id);
    if (scale <= 1) return;
    const node = map.querySelector('[data-place="' + id + '"]');
    if (!node) return;
    const r = node.getBoundingClientRect(), p = map.getBoundingClientRect();
    map.scrollBy(r.x + r.width / 2 - p.x - p.width / 2, r.y + r.height / 2 - p.y - p.height / 2);
  }
  render();
  return {
    sync(s) {
      state = s;
      render();
    },
    select(id, center) {
      selected = id;
      render();
      if (center) centerOn(id);
    },
    track: centerOn,
    control(op, value) {
      if (op === 'player') centerOn(state.players[value].pos);
      if (op === 'view') centerOn(value.id);
    },
    zoom(k) {
      scale = Math.max(1, Math.min(scale * k, 3.2));
      host.dataset.detail = scale > 1 ? 'near' : 'overview';
      render();
      centerOn(selected);
    },
    home() {
      scale = 1;
      host.dataset.detail = 'overview';
      render();
    },
    labels() {
      names = !names;
      render();
      return names;
    },
    pause() {},
  };
}
