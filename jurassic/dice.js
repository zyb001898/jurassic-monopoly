// The engine supplies the faces. Presentation never advances the game's random seed.
const dots = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const angles = [
  [0, 0],
  [-90, 0],
  [0, -90],
  [0, 90],
  [90, 0],
  [0, 180],
];
// One cube per face. `live` adds the tumble; the first die is the one that prices a meal.
export function diceCubes(faces, live = true) {
  return faces
    .map((n, i) => {
      const [x, y] = angles[n - 1];
      const sides = dots
        .map(
          (indices, side) =>
            '<span class="die-face side-' +
            (side + 1) +
            '">' +
            indices
              .map(
                (at) =>
                  '<i style="grid-area:' +
                  (Math.floor(at / 3) + 1) +
                  ' / ' +
                  ((at % 3) + 1) +
                  '"></i>',
              )
              .join('') +
            '</span>',
        )
        .join('');
      return (
        '<span class="die-view' +
        (live ? '' : ' mini') +
        '"' +
        (live && i === 0 && faces.length > 1 ? ' data-meal="计餐"' : '') +
        '><span class="' +
        (live ? 'die-cube' : 'die-mini') +
        '" style="--rx:' +
        x +
        'deg;--ry:' +
        y +
        'deg;--offset:' +
        i * 70 +
        'ms">' +
        sides +
        '<span class="die-core"></span></span></span>'
      );
    })
    .join('');
}
// `speed` accepts the legacy boolean (false = slow narration, true = fast) and the 0–2 levels.
const level = (speed) => (speed === true ? 1 : speed === false ? 0 : speed);
export function showDice(host, faces, name, reverse, speed, opts = {}) {
  const total = faces.reduce((sum, n) => sum + n, 0),
    lv = level(speed);
  host.style.setProperty('--tumble', lv === 0 ? '820ms' : lv === 1 ? '460ms' : '320ms');
  host.classList?.toggle('compact', !!opts.compact);
  host.innerHTML =
    '<div class="roll-card" title="点击跳过"><span>' +
    name +
    ' 掷骰</span><div class="roll-cubes" aria-hidden="true">' +
    diceCubes(faces, true) +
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
}
export function stepDelay(human, speed) {
  const lv = level(speed);
  if (human) return lv === 0 ? 430 : lv === 1 ? 260 : 200;
  return lv === 0 ? 760 : lv === 1 ? 350 : 210;
}
