import { CHARACTERS } from '../dist/content.js';
import { TALENTS } from '../dist/talents.js';

export const CAST = Object.fromEntries(
  CHARACTERS.map((c) => [
    c.id,
    {
      ...c,
      model: c.id,
      skill: TALENTS[c.id].name,
      rules: TALENTS[c.id].text,
    },
  ]),
);
delete CAST.naiwa;
Object.assign(CAST, {
  frog: {
    name: '奶蛙',
    model: 'naiwa',
    skill: '捧腹大笑',
    rules: '每过一圈攒一次大笑，交租前可以发动，本笔租金全免。',
  },
  whale: {
    name: '蓝色大肥鱼女仆',
    skill: '敲盆收米',
    rules: '整圈未实收租金，过起点时向每个对手收取园内最低有效租金。',
  },
  dog: {
    name: '刀盾狗',
    skill: '我的刀盾',
    rules: '每圈各得一刀一盾。刀能在翻牌前抢牌，盾能挡住自己遭遇的一次卡牌惩罚。',
  },
  penguin: {
    name: '咕咕嘎嘎',
    skill: '过圈奖励骰',
    rules: '每过一圈，银行付给你一枚独立奖励骰的点数 × 200 元。',
  },
});
export const ORDER = [
  'frog',
  'whale',
  'dog',
  'penguin',
  'naidan',
  'naichong',
  'naishu',
  'naigou',
  'naicha',
];
export const SEATS = ['#c25b32', '#287691', '#985298', '#3e8569', '#a57b17', '#5265a9'];
const names =
  '园区入口 梁龙栖息地 蕨谷营地 巡护驿站 三角龙栖息地 侏罗纪餐厅 苏铁林 侏罗纪银行 剑龙林地 西索道站 河湾苗圃 暴雨峡口 翼龙栖息地 化石河床 风蚀台地 野外医院 琥珀丘 盐湖栈桥 霸王龙栖息地 化石勘探站 峡谷观景台 侏罗纪咖啡馆 温泉眼 玄武岩坡 潟湖码头 探险补给店 古木工坊 东索道站 火山湖营地 落石隘口 园区隔离所 足迹滩 鱼龙湾 地质馆 展望岩 化石林'.split(
    ' ',
  );
const specials = {
  0: 'start',
  3: 'chance',
  5: 'diner',
  7: 'bank',
  9: 'cable',
  11: 'fate',
  15: 'hospital',
  19: 'chance',
  21: 'cafe',
  25: 'shop',
  27: 'cable',
  29: 'fate',
  30: 'jail',
  33: 'stock',
};
export const ZONES = ['入园河谷', '森林坡道', '风崖高地', '火山山麓', '古海潟湖', '化石海岸'];
// Six zones, spaced in hue and value so neighbours stay distinct.
export const ZONE_COLORS = ['#94c77f', '#62a874', '#8aaed6', '#e48c64', '#59bdb1', '#dbbd8c'];
export const LANDMARKS = {
  1: ['梁龙', '晚侏罗世 · 长颈蜥脚类'],
  4: ['三角龙', '晚白垩世 · 角龙类'],
  12: ['翼龙', '飞行爬行动物展区'],
  18: ['霸王龙', '晚白垩世 · 兽脚类'],
};
export const TILES = names.map((name, id) => {
  const tag = specials[id] || 'lot',
    meal = tag === 'diner' || tag === 'cafe',
    group = Math.floor(id / 6);
  const tier = LANDMARKS[id] ? 3 : (id + group) % 3;
  const kind =
    meal || tag === 'lot' ? 'property' : tag === 'chance' || tag === 'fate' ? 'event' : tag;
  const side = Math.floor(id / 9),
    t = (id % 9) / 9,
    corners = [
      [-10, 8],
      [10, 8],
      [10, -8],
      [-10, -8],
    ];
  const [x, z] = corners[side],
    [endX, endZ] = corners[(side + 1) % 4];
  return {
    id,
    name,
    group,
    tag,
    meal,
    kind,
    price: meal ? 1600 : [500, 700, 900, 1200][tier],
    baseRent: [100, 150, 210, 300][tier],
    x: x + (endX - x) * t,
    z: z + (endZ - z) * t,
    next: [(id + 1) % 36],
    color: ZONE_COLORS[group],
  };
});
export const EVENTS = {
  chance: [
    {
      bagId: 'fossil-award',
      name: '化石鉴定奖',
      text: '展馆收录了你的足迹化石，领取 400 元。',
      effect: 'cash',
      n: 400,
    },
    {
      bagId: 'ranger-supplies',
      name: '巡护补给包',
      text: '巡护员为你留下 15 点券。',
      effect: 'tickets',
      n: 15,
    },
    {
      bagId: 'cable-ticket',
      name: '空中观光券',
      text: '免费直达东索道站，途中不触发地格。',
      effect: 'teleport',
      n: 27,
    },
    {
      bagId: 'dinosaur-expo',
      name: '恐龙展开幕',
      text: '「河谷园艺」股价上涨 15 元，最高 500 元。',
      effect: 'market',
      n: 15,
    },
  ],
  fate: [
    {
      name: '打碎恐龙蛋',
      text: '不小心打碎了一枚恐龙蛋，向保育站赔付 300 元。',
      effect: 'fine',
      n: 300,
      bad: true,
    },
    {
      name: '山道维修',
      text: '栈道被冲坏，分摊 100 元维修费。',
      effect: 'fine',
      n: 100,
      bad: true,
    },
    {
      name: '野外扭伤',
      text: '园区车送你去医院，休养一次行动。',
      effect: 'rest',
      n: 15,
      bad: true,
    },
    {
      name: '擅闯育幼区',
      text: '前往隔离所，下次行动接受检查。',
      effect: 'rest',
      n: 30,
      bad: true,
    },
    {
      bagId: 'lost-camera',
      name: '失物招领',
      text: '找回游客遗落的相机，收到 240 元酬谢。',
      effect: 'cash',
      n: 240,
    },
  ],
};
export const BAG_EVENTS = new Map(
  Object.values(EVENTS)
    .flat()
    .filter((e) => e.bagId)
    .map((e) => [e.bagId, e]),
);
// Park-themed names for the upstream item cards; the rules and prices are unchanged.
export const CARD_NAMES = {
  block: '施工围栏',
  turn: '掉头卡',
  steal: '收购函',
  recover: '野果能量包',
  demolish: '迁建通知',
  build: '园区工程队',
  ward: '巡护护盾',
  swap: '换位卡',
};
export const money = (n) => '¥' + Math.round(n).toLocaleString('en-US');
