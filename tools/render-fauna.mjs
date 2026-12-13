import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { SPECIES } from '../jurassic/species.js';
const args = process.argv.slice(2),
  file = args.shift() || 'jurassic/models/fauna.glb',
  target = args.shift() || 'output/studio/field-guide.png';
const species = args.length ? args : SPECIES.map((a) => a.id);
await mkdir(dirname(target), { recursive: true });
const columns = +(process.env.COLS || 2),
  W = +(process.env.W || 600),
  H = +(process.env.H || 370);
const source = `
import {T,group,ao} from './jurassic/isle/kit.js';
import {installFauna,creature} from './jurassic/isle/fauna.js';
import {SPECIES} from './jurassic/species.js';
import data from ${JSON.stringify('./' + file)};
installFauna(data);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setClearColor(0,.0);
const W=${W},H=${H},cols=${columns};
renderer.setSize(W,H);
window.cards={};
document.body.style='padding:0;margin:0;display:grid;grid-template-columns:repeat('+cols+',1fr);background:#f4efe3;color:#144045';
function take(id,index) {
 const scene=new T.Scene(),root=group(scene), a=creature(root,id);
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
 const box=a.bounds, height=box.max.y-box.min.y, width=box.max.x-box.min.x;
 const yaw=id==='wing'?1.37:(Number('${process.env.BITE || 0}')&&index===5?1.31:+('${process.env.YAW || '.61'}')), elev=+('${process.env.ELEV || '.177'}');
 const center=box.getCenter(new T.Vector3());
 camera.position.set(Math.sin(yaw)*12,Math.sin(elev)*12,Math.cos(yaw)*12).add(center);
 camera.lookAt(center);
 const bite=Number('${process.env.BITE || 0}');
 if(bite){const at=a.head.localToWorld(new T.Vector3(id==='mosa'?1.389:1.174, id==='mosa'?.094:.317,0));camera.position.add(at.clone().sub(center));camera.lookAt(at);}
 const d = bite ? bite : (id==='wing'?1.236:1)*Math.max(height*1.302,Math.max(width,box.max.z-box.min.z)*H/W*1.175)*.5;
 Object.assign(camera,{left:-d*W/H,right:d*W/H,top:d,bottom:-d});
 camera.updateProjectionMatrix();
 const key=new T.DirectionalLight(0xffefd6,1.746);
 key.position.set(4,7,4);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-4,right:4,top:5,bottom:-5,near:.2,far:28});
 key.shadow.normalBias=.026;
 key.shadow.radius=4;
 const rim=new T.DirectionalLight(0xffedc2,2.43);
 rim.position.set(-3,5,-5);
 const bounce=new T.DirectionalLight(0xe3eeff,.76);
 bounce.position.set(-5,.3,5);
 scene.add(new T.HemisphereLight(0xfff8ec,0xf7c8bc,1.924),key,rim,bounce);
 a.pose(+('${process.env.TIME || '1.82'}'),+('${process.env.REACT || 0}'),!!Number('${process.env.FAR || 0}'));
 const ground=new T.Mesh(new T.PlaneGeometry(45,45),new T.ShadowMaterial({color:0x3d2939,opacity:.112,transparent:true}));
 ground.rotation.x=-Math.PI/2;
 ground.position.y=box.min.y-.035;
 ground.receiveShadow=true;
 scene.add(ground);
 ao(scene,.0,box.min.y-.03,0,5.75,2.59,.46);
 renderer.render(scene,camera);
 if(${!!process.env.CARDS})window.cards[id]=renderer.domElement.toDataURL('image/webp',.956).split(',')[1];
 const f=document.createElement('div');
 f.style='position:relative;height:'+H+'px;overflow:hidden;background:radial-gradient(ellipse at 50% 63%,#fffdf1 8%,#f3ebdb 78%,#e9dfcb);box-shadow:inset 0 0 0 2px #fffcf3';
 const img=document.createElement('img');img.src=renderer.domElement.toDataURL();
 f.appendChild(img);
 const name=SPECIES.find(s=>s.id===id)?.name;
 f.insertAdjacentHTML('beforeend','<div style="position:absolute;left:26px;bottom:19px;font:800 20px Noto Sans CJK SC;letter-spacing:1.5px;color:#29483e">'+(name||id)+'</div><div style="position:absolute;right:26px;bottom:24px;font:700 12px sans-serif;letter-spacing:2px;color:#8e7a67">RIVER VALLEY  /  '+(index+1).toString().padStart(2,"0")+'</div>');
 document.body.appendChild(f);
}
${JSON.stringify(species)}.forEach(take);`;
const code = await build({
  stdin: { contents: source, resolveDir: process.cwd() },
  loader: { '.glb': 'binary' },
  bundle: true,
  write: false,
  minify: true,
  target: 'es2021',
});
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
});
try {
  const p = await b.newPage({
    viewport: { width: W * columns, height: H * Math.ceil(species.length / columns) },
  });
  p.on('pageerror', (e) => console.error('JS error', e));
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(-1600));
  });
  await p.setContent('<!doctype html><body></body>');
  await p.addScriptTag({ content: code.outputFiles[0].text });
  await p.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())));
  await p.screenshot({ path: target });
  if (process.env.CARDS) {
    await mkdir(process.env.CARDS, { recursive: true });
    const cards = await p.evaluate(() => window.cards);
    for (const id of species)
      await writeFile(process.env.CARDS + '/' + id + '.webp', Buffer.from(cards[id], 'base64'));
  }
  console.log(target);
} finally {
  await b.close();
}
