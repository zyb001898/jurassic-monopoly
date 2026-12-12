import markup from './hud.html';
import style from './hud.css';
import { MEAL_LEVELS } from '../game.js';
import { CAST } from '../park.js';
import { route, wrap, ringPath, heroStops, sectorNames, habitats } from './route.js';
export function startRoam(board, art, exit) {
  const root = document.createElement('div');
  root.id = 'roam';
  document.body.append(root);
  const dom = root.attachShadow({ mode: 'open' });
  dom.innerHTML = '<style>' + style + '</style>' + markup;
  const $ = (s) => dom.querySelector(s),
    all = (s) => Array.from(dom.querySelectorAll(s));
  const state = {
    phase: 'roam',
    players: [
      { id: 0, character: 'frog', pos: 1, alive: true },
      { id: 1, character: 'dog', pos: 2, alive: true },
    ],
    current: 0,
    ownership: {},
  };
  let view = 'wide',
    spot = 1,
    journey = null,
    returnTime = 0,
    toastTimer,
    photo = false;
  const active = () => state.players[state.current];
  const scene = document.getElementById('scene'),
    table = document.getElementById('table');
  function note(text) {
    const m = $('#message');
    m.textContent = text;
    m.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => m.classList.remove('on'), 1650);
  }
  function refresh() {
    const p = active(),
      c = CAST[p.character];
    $('#name').textContent = c.name;
    $('#location').textContent = route[p.pos].name;
    $('#swap img').src = art[p.character];
    $('#act').title = c.skill;
    $('#act').setAttribute('aria-label', c.skill);
    const t = route[spot];
    $('#place small').textContent = String(spot + 1).padStart(2, '0') + ' / 36';
    $('#place b').textContent = view === 'animal' ? habitats[spot] + ' · ' + t.name : t.name;
    $('#place').hidden = ['wide', 'travel', 'portrait', 'zone'].includes(view);
    const level = state.ownership[spot]?.level || 0;
    root.dataset.level = String(level);
    if (view === 'build') $('#place b').textContent = t.name + ' · ' + (level ? level + ' 级' : '空地');
    $('#regions').hidden = view !== 'wide' && view !== 'zone';
    if (view === 'animal' || view === 'tile' || view === 'build')
      $('#place').style.top = window.innerHeight < 500 ? '54px' : 'max(78px,10vh)';
    else $('#place').style.top = '';
    all('#regions button').forEach((el, i) => {
      el.setAttribute('aria-pressed', String(view !== 'wide' && i === t.group));
    });
    all('nav button').forEach((el, i) =>
      el.setAttribute('aria-pressed', String(view === ['wide', 'portrait', 'animal', 'tile', 'build'][i])),
    );
    for (const el of all('#swap,#roll,#act,#before,#after,nav button,#regions button'))
      el.disabled = !!journey;
    $('#roll span').textContent = journey ? '行进中' : '掷骰出发';
    root.dataset.spot = String(spot);
    root.dataset.view = view;
    root.dataset.moving = String(!!journey);
  }
  function watch(mode, id = active().pos) {
    if (journey) return;
    view = mode;
    spot = id;
    returnTime = 0;
    board.select(mode === 'tile' || mode === 'zone' || mode === 'build' ? id : null, false);
    board.control('view', { mode, id });
    refresh();
  }
  function zone(i) {
    watch('zone', heroStops[i]);
  }
  function go(path, die = 0) {
    if (journey || !path.length) return;
    const now = performance.now();
    returnTime = 0;
    view = 'travel';
    spot = active().pos;
    journey = { path, when: now + (die ? 1250 : 654), next: 0, dice: !!die };
    if (die) {
      const face = $('#diceFace');
      face.replaceChildren();
      for (const i of [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]][die - 1]) {
        const p = document.createElement('i');
        p.style.gridArea = Math.ceil(i / 3) + ' / ' + (((i - 1) % 3) + 1);
        face.append(p);
      }
      $('#throw span').textContent = '前进 ' + die + ' 格';
      $('#throw').hidden = false;
      face.animate(
        [
          { transform: 'scale(.42) translateY(-31px) rotate(-230deg)' },
          { transform: 'scale(1.12) translateY(8px) rotate(6deg)', offset: 0.72 },
          { transform: 'none' },
        ],
        { duration: 530, easing: 'ease-out' },
      );
    }
    board.select(null, false);
    board.track(active().pos);
    refresh();
  }
  function choose(id) {
    if (journey) return;
    if (id === active().pos) watch(habitats[id] ? 'animal' : 'portrait', id);
    else go(ringPath(active().pos, id));
  }
  function step(now) {
    if (!journey) {
      if (returnTime && now >= returnTime) watch('tile');
      return;
    }
    if (now < journey.when) return;
    if (journey.next < journey.path.length) {
      $('#throw').hidden = true;
      journey.dice = false;
      active().pos = spot = journey.path[journey.next++];
      journey.when = now + 484;
      board.sync(state, 478);
      board.track(spot);
      refresh();
    } else {
      journey = null;
      watch('tile', spot);
    }
  }
  const api = {
    zone,
    choose,
    step,
    get dice() {
      return journey?.dice;
    },
  };
  function leave() {
    clearTimeout(toastTimer);
    root.remove();
    document.removeEventListener('keydown', keys);
    table.classList.remove('hide-isle-labels');
    board.control('tour', null);
    board.control('day', 0);
    board.pause(true);
    exit();
  }
  const hold = board.control('tour', api);
  if (!hold) {
    leave();
    alert('环岛漫游需要 WebGL 2 支持。普通对局可以使用平面棋盘。');
    return;
  }
  for (let i = 0; i < 6; i++) {
    const btn = document.createElement('button');
    btn.textContent = sectorNames[i];
    btn.dataset.stop = i;
    btn.style.setProperty('--tint', route[i * 6].tint);
    btn.onclick = () => zone(i);
    $('#regions').append(btn);
  }
  $('#exit').onclick = leave;
  $('#before').onclick = () => choose(wrap(spot - 1));
  $('#after').onclick = () => choose(wrap(spot + 1));
  $('#swap').onclick = () => {
    if (journey) return;
    state.current = 1 - state.current;
    board.sync(state);
    watch('portrait');
  };
  $('#roll').onclick = () => {
    if (journey) return;
    const die = Math.floor(Math.random() * 6) + 1;
    go(
      Array.from({ length: die }, (_, j) => wrap(active().pos + j + 1)),
      die,
    );
  };
  $('#act').onclick = () => {
    if (journey) return;
    watch('portrait');
    board.control('skill');
    note(CAST[active().character].skill);
    returnTime = performance.now() + 3360;
  };
  all('nav button').forEach(
    (b, i) =>
      (b.onclick = () => {
        if (i === 0) watch('wide');
        if (i === 1) watch('portrait');
        if (i === 2) {
          let k = spot;
          if (view === 'animal') {
            const keys = Object.keys(habitats).map(Number);
            k = keys[(keys.indexOf(k) + 1) % keys.length];
          } else if (!(k in habitats)) k = heroStops[route[k].group];
          watch('animal', k);
        }
        if (i === 3) watch('tile', view === 'wide' ? active().pos : spot);
        if (i === 4) {
          const t = route[view === 'wide' ? active().pos : spot];
          const id = t.kind === 'property' ? t.id : heroStops[t.group];
          const level = (state.ownership[id]?.level || 0) + 1;
          if (level > (route[id].meal ? MEAL_LEVELS : 5)) delete state.ownership[id];
          else state.ownership[id] = { player: state.current, level, buildingType: 'residence' };
          board.sync(state);
          watch('build', id);
        }
      }),
  );
  all('[data-day]').forEach(
    (b, i) =>
      (b.onclick = () => {
        all('[data-day]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn === b)));
        board.control('day', i);
      }),
  );
  function photos(flag) {
    photo = flag;
    $('#hud').hidden = $('.shade').hidden = flag;
    $('#photos').hidden = !flag;
    table.classList.toggle('hide-isle-labels', flag);
  }
  $('#photoBtn').onclick = () => photos(true);
  $('#back').onclick = () => photos(false);
  $('#save').onclick = () => board.control('save');
  $('#guideBtn').onclick = () => $('#helpDialog').showModal();
  function keys(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('#helpDialog').open) return;
    if (e.key === 'Escape') {
      if (photo) photos(false);
      else if (view === 'wide') leave();
      else watch('wide');
    }
    if (e.key === 'ArrowRight') $('#after').click();
    if (e.key === 'ArrowLeft') $('#before').click();
    if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      $('#roll').click();
    }
    if (e.key === 'p') photos(!photo);
    if (/^[1-6]$/.test(e.key)) zone(Number(e.key) - 1);
    if (e.key === 't') all('[data-day]')[(Number(scene.dataset.light) + 1) % 3].click();
  }
  document.addEventListener('keydown', keys);
  board.pause(false);
  board.sync(state);
  watch('wide');
}
