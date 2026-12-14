// Additional integration check for a populated save and both input layouts.
import { chromium } from 'playwright';
import { ParkGame } from '../jurassic/game.js';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
try {
 const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1152,height:720}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))});
 const epoch=new Date('2026-12-13T00:00:00Z');
 await p.clock.install({time:epoch});
 await p.clock.pauseAt(new Date(+epoch+2000));
 await p.goto(pathToFileURL(resolve(process.argv[2]||'play/index.html')).href);
 const g=ParkGame.start({characters:['frog','dog','whale','penguin'],humans:[true,false,false,false],rounds:10,seed:187});
 g.s.handoff=null;
 g.s.ownership[5]={player:0,level:3,buildingType:'residence',mortgaged:false};
 g.s.ownership[1]={player:1,level:1,buildingType:'residence',mortgaged:false};
 const dump=JSON.stringify(g.s);
 const save=()=>p.evaluate(()=>localStorage.getItem('rv.jurassic.v1'));
 await p.evaluate(s=>{localStorage.setItem('rv.jurassic.v1',s);localStorage.setItem('rv.jurassic.pref.v1',JSON.stringify({sound:false,marketOpen:false,follow:true,speed:0,autoEnd:false}))},dump);
 await p.reload();
 const tick=async(n=3)=>{while(n-->0)await p.clock.fastForward(310)};
 const tap=async selector=>{await p.locator(selector).first().tap();await tick()};
 await tap('[data-act=roam]');
 await tap('[data-stop="4"]');
 await tap('[data-view="4"]');
 await tap('[data-day="2"]');
 await tap('#exit');
 assert.equal(await save(),dump);
 console.log('PASS Four-player save unchanged byte for byte after lagoon, preview construction and night mode');
 await tap('[data-act=resume]');
 assert.equal(JSON.parse(await save()).ownership[5].level,3);
 const folder=process.env.DEST||'output/resume';
 await mkdir(folder,{recursive:true});
 for (const [width,height] of [[1440,900],[1024,700],[768,1024],[731,600],[680,915],[390,844],[360,740],[812,375]]){
   await p.setViewportSize({width,height});await tick(2);
   const main=await p.locator('#rollPrompt .roll-cta').boundingBox();
   const toolbar=await p.locator('.maptools').boundingBox();
   const detail=await p.locator('#fieldnote').boundingBox();
   const clear=(a,b)=>a.x+a.width<=b.x || b.x+b.width<=a.x || a.y+a.height<=b.y || b.y+b.height<=a.y;
   console.log(width,height, main?['roll vs toolbar',clear(main,toolbar),'roll vs details',clear(main,detail)]:['inline',await p.locator('#panel [data-act=roll]').first().isVisible()]);
   if([1024,390,812,731].includes(width)) await p.screenshot({path:resolve(folder,'game-'+width+'.jpg'),type:'jpeg',quality:94,timeout:90000});
   if(main)assert.ok(clear(main,toolbar)&&clear(main,detail));
   else assert.ok(await p.locator('#panel [data-act=roll]').first().isVisible());
 }
 assert.deepEqual(errors,[]);
 console.log('PASS offline file, save resume, 8 viewport sizes and unobstructed roll controls');
} finally {await b.close()}
