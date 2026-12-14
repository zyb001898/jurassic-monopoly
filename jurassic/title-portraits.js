// The same portrait can appear on several badges in one document.
function badge(paper, rim, drawing) {
  return `<svg class="title-portrait" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 96 96" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="48" cy="48" r="46" fill="#fffdf4" stroke="${rim}" stroke-width="2"/>
    <circle cx="48" cy="48" r="42.5" fill="${paper}"/>
    ${drawing}
  </svg>`;
}

function eye(x, y) {
  return `<g transform="translate(${x} ${y})">
    <ellipse rx="7.7" ry="9.1" fill="#fffcee"/>
    <ellipse cx="1" rx="5.9" ry="7.6" fill="#232c32"/>
    <circle cx="3" cy="-3.4" r="2.55" fill="white"/>
    <circle cx="-1.2" cy="3.8" r="1.15" fill="#ffeaad"/>
  </g>`;
}

const portraits = [
  // Diplodocus
  badge('#e2f5c9', '#80b971', `
    <path fill="#95d279" d="M23 80Q8 71 11 54Q24 58 23 80M19 72Q14 54 25 46Q31 62 19 72"/>
    <path fill="none" stroke="#fffbd2" stroke-width="2.4" d="M23 80 15 62"/>
    <path fill="#6bc578" stroke="#205540" stroke-width="2.7" d="M20 79C37 70 23 48 26 32
      C28 13 53 8 64 24C72 24 81 29 81 39Q81 56 54 53Q48 69 63 87Q40 96 20 79Z"/>
    <path fill="#3da86e" d="M22.5 79Q34 71 28 47Q41 55 37 71Q36 82 45 89Q32 88 22.5 79"/>
    <path fill="#f6f3ac" d="M61 86.5Q47 70 53 52Q42 51 39 43Q39 54 45 57Q37 77 48 89Q55 89 61 86.5"/>
    <path fill="#2d915e" d="M27.5 35Q43 36 35 23Q29 27 27.5 35M28 45Q38 50 38 42Q38 38 27 40"/>
    <circle cx="40" cy="58" r="3.3" fill="#39a76a"/>
    <circle cx="33" cy="56" r="2" fill="#d1f293"/>
    <path fill="none" stroke="#d5f696" stroke-width="3.6" d="M39 19Q48 14 57 20"/>
    ${eye(48,32)}
    <ellipse cx="41.5" cy="43" rx="5.8" ry="3.1" fill="#ffac83"/>
    <ellipse cx="73" cy="33" rx="2.2" ry="2.8" fill="#235340" transform="rotate(-28 73 33)"/>
    <path d="M53 43Q64 51 80 41" fill="none" stroke="#205540" stroke-width="2.7"/>
  `),
  // Pteranodon
  badge('#fff0c3', '#e4ac4c', `
    <path fill="#ed8732" stroke="#773d21" stroke-width="2.6" d="M42 82Q30 59 10 52Q20 66 19 77Q30 81 42 82Z"/>
    <path fill="#ffcb4a" stroke="#773d21" stroke-width="2.7" d="M24 82Q38 70 33 56Q21 49 28 34
      Q20 27 18.5 17Q38 15 53 24Q64 27 64 40L51 61Q49 74 64 86.5Q44 94 24 82Z"/>
    <path fill="#ee772d" d="M20 18.4Q36 17 51 24Q35 22 28 32Q22 26 20 18.4"/>
    <path fill="#ffeb99" d="M23 20Q33 19 42 23L26 23Z"/>
    <path fill="#f69c31" d="M26 82Q39 70 34 55L44 61Q39 78 46 89Q36 88 26 82"/>
    <path fill="#fff5ca" d="M45 89Q37 74 43 55L53 53Q44 72 62 86Q53 89 45 89"/>
    <path fill="#ffac3f" stroke="#773d21" stroke-width="2.6" d="M60 38Q72 38 89 54
      Q68 66 52 62Q45 60 44 53Q60 51 60 38Z"/>
    <path fill="#ffe29a" d="M46 54Q58 57 86 54Q64 64 53 61Q48 60 46 54"/>
    <path fill="none" stroke="#773d21" stroke-width="2.3" d="M44 53Q60 58 89 54"/>
    <path fill="none" stroke="#fff3ad" stroke-width="3.5" d="M35 31Q42 24 52 28"/>
    ${eye(46,40)}
    <ellipse cx="35" cy="50" rx="5.1" ry="3.1" fill="#fb8557"/>
    <ellipse cx="66" cy="45.5" rx="3.1" ry="1.8" fill="#91411f" transform="rotate(13 66 45.5)"/>
  `),
  // Tyrannosaurus
  badge('#ffe1d4', '#e48771', `
    <path fill="#c9463d" stroke="#6d3030" stroke-width="2.6" d="M20 73Q9 69 10 60L22 57
      Q10 52 11 43L24 41Q13 33 17 26L32 30Z"/>
    <path fill="#fa7459" stroke="#6d3030" stroke-width="2.7" d="M17 76Q25 65 21 51
      C13 24 36 7 57 22Q82 16 85 37Q87 51 78 54Q80 69 56 68L63 87Q36 97 17 76Z"/>
    <path fill="#e05047" d="M19 76Q29 63 21 46Q28 57 35 55Q32 76 42 89Q30 86 19 76"/>
    <path fill="#ffd89a" d="M42 89Q35 72 44 57L55 68L61 86Q53 90 42 89"/>
    <path fill="#c74337" d="M22 34Q31 41 33 24Q26 26 22 34M21 45Q32 47 31 40Q30 37 21 39"/>
    <path fill="#77313b" d="M44 50Q65 54 83 44Q82 52 76 54Q75 65 57 63Q47 62 44 50"/>
    <path fill="#ff8b83" d="M52 60Q62 53 69 61Q60 65 52 60"/>
    <path fill="#fffcee" d="M49 51L54 59Q56 59 58 51M62 50L67 57L71 48M74 47L77 52L80 45"/>
    <path fill="none" stroke="#6d3030" stroke-width="2.4" d="M43 49Q61 55 84 43"/>
    <path fill="none" stroke="#ffb285" stroke-width="3.6" d="M37 22Q44 18 52 22M63 26Q71 24 76 29"/>
    ${eye(46,36)}
    <ellipse cx="37" cy="47" rx="5.5" ry="3.2" fill="#ffb290"/>
    <ellipse cx="73" cy="35" rx="2.6" ry="3.1" fill="#733131" transform="rotate(-20 73 35)"/>
    <path fill="#fd795e" stroke="#6d3030" stroke-width="2.5" d="M37 67Q46 65 53 73Q56 80 51 78
      Q50 83 46 80Q43 78 37 78"/>
  `),
  // Plesiosaurus
  badge('#cef3fa', '#60afcf', `
    <g fill="#f8ffff" stroke="#76c8e6" stroke-width="1.7">
      <circle cx="19" cy="35" r="5"/><circle cx="27" cy="23" r="3"/><circle cx="16" cy="48" r="2"/>
    </g>
    <path fill="#2589c5" stroke="#19496c" stroke-width="2.6" d="M49 78Q68 54 85 59Q81 76 49 78Z"/>
    <path fill="#4abde3" stroke="#19496c" stroke-width="2.7" d="M15 74Q20 64 33 62
      C50 58 21 44 34 25Q45 10 64 22Q81 22 83 35Q84 48 63 49L54 49
      C52 60 74 65 67 85Q39 99 15 74Z"/>
    <path fill="#288cc8" d="M17 74Q21 65 35 63Q45 59 35 45Q52 57 45 67Q27 78 37 87Q24 83 17 74"/>
    <path fill="#c6fff5" d="M46 43Q52 48 62 48L53 48C49 59 71 69 66 84Q57 89 48 89
      C63 77 43 60 46 43"/>
    <path fill="#9cecf4" d="M34 31Q44 34 42 21Q36 24 34 31M33 40Q45 44 39 36L33 35"/>
    <path fill="none" stroke="#b5f6ff" stroke-width="3.3" d="M47 22Q53 19 60 23"/>
    ${eye(52,33)}
    <ellipse cx="44" cy="43" rx="5.5" ry="3" fill="#ffabb0"/>
    <ellipse cx="74" cy="30.5" rx="2.2" ry="2.7" fill="#19496c" transform="rotate(-30 74 30.5)"/>
    <path d="M58 41Q66 46 82 37" fill="none" stroke="#19496c" stroke-width="2.6"/>
    <path fill="#50cbe9" stroke="#19496c" stroke-width="2.7" d="M45 68Q30 52 8 58Q18 79 42 78"/>
    <path d="M15 60Q28 59 38 67Q26 63 19 64Z" fill="#a3f8fd"/>
  `),
];

export function titlePortrait(index) {
  return portraits[index] ?? '';
}
