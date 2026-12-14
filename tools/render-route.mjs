// A printable map for the handoff. The route, symbols, names and abilities
// come directly from the same coordinate graph as the playable island.
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { renderAtlas } from '../jurassic/atlas.js';
import { TRAILS, COAST_SIZE, AFFINITY_THRESHOLDS } from '../jurassic/expeditions.js';
import { PLACES } from '../jurassic/park.js';
import { SPECIES } from '../jurassic/species.js';
import { SECTORS, stockOf, CAMP_CASH } from '../jurassic/visitors.js';

const file = resolve(process.argv[2] || 'output/island-chart.png');
await mkdir(dirname(file), { recursive: true });
const gate = (id) => String(id + 1).padStart(2, '0') + ' ' + PLACES[id].name;
const sheet = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<title>河谷大富翁 · 全岛路线</title>
<style>
* { box-sizing:border-box }
body { background:#fff9ea;color:#143e40;font:17px/1.55 "PingFang SC","Noto Sans CJK SC",sans-serif;width:1360px;margin:0 auto;padding:28px 0 }
header { display:flex;align-items:baseline;justify-content:space-between;margin:0 0 20px }
h1 { font-size:36px;margin:0;font-weight:900;letter-spacing:2px }
header div { font-size:19px;letter-spacing:1px }
main { display:grid;grid-template-columns:880px 1fr;gap:29px;align-items:center }
article { border-left:6px solid var(--c);padding:0 5px 0 19px;margin:6px 0 18px }
h2 { display:flex;justify-content:space-between;align-items:center;font-size:24px;margin:0;color:var(--c) }
h2 small {font-size:15px}
p { margin:6px 0 0 }
span { display:block;font-size:15px;color:#4c6257;letter-spacing:.6px;margin-top:4px }
footer {padding:12px 18px;border-radius:18px;background:#194c49;color:#fff5db;line-height:1.75 }
footer b { color:#ffda7a }
body>p { margin:12px 0 0 8px }
nav { display:flex; align-items:center;justify-content:space-between; background:#e5f2df;border-radius:20px;padding:12px 21px;margin-top:17px }
nav b {display:flex;gap:5px;align-items:center;font-size:16px}
nav svg {width:25px; height:25px;}
</style>
<header><h1>河谷大富翁 · 全岛路线</h1>
<div>海岸抽卡　？机会　！命运　 /　 ${COAST_SIZE} 个沿海站点　 ${PLACES.length - COAST_SIZE} 个探险站点　 ${SPECIES.length} 种史前动物</div></header>
<main>${renderAtlas({ interactive: true })}<div>
${TRAILS.map(
  (t) => `<article style="--c:${t.color}">
<h2>${t.name}<small>导览赠股 · ${SECTORS[stockOf(t.group)].name}</small></h2>
<span>${gate(t.gate)}　→　${gate(t.exit)}</span>
<p>走${t.nodes[2][0]}领 ${CAMP_CASH} 元，或经${t.nodes[3][0]}找${t.prize}。<br>
<strong>${t.title}</strong>　${t.perk}</p></article>`,
).join('')}
<footer><b>沿海 5 步　营地线 6 步　寻宝线 7 步</b><br>
足迹 +1，照顾幼龙 +2，开放导览 +1。亲和达到 ${AFFINITY_THRESHOLDS.join('、')} 点时依次解锁三阶称号。每人同时佩戴一个。</footer>
</div></main>
<nav>${['足迹 · 亲和 +1', '岔口 · 选路', '营地 · 补给', '风险 · 赏罚', '宝藏 · 遗物', '相遇 · 亲和 +1 或 +2', '瞭台 · 点券'].map((name, i) => `<b><svg viewBox="-12 -12 24 24" data-key="${COAST_SIZE + i}"></svg>${name}</b>`).join('')}</nav>
<p>经过入口就能选路，剩余步数照走。走海岸可以参与沿海招商。进岛照顾幼龙可获点券，开放导览能带来更多客流，同区的对手也会受益。</p></html>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const p = await browser.newPage({ offline: true, viewport: { width: 1424, height: 1 } });
  await p.setContent(sheet);
  await p.evaluate(() => {
    for (const icon of document.querySelectorAll('nav svg')) {
      const mark = document.querySelector('[data-place="' + icon.dataset.key + '"] path');
      icon.append(mark.cloneNode(true));
    }
    return document.fonts.ready;
  });
  await p.screenshot({ path: file, fullPage: true });
  console.log(file);
} finally {
  await browser.close();
}
