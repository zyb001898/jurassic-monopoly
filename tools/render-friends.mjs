import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { ORDER } from '../jurassic/park.js';
const args = process.argv.slice(2),
  target = args.shift() || 'output/studio/companions.png';
const species = args.length ? args : ORDER;
await mkdir(dirname(target), { recursive: true });
const columns = +(process.env.COLS || 3),
  W = +(process.env.W || 440),
  H = +(process.env.H || 444);
const source = `
import {T,group} from './jurassic/isle/kit.js';
import {friend} from './jurassic/isle/friends.js';
import {CAST} from './jurassic/park.js';
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
renderer.shadowMap.enabled=${!process.env.NO_SHADOWS};
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.setClearColor(0,.0);
const W=${W},H=${H},cols=${columns};
renderer.setPixelRatio(${Number(process.env.SAMPLES || 1)});
renderer.setSize(W,H);
document.body.style='padding:0;margin:0;display:grid;grid-template-columns:repeat('+cols+',1fr);background:#f4efe3;color:#144045';
function take(line,index) {
 const [id,kind,at,angle,phase]=line.split(':');
 const scene=new T.Scene(),root=group(scene), perform=friend(id,'#d7512e',root).draw;
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
 const yaw=Number(angle||'${process.env.YAW || 0.231}'),elev=Number('${process.env.ELEV || 0.126}');
 const center=new T.Vector3(0,Number('${process.env.CY || 0.924}'),0);
 camera.position.set(Math.sin(yaw)*12,Math.sin(elev)*12,Math.cos(yaw)*12).add(center);
 camera.lookAt(center);
 const d=Number('${process.env.D || 1.312}');
 Object.assign(camera,{left:-d*W/H,right:d*W/H,top:d,bottom:-d});
 camera.updateProjectionMatrix();
 const key=new T.DirectionalLight(0xfff1e7,1.965);
 key.position.set(4,7,4);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);
 Object.assign(key.shadow.camera,{left:-4,right:4,top:5,bottom:-5,near:.2,far:28});
 key.shadow.normalBias=.026;
 key.shadow.radius=4;
 const rim=new T.DirectionalLight(0xfff2d4,2.744);
 rim.position.set(-3,5,-5);
 const bounce=new T.DirectionalLight(0xe7edff,1.041);
 bounce.position.set(-5,.3,5);
 scene.add(new T.HemisphereLight(0xfff8f1,0xf7d7cb,2.012),key,rim,bounce);
 perform({time:+at||1.263,kind,elapsed:kind?+at:-1,weight:phase==null?0:1,phase:+phase||0});
 const ground=new T.Mesh(new T.PlaneGeometry(45,45),new T.ShadowMaterial({color:0x3d2939,opacity:.085,transparent:true}));
 ground.rotation.x=-Math.PI/2;
 ground.position.y=-.009;
 ground.receiveShadow=true;
 scene.add(ground);

 if(${!!process.env.NORMALS}||${!!process.env.ALBEDO})root.traverse(o=>{
   if(!o.isMesh||!o.material.vertexColors)return;
   o.material=${!!process.env.NORMALS}?new T.MeshNormalMaterial():new T.MeshBasicMaterial({vertexColors:true});
 });
 renderer.render(scene,camera);
 const f=document.createElement('div');
 f.style='position:relative;height:'+H+'px;overflow:hidden;background:radial-gradient(ellipse at 50% 63%,#fffefa 8%,#f5efeb 78%,#eee7df);box-shadow:inset 0 0 0 2px #fffcf3';
 const img=document.createElement('img');img.width=W;img.height=H;img.src=renderer.domElement.toDataURL();
 f.appendChild(img);
 const name=CAST[id]?.name;
 if(!Number('${process.env.PLAIN || 0}'))f.insertAdjacentHTML('beforeend','<div style="position:absolute;left:26px;bottom:19px;font:800 20px Noto Sans CJK SC;letter-spacing:1.5px;color:#29483e">'+(name||id)+'</div><div style="position:absolute;right:19px;bottom:24px;font:700 12px sans-serif;letter-spacing:2px;color:#8e7a67">RIVER VALLEY  /  '+(index+1).toString().padStart(2,"0")+'</div>');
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
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-1600));
  });
  await p.setContent('<!doctype html><body></body>');
  await p.addScriptTag({ content: code.outputFiles[0].text });
  await p.evaluate(() => Promise.all(Array.from(document.images, (i) => i.decode())));
  if (errors.length || (await p.locator('img').count()) !== species.length) throw Error(errors.join(' '));
  await p.screenshot({ path: target });
  console.log(target);
} finally {
  await b.close();
}
