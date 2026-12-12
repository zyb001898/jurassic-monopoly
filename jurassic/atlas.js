// The field guide and the accessible 2D view use the same coordinates as the 3D scene.
import { places, radial, radius, accents } from './isle/route.js';
import { TRAILS, ENTRIES } from './expeditions.js';
import { HABITATS } from './species.js';

const ink = '#143e43', paper = '#fffae8', gold = '#ffcd61';
const pt = ([x, z]) => [+(x * 13 + 440).toFixed(1), +(z * 13 + 374).toFixed(1)];
const pos = (id) => pt([places[id].x, places[id].z]);
function shore(offset) {
  const pts = Array.from({length:180}, (_, i) => {
    const k = i / 5;
    return pt(radial(k, radius(k) + offset + .35 * Math.sin(i * .65) + .24 * Math.sin(i * 1.74)));
  });
  return 'M' + pts.join('L') + 'Z';
}
const symbol = (kind, color) => {
  const d = {
    camp: 'M-9 7L0 -9L9 7H3L0 0L-3 7Z',
    fork: 'M-2 9V2L-8 -4L-9 -2V-9H-2L-4 -7L0 -2L4 -7L2 -9H9V-2L8 -4L2 2V9Z',
    hazard: 'M-3 -9H3L2 1H-2ZM-2 4H2V8H-2Z',
    relic: 'M-9 -3L-5 -8H5L9 -3L0 9Z',
    bond: 'M0 -4C-7 -14 -14 -1 0 9C14 -1 7 -14 0 -4Z',
    outlook: 'M-9 -2L-3 -3L0 -9L3 -3L9 -2L5 2L6 8L0 5L-6 8L-5 2Z',
    track: 'M0 -9L8 4L0 1L-8 4Z',
  }[kind];
  return '<path fill="'+color+'" d="'+d+'"/>';
};
export function renderAtlas({current = -1, options = [], focus = -1, interactive = false, labels = true, occupants = {}, owners = {}} = {}) {
  const path = places.flatMap((p) => p.next.map((id) => {
    const trail = p.trail ?? places[id].trail,
      [ax,ay] = pos(p.id), [bx,by] = pos(id),
      color = TRAILS[trail]?.color ?? '#856746',
      angle = Math.atan2(by-ay, bx-ax)*180/Math.PI;
    return '<g transform="translate('+ax+' '+ay+') rotate('+angle+')"><path d="M0 0H'+Math.hypot(bx-ax,by-ay)+'" stroke="'+color+'" stroke-width="'+(trail == null ? 18 : 10)+'"/><path d="M-3 -5L3 0L-3 5" transform="translate('+Math.hypot(bx-ax,by-ay)/2+' 0)" fill="none" stroke="'+paper+'" stroke-width="2.8"/></g>';
  })).join('');
  const nodes = [...places].sort((a,b) => +(a.id===current)- +(b.id===current)).map((t) => {
    const [x, y] = pos(t.id), active = current === t.id, target = options.includes(t.id),
      water = HABITATS.get(t.id)?.group === '海生', gate = ENTRIES.get(t.id),
      expedition = TRAILS[t.trail ?? gate?.trail], trail = t.kind === 'trail',
      color = owners[t.id] || expedition?.color || (water ? '#0079a2' : ink),
      radius = gate ? 21 : trail ? 15 : 16.5,
      fill = gate ? color : trail ? paper : t.kind === 'property' ? '#fffaec' : '#ffe1a0',
      attrs = interactive ? ' tabindex="0" role="button" aria-label="'+(t.id + 1)+' '+t.name+'" data-place="'+t.id+'"' : '',
      halo = active || target || focus === t.id ? '<circle r="'+(radius+5)+'" stroke="'+(active ? '#ef5837' : gold)+'" stroke-width="5" fill="none"/>' : '',
      tokens = (occupants[t.id] || []).map((c,i,all) => '<circle cx="'+(i-(all.length-1)*.5)*8+'" cy="14" r="5.6" stroke="#fff" stroke-width="1.8" fill="'+c+'"/>').join('');
    let text = '';
    if (labels && !trail) {
      const vertical = Math.abs(t.z) > Math.abs(t.x) * .88,
        dx = vertical ? 0 : Math.sign(t.x)*24, dy = vertical ? Math.sign(t.z)*29 : 0,
        label = HABITATS.get(t.id)?.name || ({0:'入口',2:'营地',3:'? 巡护',5:'餐厅',7:'银行',9:'索道',10:'苗圃',11:'! 峡口',15:'医院',16:'琥珀丘',19:'? 勘探',21:'咖啡',22:'温泉',23:'岩坡',25:'商店',26:'工坊',27:'索道',29:'! 隘口',30:'隔离所',31:'足迹滩',33:'地质馆',34:'展望岩'})[t.id];
      if (label) text = '<text x="'+dx+'" y="'+(dy+5)+'" font-size="13.3" fill="'+(t.tag==='fate'?'#ac3624':t.tag==='chance'?'#1260aa':ink)+'" stroke="#c5eddf" stroke-width="3" paint-order="stroke" text-anchor="'+(dx === 0 ? 'middle' : dx < 0 ? 'end' : 'start')+'">'+label+'</text>';
    }
    return '<g transform="translate('+x+' '+y+')"'+attrs+'><title>'+t.name+'</title>'+halo+
      '<circle r="'+radius+'" fill="'+fill+'" stroke="'+(trail||gate ? color : owners[t.id] || accents[t.group])+'" stroke-width="3.6"/>'+
      (trail ? symbol(t.stop, t.stop === 'hazard' ? '#db4936' : color) : '<text y="5.5" font-size="15" fill="'+(gate ? '#fff' : color)+'">'+(t.id+1)+'</text>') +
      tokens+ text+'</g>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 755" aria-label="环岛探险路线图" text-anchor="middle" font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif" font-weight="800">'+
    '<rect width="880" height="755" rx="32" fill="#bce9e0"/>'+
    '<path fill="#86d6cd" stroke="#edfce6" stroke-width="3" d="'+shore(3.9)+'"/>'+
    '<path fill="#f5d998" stroke="#fff1c4" stroke-width="5" d="'+shore(2.3)+'"/>'+
    '<path fill="#a5ce80" d="'+shore(.8)+'"/>'+
    '<path fill="#da8f66" d="M290 169 Q460 49 604 148L501 289Q316 368 290 169"/>'+
    '<path fill="#eec479" d="M500 296L612 184Q754 264 704 392L533 402Z"/>'+
    '<path fill="#6fb19a" d="M510 394L662 416L601 567L454 525Z"/>'+
    '<path fill="#6ccbc7" d="M60 345Q210 305 311 334Q409 391 324 446L170 476Z"/>'+
    '<path fill="none" stroke="#78caca" stroke-width="20" d="M419 312Q482 405 409 442T441 628"/>'+
    '<path fill="#b16442" d="M325 347L389 260L429 260L476 347Z"/>'+
    '<path fill="#ffc977" d="M363 295L389 260H429L452 302L423 286L416 307L388 284Z"/>'+
    '<g stroke-linejoin="round" stroke-linecap="round">'+path+'</g>'+nodes+
    (labels ? [[467,513],[539,244],[321,277],[247,305]].map(([x,y],i) => {
      return '<g transform="translate('+x+' '+y+')"><rect rx="13" x="-45" y="-13" width="90" height="26" fill="'+TRAILS[i].color+'"/><text font-size="15.3" y="5.5" fill="#fff">'+TRAILS[i].name+'</text></g>';
    }).join('') : '')+'</svg>';
}
