import markup from './hud.html';
import style from './hud.css';
import { MEAL_LEVELS } from '../game.js';
import { CAST, ORDER } from '../park.js';
import { DEFAULT_BACK, itinerary } from '../visitors.js';
import { COAST_SIZE, TRAILS } from '../expeditions.js';
import { SPECIES, HABITATS } from '../species.js';
import { renderAtlas } from '../atlas.js';
import { signature } from './friends.js';
import { LAUGH_TIME, SKILL_TIME } from './motion.js';
import { qualityChoices, selectedQuality } from './quality.js';
import { views } from './spectacles.js';
import { places as route, walkPath, heroStops, sectorNames, habitats } from './route.js';
export function startRoam(board, art, exit, audio) {
  const root = document.createElement('div');
  root.id = 'roam';
  document.body.append(root);
  const dom = root.attachShadow({ mode: 'open' });
  dom.innerHTML = '<style>' + style + '</style>' + markup;
  const $ = (s) => dom.querySelector(s),
    all = (s) => Array.from(dom.querySelectorAll(s));
  const state = {
    phase: 'roam',
    scenery: '',
    players: [{ id: 0, character: 'frog', pos: 1, alive: true, title: -1 }],
    current: 0,
    ownership: {},
  };
  let view = 'wide',
    spot = 1,
    journey = null,
    fork = null,
    returnTime = 0,
    stopAudio,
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
    $('#place small').textContent = t.stop
      ? t.zone
      : String(spot + 1).padStart(2, '0') + ' / ' + COAST_SIZE;
    $('#speciesFact').hidden = view !== 'animal';
    const a = HABITATS.get(spot);
    if (view === 'animal' && a) {
      $('#speciesFact small').textContent = a.era + ' · ' + a.group;
      $('#speciesFact b').textContent = a.name;
      $('#speciesFact p').textContent = a.text;
    }
    $('#place b').textContent = view === 'animal' ? habitats[spot] + ' · ' + t.name : t.name;
    $('#place').hidden = ['wide', 'travel', 'portrait', 'zone', 'junction', 'festival'].includes(view);
    const level = state.ownership[spot]?.level || 0;
    root.dataset.level = String(level);
    if (view === 'build') $('#place b').textContent = t.name + ' · ' + (level ? level + ' 级' : '空地');
    $('#regions').hidden = view !== 'wide' && view !== 'zone';

    all('#regions button').forEach((el, i) => {
      el.setAttribute('aria-pressed', String(view !== 'wide' && i === t.group));
    });
    all('nav button').forEach((el, i) =>
      el.setAttribute('aria-pressed', String(view === ['wide', 'portrait', 'animal', 'tile', 'build'][i])),
    );
    const busy = !!journey || fork != null;
    for (const el of all(
      '#swap,#roll,#act,#laughBtn,#before,#after,nav button,#regions button,[data-directory]',
    ))
      el.disabled = busy;
    $('#laughBtn').hidden = !p.character.startsWith('nai');
    $('#fork').hidden = fork == null;
    $('#outbound').hidden = !journey;
    if (journey) {
      const d = TRAILS[journey.outing];
      $('#outbound img').hidden = !d;
      if (d) $('#outbound img').src = art.animals[d.companion];
      $('#outbound span').textContent =
        (d ? d.name + ' · ' : '') + route[p.pos].name + '　' + journey.next + ' / ' + journey.path.length;
    }
    root.dataset.actor = p.character;
    root.dataset.companion = TRAILS[p.title]?.companion || '';
    $('#roll span').textContent = journey ? '行进中' : '掷骰出发';
    root.dataset.spot = String(spot);
    root.dataset.view = view;
    root.dataset.moving = String(!!journey);
  }
  function finishSkill() {
    if (!returnTime) return;
    stopAudio?.();
    stopAudio = null;
    returnTime = 0;
    board.control('skipSkill');
  }
  function watch(mode, id = active().pos) {
    if (journey || fork != null) return;
    finishSkill();
    view = mode;
    spot = id;
    board.select(mode === 'tile' || mode === 'zone' || mode === 'build' ? id : null, false);
    board.control('view', { mode, id });
    refresh();
  }
  function zone(i) {
    watch('zone', heroStops[i]);
  }
  function go(path, die = 0, outing = -1) {
    if (journey || fork != null || !path.length) return;
    const now = performance.now();
    finishSkill();
    view = 'travel';
    spot = active().pos;
    journey = { path, outing, when: now + (die ? 1250 : 654), next: 0, dice: !!die };
    if (die) {
      audio?.play('roll');
      const face = $('#diceFace');
      face.replaceChildren();
      for (const i of [[5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]][
        die - 1
      ]) {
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
    if (journey || fork != null || !route[id]) return;
    if (id === active().pos) watch(habitats[id] ? 'animal' : 'portrait', id);
    else go(walkPath(active().pos, id));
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
      const t = route[spot];
      const met = t.stop === 'bond' && journey.outing === t.trail;
      journey.when = now + (met ? 1460 : 614);
      if (met) {
        active().title = t.trail;
        note(TRAILS[t.trail].title + ' · 幼龙加入旅程');
      }
      audio?.play(met ? 'bond' : 'step');
      board.sync(state, 608);
      board.track(spot);
      refresh();
    } else {
      const i = journey.outing;
      journey = null;
      if (i !== -1 && route[spot].stop === 'fork') openFork(i);
      else watch(i === -1 ? 'tile' : 'portrait', spot);
    }
  }
  const api = {
    zone,
    choose,
    step,
    takePath,
    get dice() {
      return journey?.dice;
    },
  };
  function leave() {
    finishSkill();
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
  const sections = {
    crew: ['选旅伴', '谁和你一起出发？'],
    trail: ['探险线', '跟着脚印走进岛心'],
    field: ['栖息地', '十四种史前动物'],
    shows: ['看奇景', '选一场园区奇景'],
    atlas: ['路线图', '想去下一站吗？'],
  };
  const crew = ['frog', 'dog', ...ORDER.filter((id) => !['frog', 'dog'].includes(id))];
  const directory = $('#directory');
  const qualityLabels = Object.keys(qualityChoices);
  function showQuality() {
    const selected = selectedQuality();
    const name = qualityChoices[selected];
    $('#quality b').textContent = name;
    $('#quality').setAttribute('aria-label', '切换画质，当前为' + name);
  }
  $('#quality').onclick = () => {
    const val = qualityLabels[(qualityLabels.indexOf(selectedQuality()) + 1) % qualityLabels.length];
    board.control('quality', val);
    showQuality();
    note('画质 · ' + qualityChoices[val]);
  };
  showQuality();

  function openDirectory(tab) {
    if (journey || fork != null) return;
    finishSkill();
    const body = $('#pagesBody'),
      id = active().character;
    $('#indexTitle').textContent = sections[tab][1];
    $('#pages').innerHTML = Object.entries(sections)
      .map(
        ([key, [label]]) =>
          '<button data-index="' + key + '" aria-pressed="' + (tab === key) + '">' + label + '</button>',
      )
      .join('');
    body.className = tab;
    if (tab === 'crew') {
      body.innerHTML = ORDER.map(
        (k) =>
          '<button data-actor="' +
          k +
          '" aria-pressed="' +
          (k === id) +
          '">' +
          '<img alt="" src="' +
          art[k] +
          '"><span><b>' +
          CAST[k].name +
          '</b><small>' +
          CAST[k].skill +
          '</small></span></button>',
      ).join('');
    } else if (tab === 'field') {
      body.innerHTML = SPECIES.map(
        (a) =>
          '<button data-specimen="' +
          a.tile +
          '"><img alt="" src="' +
          art.animals[a.id] +
          '"><b>' +
          a.name +
          '</b><small>' +
          a.group +
          ' · ' +
          a.era +
          '</small></button>',
      ).join('');
    } else if (tab === 'shows') {
      body.innerHTML =
        views
          .map(
            ({ id, name, tip }) =>
              `<button data-show="${id}" aria-pressed="${state.scenery === id}">
          <img alt="" src="${art.cards['park-' + id]}">
          <span><b>${name}</b><small>${tip}</small></span>
        </button>`,
          )
          .join('') +
        `<button data-show="clear" aria-pressed="${!state.scenery}">
          <svg><use href="#sun"/></svg>
          <span><b>恢复晴天</b><small>结束奇景，回到日间全岛视角。</small></span>
        </button>
        <p>可自由转动镜头、切换时段，按 P 拍照。漫游中只看风景，不会触发对局奖惩。</p>`;
    } else if (tab === 'trail') {
      body.innerHTML =
        TRAILS.map(
          (d, i) =>
            '<button data-trail="' +
            i +
            '" style="--dye:' +
            d.color +
            '"><span><b>' +
            d.name +
            '</b><small>' +
            route[d.gate].name +
            ' → ' +
            route[d.exit].name +
            '</small></span>' +
            '<img src="' +
            art.animals[d.companion] +
            '" alt=""><span>' +
            d.title +
            '<strong>进入 ›</strong></span></button>',
        ).join('') + '<p>从入口开始走，在岔口亲自选择营地线或寻宝线。相遇后，幼龙会陪你回到海岸。</p>';
    } else {
      body.innerHTML =
        '<p>点任意站点走过去，红圈是你的位置。海岸 36 站，内岛 28 站。</p>' +
        renderAtlas({ interactive: true, current: active().pos, focus: spot });
    }
    directory.dataset.tab = tab;
    if (!directory.open) directory.showModal();
    directory.scrollTop = 0;
    $('#pages [aria-pressed="true"]').focus({ preventScroll: true });
  }
  function changeCharacter(id) {
    if (journey || fork != null || !ORDER.includes(id)) return;
    active().character = id;
    board.sync(state);
    watch('portrait');
  }
  function startTrail(i) {
    const trail = TRAILS[i],
      p = active();
    p.pos = trail.gate;
    p.title = -1;
    // A guided outing starts at the selected gateway. Fresh state cancels a
    // previous arc without animating a straight line across the volcano.
    board.sync({ ...state });
    board.sync(state);
    audio?.play('trail');
    go(itinerary(route[p.pos].next[1], 2), 0, i);
  }
  function openFork(i) {
    const d = TRAILS[i];
    fork = i;
    view = 'junction';
    board.control('view', { mode: view, id: active().pos });
    $('#fork small').textContent = d.name + ' · 路线选择';
    $('#fork strong').textContent = route[active().pos].name;
    $('#fork p').textContent = d.fork;
    const [a, b] = route[active().pos].next;
    $('#fork [data-route="0"]').innerHTML = '营地线 · 4 步<span>' + route[a].name + '</span>';
    $('#fork [data-route="1"]').innerHTML = '寻宝线 · 5 步<span>' + route[b].name + '</span>';
    refresh();
  }
  for (const el of all('[data-directory]')) el.onclick = () => openDirectory(el.dataset.directory);
  directory.addEventListener('click', (e) => {
    const el = e.target.closest(
      '[data-index],[data-actor],[data-place],[data-specimen],[data-trail],[data-show]',
    );
    if (!el) return;
    const d = el.dataset;
    if (d.index) {
      openDirectory(d.index);
      return;
    }
    directory.close();
    if (d.actor) changeCharacter(d.actor);
    if (d.place != null) choose(Number(d.place));
    if (d.specimen != null) watch('animal', Number(d.specimen));
    if (d.trail != null) startTrail(Number(d.trail));
    if (d.show) {
      const show = views.find((item) => item.id === d.show);
      state.scenery = show?.id || '';
      all('[data-day]')[show?.day ?? 0].click();
      watch(show ? 'festival' : 'wide');
      note(show ? show.name + ' · 按 P 拍照' : '晴天 · 日间');
    }
  });
  directory.onkeydown = (e) => {
    if (e.target.hasAttribute('data-place') && ['Enter', ' '].includes(e.key)) {
      e.preventDefault();
      const id = +e.target.dataset.place;
      directory.close();
      choose(id);
    }
  };
  function takePath(option) {
    if (fork == null) return;
    const i = fork;
    fork = null;
    go(itinerary(route[active().pos].next[option], option ? 5 : 4), 0, i);
  }
  for (const el of all('[data-route]')) el.onclick = () => takePath(+el.dataset.route);
  function stop() {
    fork = null;
    journey = null;
    $('#throw').hidden = true;
    watch('tile', active().pos);
  }
  $('#stopTrail').onclick = $('#stopJourney').onclick = stop;
  function skill(kind = signature[active().character]) {
    if (journey || fork != null) return;
    watch('portrait');
    board.control('skill', kind);
    stopAudio = audio?.play(kind, 0.38);
    note(kind === 'laugh' ? '捧腹大笑' : CAST[active().character].skill);
    returnTime = performance.now() + 1000 * ((kind === 'laugh' ? LAUGH_TIME : SKILL_TIME) + 1.21);
  }

  $('#exit').onclick = leave;
  $('#before').onclick = () => choose(DEFAULT_BACK.get(spot));
  $('#after').onclick = () => choose(route[spot].next[0]);
  $('#swap').onclick = () => changeCharacter(crew[(crew.indexOf(active().character) + 1) % crew.length]);
  $('#roll').onclick = () => {
    if (journey || fork != null) return;
    const die = Math.floor(Math.random() * 6) + 1;
    go(itinerary(route[active().pos].next[0], die), die);
  };
  $('#act').onclick = () => skill();
  $('#laughBtn').onclick = () => skill('laugh');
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
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('#helpDialog').open || directory.open) return;
    if (e.key === 'Escape') {
      if (photo) photos(false);
      else if (journey || fork != null) stop();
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
    if (e.key === 'm' && !journey && fork == null && !photo) openDirectory('atlas');
    if (/^[1-6]$/.test(e.key)) zone(Number(e.key) - 1);
    if (e.key === 't') all('[data-day]')[(Number(scene.dataset.light) + 1) % 3].click();
  }
  document.addEventListener('keydown', keys);
  board.pause(false);
  board.sync(state);
  watch('wide');
}
