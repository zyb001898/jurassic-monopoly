// The visitor desk can preview any outfit without changing the selected
// passenger, the live board, or the player's existing save.
import { studio } from './studio.js';
import { friend, signature } from './isle/friends.js';
import { strideAt } from './isle/tokens.js';
import { smooth, pi } from './isle/kit.js';
import { SKILL_TIME, LAUGH_TIME } from './isle/motion.js';
import { ORDER, CAST, SEATS } from './park.js';
import { BADGES } from './badges.js';

export function fittingRoom(art) {
  const faces = ORDER.map(
    (id) =>
      '<button data-act="tryActor:' +
      id +
      '" class="cast-face" aria-pressed="false"><img src="' +
      art[id] +
      '" alt=""><span>' +
      CAST[id].name +
      '</span></button>',
  ).join('');
  return (
    '<section class="cast-desk"><div class="cast-roster" role="group" aria-label="九位旅伴">' +
    faces +
    '</div>' +
    '<div class="cast-main"><div class="cast-studio">' +
    '<canvas id="friendStudio" tabindex="0"></canvas><img class="cast-static" hidden alt="">' +
    '<div class="cast-angles" role="group" aria-label="模型方向"><button data-act="turnFace:front">正面</button><button data-act="turnFace:side">侧面</button><button data-act="turnFace:back">背面</button></div>' +
    '</div><div class="cast-info"><article aria-live="polite"></article>' +
    '<div class="cast-motion" role="group" aria-label="动作预览">' +
    '<button data-act="pose:skill">招牌动作</button><button data-act="pose:walk">走路</button><button data-act="pose:laugh">捧腹大笑</button></div>' +
    '<div class="cast-controls"><button class="primary" data-act="pickActor"></button><button class="minor" data-act="cancelActor">返回</button></div></div></div></section>'
  );
}

const walksByHopping = (id) => ['naicha', 'naidan'].includes(id);
const presets = { front: 0, side: -pi / 2, back: -pi };
const walk = { origin: 0, distance: 4.592, start: 0, length: 2.64, cycles: 4 };

