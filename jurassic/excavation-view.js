import { MAX_AFFINITY } from './expeditions.js';
import { SKULL_CASH, SKULL_POINTS } from './excavation.js';
import { money } from './park.js';

const svg = (art, width = 120, height = 96) =>
  `<svg aria-hidden="true" viewBox="0 0 ${width} ${height}" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
const faces = (ink, blush) => `
  <g fill="${ink}">
    <ellipse cx="48" cy="58" rx="3.2" ry="4.6"/><ellipse cx="72" cy="58" rx="3.2" ry="4.6"/>
    <path d="M56 63q4 6 8 0" stroke="${ink}" stroke-width="2.5" fill="none"/>
  </g>
  <path d="M46 56h1m23 0h1" stroke="#fff" stroke-width="2"/>
  <path d="M38 65h4m36 0h4" stroke="${blush}" stroke-width="4"/>`;

// All three specimens share a baseline so the chosen one can split along the same seam.
const rocks = [
  ['砂岩', `
    <path fill="#bc6337" stroke="#83432d" stroke-width="2.5" d="M8 68Q6 59 19 44L32 23Q37 17 49 16L77 12Q87 12 90 21L104 46Q119 68 105 77L84 84Q47 89 21 81Z"/>
    <path fill="#e89550" d="M10 67L19 47L35 22L74 15L93 40L99 67L73 80L24 78Z"/>
    <path fill="#ffd18b" d="M23 40L35 22L78 14L87 21L69 32L46 33Z"/>
    <path fill="none" stroke="#ffdd9e" stroke-width="4" d="M17 51Q42 39 59 41T98 34M13 69Q28 78 55 75T106 65"/>
    <path stroke="#a75233" stroke-width="2.5" d="M31 31l12-4M78 38l8-3M27 57l4-1"/>
    ${faces('#593324', '#c25a3c')}`],
  ['火山岩', `
    <path fill="#514659" stroke="#362f42" stroke-width="2.5" d="M10 68L14 40L32 30L42 13L67 8L87 23L92 38L105 45L112 70L96 83L54 87L24 82Z"/>
    <path fill="#746375" d="M15 44L34 32L44 15L66 10L81 25L74 43L92 47L90 74L58 81L25 77Z"/>
    <path fill="#998695" d="M43 16L66 10L78 24L59 24L50 34L35 31ZM16 42L31 35L40 43L24 51Z"/>
    <path fill="#ff9e4c" d="M14 48L26 56L28 69L43 79L23 71L22 59ZM92 40L87 48L96 54L91 68L102 52Z"/>
    <g fill="#433847" stroke="#a59097" stroke-width="2">
      <ellipse cx="49" cy="26" rx="6" ry="4"/><ellipse cx="70" cy="35" rx="7" ry="5"/>
      <ellipse cx="32" cy="47" rx="4" ry="3"/><circle cx="86" cy="71" r="3"/>
    </g>${faces('#231f30', '#fda095')}`],
  ['石灰岩', `
    <path fill="#98ada0" stroke="#506d62" stroke-width="2.5" d="M9 64Q13 42 26 36L32 23Q35 15 54 12L77 17Q91 19 95 39Q109 44 111 69L97 80L56 86L23 81Z"/>
    <path fill="#d7dcc3" d="M11 63L26 39L37 21L56 14L81 21L84 43L96 53L91 72L56 81L25 78Z"/>
    <path fill="#fff7d9" d="M18 50L34 23L53 14L77 19L82 28L55 27L45 35L31 37Z"/>
    <path d="M81 32q10 14-7 16q-13 0-9-12t13 0q4 7-6 6" fill="none" stroke="#82a195" stroke-width="3.3"/>
    <path d="M25 55l7-6m-5 18l2 1M51 37l-4 3m44 18l7 5" stroke="#90ad9f" stroke-width="4"/>
    ${faces('#324e47', '#dd9076')}`],
];

const prizes = {
  stone: ['普通矿石', `
    <path fill="#6d9592" stroke="#3a635f" stroke-width="3" d="M24 66L28 41L51 17L80 23L99 58L81 74L45 79Z"/>
    <path fill="#b2cfba" d="M29 41L52 19L80 24L69 44L48 52Z"/>
    <path fill="#4b7470" d="M47 76L48 52L69 44L82 73Z"/>
    <path fill="#d3e2cc" d="M52 19L60 35L29 41Z"/>`],
  plant: ['远古植物化石', `
    <path fill="#d6a563" stroke="#936137" stroke-width="3" d="M19 48L32 21L77 10L98 29L94 63L64 80L31 75Z"/>
    <path d="M39 70Q50 42 79 20M46 56L42 37M46 56L69 55M54 44L53 28M54 44L80 39M66 32L65 24M66 32L81 29" fill="none" stroke="#634627" stroke-width="4"/>`],
  tooth: ['恐龙牙齿', `
    <path d="M43 25L84 34Q74 71 35 82Q55 55 43 25Z" fill="#fff2cf" stroke="#866341" stroke-width="3"/>
    <path fill="#dac490" d="M71 38L81 40Q75 61 46 75Q65 56 71 38"/>
    <path d="M40 26L47 11L66 14L86 24L85 40L60 32Z" fill="#ae7146" stroke="#744b2b" stroke-width="3"/>`],
  amber: ['远古琥珀', `
    <path fill="#df7620" stroke="#934823" stroke-width="3" d="M27 55L39 20L65 10L87 25L94 56L72 79L43 76Z"/>
    <path fill="#ffc041" d="M31 53L45 22L65 13L82 26L82 57L64 70L40 66Z"/>
    <path d="M39 48L48 25L63 19" stroke="#ffe792" stroke-width="6" fill="none"/>
    <path fill="#7c451d" d="M60 42Q46 25 49 43L58 46Q39 52 56 55L62 48Q75 67 73 52L64 45Q84 49 73 38Z"/>
    <path d="M68 33L54 60" stroke="#6a401d" stroke-width="3"/>`],
  egg: ['完整恐龙蛋', `
    <path fill="#abe0bc" stroke="#33594b" stroke-width="3" d="M55 79C9 76 46 0 68 10S101 87 55 79Z"/>
    <path fill="#68a991" d="M76 25C101 73 76 85 43 74Q85 72 76 25"/>
    <path stroke="#fdf9d4" stroke-width="5" d="M45 35Q49 25 56 21" fill="none"/>
    <g fill="#3e846c"><circle cx="64" cy="31" r="6"/><circle cx="70" cy="46" r="3"/><circle cx="48" cy="56" r="7"/><circle cx="64" cy="66" r="4"/></g>`],
  skull: ['霸王龙头骨', `
    <g stroke="#775330" stroke-width="3" fill="#f7e2ab">
      <path d="M24 60L37 52Q81 72 100 57Q105 70 91 74L52 77Q34 79 24 60Z"/>
      <path d="M18 29L28 17L42 19Q54 6 68 17L82 29L99 36L105 54L99 55L96 64L89 55L85 66L78 56L73 67L67 56L61 60L48 52L39 61L28 54Z"/>
    </g>
    <g fill="#6a492f"><path d="M27 32Q32 19 39 31L36 45Z"/><ellipse cx="53" cy="34" rx="10" ry="11"/>
      <path d="M67 45L69 31L83 45Z"/><circle cx="94" cy="44" r="3"/></g>
    <path d="M43 23L52 18L62 21" fill="none" stroke="#fffae4" stroke-width="4"/>`],
};

function discovery(rock, prize) {
  const halves = ['left', 'right'].map((side, i) => `
    <clipPath id="dig-${side}"><path d="M62 0L53 36L67 43L54 69L63 96H${i * 120}V0Z"/></clipPath>
    <g class="dig-${side}" clip-path="url(#dig-${side})">${rocks[rock][1]}</g>`).join('');
  return svg(`
    <ellipse cx="110" cy="91" rx="93" ry="5" fill="#8a582a" opacity=".18"/>
    <g transform="translate(50 0)">${halves}
      <g class="dig-treasure">
        <path fill="#e2a333" d="M11 16L14 25L22 28L14 31L11 40L8 31L0 28L8 25ZM103 5L106 14L114 17L106 20L103 29L100 20L92 17L100 14Z"/>
        ${prizes[prize][1]}
      </g>
    </g>`, 220, 100);
}

const sprig = svg('<path d="M4 10H38M14 10Q9 11 3 3Q11 2 14 10M24 10Q16 11 14 17Q22 17 24 10M31 10Q23 11 20 3Q28 3 31 10" stroke="currentColor" fill="currentColor"/>', 40, 20);

export function excavationView(g, detail = '', canChoose = g.player.human) {
  if (g.s.phase !== 'excavation' || !g.s.excavation) return '';
  const { rock, prize } = g.s.excavation;
  const human = g.player.human;
  const button = (key, label, cls, disabled = false) =>
    `<button type="button" class="${cls}" data-act="dig:${key}"${disabled || !canChoose ? ' disabled' : ''}>${label}</button>`;
  let body;
  if (rock === null) {
    const choices = rocks.map(([name, shape], i) =>
      button(i, svg('<ellipse cx="60" cy="84" rx="52" ry="7" fill="#966430" opacity=".22"/>' + shape) + name, 'dig-rock'),
    );
    body = `<div class="dig-choice"><h3>${canChoose ? '挑一块岩石，敲开看看！' : human ? '旅伴正在挑选岩石…' : '电脑正在挑选岩石…'}</h3>
      <div class="dig-rocks">${choices.join('')}</div></div>`;
  } else {
    const affinity = g.player.affinity[2];
    const gain = Math.min(SKULL_POINTS, MAX_AFFINITY - affinity);
    const skull = prize === 'skull';
    const bond = skull ? `<p class="dig-bond">霸王龙亲和度 ${affinity} / ${MAX_AFFINITY}</p>` : '';
    const note = String(detail).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    const actions = skull
      ? button('sell', '出售 · ' + money(SKULL_CASH), 'secondary') +
        button('donate', gain ? '捐赠 · 亲和度 +' + gain : '捐赠 · 亲和已满', 'primary', !gain)
      : button('done', '领取奖励', 'primary');
    body = `<div class="dig-finding">${discovery(rock, prize)}
      <div role="status"><h3>${prizes[prize][0]}</h3><p>${note}</p>${bond}</div>
      <div class="dig-actions">${actions}</div></div>`;
  }
  return `<div class="dig-card" role="group" aria-label="地质馆发掘">
    <header>${sprig}地质馆 · 化石发掘${sprig}</header>${body}</div>`;
}
