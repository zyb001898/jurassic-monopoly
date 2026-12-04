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
export function showDice(host, faces, name, reverse, fast) {
  const total = faces.reduce((sum, n) => sum + n, 0);
  const cubes = faces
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
        '<span class="die-view"><span class="die-cube" style="--rx:' +
        x +
        'deg;--ry:' +
        y +
        'deg;--offset:' +
        i * 40 +
        'ms">' +
        sides +
        '</span></span>'
      );
    })
    .join('');
  host.style.setProperty('--tumble', fast ? '420ms' : '760ms');
  host.innerHTML =
    '<div class="roll-card"><span>' +
    name +
    ' 掷骰</span><div class="roll-cubes" aria-hidden="true">' +
    cubes +
    '</div><strong>' +
    faces.join(' + ') +
    ' 点 · ' +
    (reverse ? '倒退' : '前进') +
    ' ' +
    total +
    ' 格</strong></div>';
  host.hidden = false;
}
export function stepDelay(human, fast) {
  return human ? (fast ? 260 : 430) : fast ? 350 : 760;
}
