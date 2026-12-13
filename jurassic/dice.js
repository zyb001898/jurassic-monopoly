// The engine supplies the faces. Presentation never advances the game's random seed.
export const DIE_PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
export const DIE_VIEWS = [
  [0, 0],
  [-90, 0],
  [0, -90],
  [0, 90],
  [90, 0],
  [0, 180],
];
const stagger = 70;

function dieFace(value, direction = '') {
  const pips = DIE_PIPS[value - 1]
    .map(
      (slot) =>
        '<i style="grid-area:' + (Math.floor(slot / 3) + 1) + ' / ' + ((slot % 3) + 1) + '"></i>',
    )
    .join('');
  return '<span class="die-face' + direction + '">' + pips + '</span>';
}

export function diceCubes(faces, live = true) {
  return faces
    .map((n, i) => {
      if (!live) return '<span class="die-view mini">' + dieFace(n) + '</span>';
      const [x, y] = DIE_VIEWS[n - 1];
      const label = i === 0 && faces.length > 1 ? ' data-meal="计餐"' : '';
      const sides = DIE_PIPS.map((_, side) => dieFace(side + 1, ' side-' + (side + 1))).join('');
      return (
        '<span class="die-view"' +
        label +
        ' style="--offset:' + i * stagger + 'ms"><span class="die-cube" style="--rx:' +
        x +
        'deg;--ry:' +
        y +
        'deg">' +
        sides +
        '</span>' + dieFace(n, ' settled-face') + '</span>'
      );
    })
    .join('');
}

// Legacy preferences used a boolean before the speed selector had three levels.
const level = (speed) => (speed === true ? 1 : speed === false ? 0 : speed);
export function showDice(host, faces, name, reverse, speed, opts = {}) {
  const total = faces.reduce((sum, n) => sum + n, 0);
  const lv = level(speed);
  const tumble = [820, 460, 320][lv];
  const hold = [850, 650, 500][lv];
  host.style.setProperty('--tumble', tumble + 'ms');
  host.classList?.toggle('compact', !!opts.compact);
  host.innerHTML =
    '<div class="roll-card" title="点击跳过"><span>' +
    name +
    ' 掷骰</span><div class="roll-cubes" aria-hidden="true">' +
    diceCubes(faces) +
    '</div><strong>' +
    faces.join(' + ') +
    ' 点 · ' +
    (reverse ? '倒退' : '前进') +
    ' ' +
    total +
    ' 格</strong>' +
    (faces.length > 1 ? '<small>第 1 枚计餐费</small>' : '') +
    '</div>';
  host.hidden = false;
  return tumble + stagger * (faces.length - 1) + hold;
}

export function stepDelay(human, speed) {
  const lv = level(speed);
  if (human) return lv === 0 ? 580 : lv === 1 ? 260 : 200;
  return lv === 0 ? 760 : lv === 1 ? 350 : 210;
}
