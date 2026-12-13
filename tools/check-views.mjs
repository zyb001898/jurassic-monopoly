// Check the shipped geometry, not a map of approximate radii. Canvas2D is used
// for nameplates but a GPU is not required for this line-of-sight sweep.
import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const code = await build({
  stdin: {
    contents: `
import {buildWorld,frameScenery}from './jurassic/isle/world.js';
import {createRig}from './jurassic/isle/camera.js';
import {places}from './jurassic/isle/route.js';
import {T,world,vec}from './jurassic/isle/kit.js';
import {installFauna}from './jurassic/isle/fauna.js';
import file from './jurassic/models/fauna.glb';
import {PLATFORM}from './jurassic/isle/tokens.js';
installFauna(file);
const park=buildWorld(),blocked=[];
const rig=createRig({dataset:{}},park.animals,true);
rig.lens.aspect=1.6;
const ray=new T.Raycaster();
const dir=vec();
const origin=rig.lens.position;
let count=0;
const plots=places.filter(t=>t.kind==='property');
const ledger={players:[],ownership:{},phase:'end'};
let price='¥500';
const info={rentLabel:()=>price};
function demand(condition,detail){
  if(!condition) throw Error('concession '+detail);
}
const id=plots[0].id;
const tile=park.plots.spots[id].p;
ledger.ownership[id]={level:0,player:1};
park.plots.sync(ledger,info,{now:1010});
park.plots.tick(1130);
const initial=tile.getObjectByName('concession'),tower=initial.getObjectByName('park-tower');
const label=initial.getObjectByName('lease-price'), tex=label.material.map;
const version=tex.version, scale=tower.scale.y;
demand(scale>0&&scale<1,'must rise on first purchase');
price='¥550';
park.plots.sync(ledger,info,{now:1130});
demand(tile.getObjectByName('concession')===initial&&scale===tower.scale.y,'unexpected rebuild');
demand(tex===label.material.map&&tex.version===version+1,'price repaint');
park.plots.sync(ledger,info,{now:1140});
demand(tex.version===version+1,'unnecessary upload');
park.plots.tick(1700);
demand(tower.scale.y===1,'must settle');
ledger.ownership[id].mortgaged=true;
park.plots.sync(ledger,info,{now:1800});
demand(tex.version===version+2&&tower.scale.y===1,'lien repaint');
let disposed=0;
initial.traverse(o=>{
 if(o.isMesh) {
   o.geometry.addEventListener('dispose',()=>disposed++);
   if(o.name!=='park-pennant')o.material.addEventListener('dispose',()=>disposed++);
 }
});
tex.addEventListener('dispose',()=>disposed++);
ledger.ownership[id]={level:1,player:1};
park.plots.sync(ledger,info,{now:1840,reduced:true});
demand(disposed===10,'resources disposed '+disposed);
demand(tile.getObjectByName('park-tower').scale.y===1,'reduced-motion construction');
const flag=tile.getObjectByName('park-pennant');
park.plots.tick(1880,true);
const position=flag.geometry.getAttribute('position');
const firstVersion=position.version;
park.plots.tick(2000,true);
demand(position.version===firstVersion,'reduced-motion flag');
park.plots.tick(2100);
demand(position.version>firstVersion&&position.getZ(0)===0,'moving flag keeps sleeve on pole');
ledger.ownership={};
park.plots.sync(ledger,info);
demand(!tile.getObjectByName('concession'),'sale cleanup');
for(const full of [false,true]){
if(full){
 for(const [i,t]of plots.entries()) ledger.ownership[t.id]={level:t.meal?3:5,player:i%6};
 park.plots.sync(ledger,info,{now:3000,fresh:true});
 park.plots.tick(3000);
}
for(const kind of ['portrait','travel','junction','animal']){
  for(const t of places){
    if(kind==='junction'&&t.next.length!==2)continue;
    if(kind==='animal'&&!park.animals.has(t.id))continue;
    const at=vec(t.x,t.y+PLATFORM,t.z),lead={g:{position:at},crowd:1,jump:0};
    rig.view(kind,t.id);
    const {aim,range}=rig.frame(.016,lead,false);
    frameScenery(park,rig,1.82,aim,range);
    world.updateMatrixWorld(true);
    const objects=[];
    const hero=kind==='animal'?park.animals.get(t.id):null;
    world.traverseVisible(o=>{
      if(o.isMesh&&o.material.depthWrite&&!o.material.transparent) objects.push(o);
    });
    if(hero)hero.root.userData.subject=true;
    for(const [label,dy]of (hero?[['中心',0]]:[['头',1.535],['身体',.873],['脚',.181]])){
      count++;
      const target=(hero?aim:at).clone();
      target.y+=dy;
      dir.subVectors(target,origin);
      ray.near=rig.lens.near;
      ray.far=dir.length()-(hero?.261:.201);
      ray.set(origin,dir.normalize());
      for(const {object,distance,point}of ray.intersectObjects(objects,false)){
        let parent=object,name='',self=false;
        while(parent){
          if(parent.userData.subject)self=true;
          name=parent.userData.action||parent.name||name;
          parent=parent.parent;
        }
        if(self)continue;
        blocked.push([full?'full':'bare',kind,t.id,t.name,label,name||object.geometry.type,object.geometry.attributes.position.count,...point.toArray().map(x=>+x.toFixed(2)),+distance.toFixed(1)]);
        break;
      }
    }
    if(hero)delete hero.root.userData.subject;
  }
}
}
window.sight={count,blocked,disposed};
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  target: 'es2021',
  minify: true,
  loader: { '.glb': 'binary' },
});
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
try {
  const page = await browser.newPage({ offline: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addScriptTag({ content: code.outputFiles[0].text });
  assert.deepEqual(errors, []);
  const { count, blocked } = await page.evaluate(() => window.sight);
  if (blocked.length) console.table(blocked);
  console.log(count + ' rays, ' + blocked.length + ' blocked');
  assert.equal(blocked.length, 0);
} finally {
  await browser.close();
}