export function mountFittingRoom(root, { seat, current, audio, art }) {
  const canvas = root.querySelector('canvas');
  const photo = root.querySelector('.cast-static');
  const preview = root.querySelector('.cast-motion');
  const angles = root.querySelector('.cast-angles');
  const actorCache = new Map();
  const stage = studio(canvas, { portrait: true, animate });
  const button = (key) => root.querySelector('[data-act="' + key + '"]');
  let id,
    actor,
    action = '',
    start = -1e5,
    stopAudio,
    resting = false;
  function cancel() {
    if (action) button('pose:' + action)?.removeAttribute('aria-pressed');
    action = '';
    stopAudio?.();
    stopAudio = null;
  }
  function fallback() {
    photo.hidden = false;
    canvas.hidden = preview.hidden = angles.hidden = true;
    cancel();
  }
  if (!stage) fallback();
  else canvas.addEventListener('webglcontextlost', fallback);
  function show(next) {
    if (!ORDER.includes(next)) return;
    cancel();
    id = next;
    const role = CAST[id],
      badge = BADGES[id];
    for (const c of ORDER) button('tryActor:' + c).setAttribute('aria-pressed', c === id);
    photo.alt = role.name;
    photo.src = art[id];
    root.querySelector('article').innerHTML =
      '<small>旅伴 ' +
      String(ORDER.indexOf(id) + 1).padStart(2, '0') +
      ' / 09</small>' +
      '<h3>' +
      role.name +
      '</h3><b>' +
      role.skill +
      '</b><p>' +
      role.rules +
      '</p>' +
      '<div><b>★ 园长徽章 · ' +
      badge.name +
      '</b><p>' +
      badge.rule +
      '</p>' +
      '<small>持有地产并解锁任一称号后，出发时升级。</small></div>';
    button('pickActor').textContent =
      id === current
        ? '保留第 ' + (seat + 1) + ' 席 · ' + role.name
        : '设为第 ' + (seat + 1) + ' 席 · ' + role.name;
    button('pose:laugh').hidden = !id.startsWith('nai');
    button('pose:walk').textContent = walksByHopping(id) ? '跳跃' : '走路';
    button('pose:skill').textContent = {
      frog: '捧腹大笑',
      whale: '敲盆收米',
      penguin: '过圈抛骰',
      dog: '举盾',
      naigou: '飞扑',
      naicha: '暖心补给',
      naidan: '摇摆',
      naichong: '扇翅',
      naishu: '欢呼',
    }[id];
    if (!stage || canvas.hidden) return;
    if (actor) actor.g.visible = false;
    if (!actorCache.has(id)) actorCache.set(id, friend(id, SEATS[seat], stage.holder));
    actor = actorCache.get(id);
    actor.g.visible = true;
    canvas.setAttribute('aria-label', role.name + '的三维模型，可拖动或用方向键转身、滚轮缩放');
    canvas.dataset.character = id;
    stage.move({ yaw: 0, pitch: 0.068, zoom: 1 });
    resting = false;
  }
  function turn(side) {
    if (Object.hasOwn(presets, side)) stage?.move({ yaw: presets[side], pitch: 0.068, zoom: 1 });
  }
  function pose(name) {
    if (!stage || canvas.hidden || !['skill', 'walk', 'laugh'].includes(name)) return;
    const same = action === name;
    cancel();
    if (same) {
      stage.move();
      return;
    }
    action = name;
    start = performance.now();
    button('pose:' + name).setAttribute('aria-pressed', 'true');
    const cue = name === 'skill' ? signature[id] : name;
    stopAudio = audio.play(
      cue === 'walk' ? 'step' : ['laugh', 'guard', 'bowl', 'chirp'].includes(cue) ? cue : 'bond',
    );
    stage.move({ zoom: 1 });
  }
  function animate({ now, camera, lens, reduced }) {
    if (!actor || canvas.hidden) return false;
    const elapsed = (now - start) * 0.001;
    const t = reduced && !action ? 1.175 : now * 0.001;
    const kind = action === 'skill' ? signature[id] : action;
    const walking = kind === 'walk';
    const duration = walking ? walk.length : kind === 'laugh' ? LAUGH_TIME : SKILL_TIME;
    const movement = walking ? strideAt(walk, 1, elapsed, 1, walksByHopping(id)) : {};
    actor.draw({ time: t, kind, elapsed: action && !walking ? elapsed : -1, ...movement });
    const lift = action ? smooth(elapsed / 0.31) * smooth((duration - elapsed) / 0.32) : 0;
    const size = Math.max(actor.height, 1.42);
    const extra =
      walking && walksByHopping(id)
        ? 0.845
        : kind === 'chirp'
          ? 0.545
          : ['naigou', 'naidan'].includes(id) && kind && kind !== 'laugh' && !walking
            ? 0.25
            : 0;
    const cy = size * 0.5 + lift * extra * 0.5;
    const outer = Math.max(1.1, id === 'dog' ? 1.4 : 1.19);
    const half = Math.max((size + lift * extra) * 0.5 + 0.19, outer / camera.aspect) / lens.zoom;
    Object.assign(camera, {
      left: -half * camera.aspect,
      right: half * camera.aspect,
      top: half,
      bottom: -half,
    });
    camera.position.set(0, cy + Math.sin(lens.pitch) * 11, Math.cos(lens.pitch) * 11);
    camera.lookAt(0, cy, 0);
    camera.updateProjectionMatrix();
    if (action && elapsed >= duration) cancel();
    const paint = !reduced || !!action || !resting;
    resting = !action;
    return paint;
  }
  show(current);
  return {
    show,
    turn,
    pose,
    get character() {
      return id;
    },
    dispose() {
      cancel();
      canvas.removeEventListener('webglcontextlost', fallback);
      stage?.dispose();
      actorCache.clear();
    },
  };
}
