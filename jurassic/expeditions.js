// Each inlet is a directed excursion off the coast. Keep the coastal IDs stable for saved games.
export const COAST_SIZE = 36;
// Index zero is the unequipped case. The asset sheet and settlement use the same values.
export const BUILD_DISCOUNT = [0, 15, 25, 40];
export const HERBIVORE_DISCOUNT = [0, 30, 50, 90];
export const MARINE_INCOME = [0, 100, 180, 300];
export const WIND_USES = [0, 1, 1, 2];
export const WIND_FREE_TIER = 2;
export const TRAILS = [
  {
    key: 'canopy', name: '巨蕨雨林', gate: 5, exit: 10, group: 1,
    color: '#26845c', bright: '#ace75e', emblem: 'leaf', companion: 'long',
    title: '梁龙守林员', perk: '每次建设一阶少付 15%，二阶少付 25%，三阶少付 40%。',
    active: level => '建设费用减免 ' + BUILD_DISCOUNT[level] + '%',
    prize: '树脂琥珀', item: '树脂琥珀可在出发前换 1 张加盖卡。',
    intro: '河面升起晨雾，一串小脚印通向树冠。守林员正寻找离群的幼龙。',
    fork: '循着河岸把食物送回营地，或攀上树冠寻找琥珀。',
    risk: '藤桥松脱', fortune: '在蕨叶下发现一窝金色龙蛋',
    nodes: [
      ['溪谷脚印',  8.3, 16.7, 1.02],
      ['杉林岔口',  7.4, 12.5, 1.61],
      ['果实营地', 11.6, 11.2, 1.95],
      ['垂藤吊桥',  5.3,  8.6, 2.82],
      ['树冠龙巢',  8.0,  5.6, 3.65],
      ['蕨海水潭', 12.1,  6.9, 2.68],
      ['林间瞭台', 16.6,  5.2, 2.28],
    ],
  },
  {
    key: 'wind', name: '风蚀峡谷', gate: 11, exit: 16, group: 2,
    color: '#b96b2b', bright: '#ffd16b', emblem: 'wind', companion: 'wing',
    title: '翼龙驯服者', perk: '一阶每圈乘风一次，多掷一骰。二阶乘风还可落地免租。三阶每圈两次，均加骰免租。',
    active: level => '每圈乘风 ' + WIND_USES[level] + ' 次，多掷一骰' + (level >= WIND_FREE_TIER ? '并免落地租金' : ''),
    prize: '风羽', item: '风羽可在出发前发动一次乘风，多掷一骰且免租。',
    intro: '上升气流掠过石柱，翼龙正在教幼崽滑翔。顺着风可以飞到巢边。',
    fork: '沿岩壁采集羽毛，或借上升气流跃过裂谷。',
    risk: '逆风迫降', fortune: '顺风找到翼龙藏起的宝箱',
    nodes: [
      ['回声石门', 18.1,  1.3, 2.47],
      ['千层崖',   13.5,  0.1, 2.86],
      ['岩壁驿站', 14.6, -4.6, 2.96],
      ['风鸣石柱',  9.5, -1.0, 4.02],
      ['天际崖巢',  7.5, -5.3, 4.86],
      ['琥珀石拱', 11.6, -7.3, 3.98],
      ['落羽坡',   13.0,-10.6, 2.7],
    ],
  },
  {
    key: 'caldera', name: '熔岩龙谷', gate: 19, exit: 24, group: 3,
    color: '#bd4c36', bright: '#ff8453', emblem: 'flame', companion: 'rex',
    title: '霸王龙挚友', perk: '草食恐龙领地租金一阶减免 30%，二阶减免 50%，三阶减免 90%。',
    active: level => '植食性恐龙领地减租 ' + HERBIVORE_DISCOUNT[level] + '%',
    prize: '熔岩龙鳞', item: '熔岩龙鳞能挡下一笔租金，可在收到账单时使用。',
    intro: '火山口的余烬照亮岩壁，循足迹进入山谷，找回失散的小霸王龙。',
    fork: '穿过温泉营地，或护送幼龙走过熔岩隧道。',
    risk: '热浪吹走补给', fortune: '幼龙带你找到火山晶簇',
    nodes: [
      ['玄武岩门',  5.4,-15.7, 2.19],
      ['红岩溪',    3.6,-11.9, 2.74],
      ['温泉营地', -0.8,-13.7, 2.72],
      ['熔岩栈桥',  3.2, -7.4, 3.69],
      ['龙王洞口',  0.1, -9.6, 4.19],
      ['黑曜石潭', -4.2,-11.9, 3.05],
      ['余烬哨塔', -8.5,-12.8, 1.85],
    ],
  },
  {
    key: 'tide', name: '星潮秘湾', gate: 29, exit: 34, group: 5,
    color: '#187e9c', bright: '#68eae3', emblem: 'wave', companion: 'plesio',
    title: '古海引航员', perk: '正向经过海生爬行动物栖息地，一阶获 100 元，二阶获 180 元，三阶获 300 元。',
    active: level => '正向经过海生栖息地，每圈每站得 ' + MARINE_INCOME[level] + ' 元',
    prize: '星砂贝', item: '星砂贝可在出发前换 2 股古海航运。',
    intro: '退潮让珊瑚礁露出水面，蛇颈龙从弯月形的内湾游来引路。',
    fork: '走浅滩收集贝壳，或潜入潮洞打捞沉船。',
    risk: '遭遇暗流', fortune: '在珊瑚丛找到满箱古币',
    nodes: [
      ['潮汐洞门',-20.2, -1.6, 0.65],
      ['月牙浮台',-15.8, -1.2, 0.56],
      ['贝壳浅滩',-15.2,  3.0, 0.54],
      ['蓝洞栈桥',-10.9, -1.4, 0.71],
      ['沉船宝库', -7.6,  2.1, 0.54],
      ['珊瑚花园',-11.6,  5.6, 0.65],
      ['观鲸灯塔',-12.9,  9.9, 0.89],
    ],
  },
];

// Slot 1 forks into a short supply route or two treasure stops. Both rejoin at the sanctuary.
const slots = [
  ['track', [1]], ['fork', [2, 3]], ['camp', [5]], ['hazard', [4]],
  ['relic', [5]], ['bond', [6]], ['outlook', []],
];
export const TRAIL_TILES = TRAILS.flatMap((trail, index) => {
  const offset = COAST_SIZE + index * slots.length;
  return trail.nodes.map(([name, x, z, y], i) => {
    const [stop, links] = slots[i];
    return {
      id: offset + i, name, x, z, y, group: trail.group, color: trail.color, kind: 'trail', tag: 'trail',
      trail: index, stop, next: links.length ? links.map((link) => offset + link) : [trail.exit],
    };
  });
});
export const ENTRIES = new Map(TRAIL_TILES.filter((tile) => tile.stop === 'track')
  .map((tile) => [TRAILS[tile.trail].gate, tile]));
export const AFFINITY_THRESHOLDS = [3, 7, 12];
export const MAX_AFFINITY = AFFINITY_THRESHOLDS.at(-1);
export const affinityTier = (score) => {
  let level = 0;
  for (const threshold of AFFINITY_THRESHOLDS) if (score >= threshold) level++;
  return level;
};
