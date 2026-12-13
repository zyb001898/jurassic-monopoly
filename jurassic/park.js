import { CHARACTERS } from '../dist/content.js';
import { TALENTS } from '../dist/talents.js?v=16';
import { COAST_SIZE, ENTRIES, TRAIL_TILES } from './expeditions.js';
import { SPECIES } from './species.js';
export { HERBIVORE_LANDS } from './species.js';

export const CAST = Object.fromEntries(
  CHARACTERS.map((c) => [
    c.id,
    {
      ...c,
      model: c.id,
      skill: TALENTS[c.id].name,
      rules: TALENTS[c.id].text.replaceAll('奶币', '元').replaceAll('野生狗奶', '野果能量包'),
    },
  ]),
);
delete CAST.naiwa;
Object.assign(CAST, {
  frog: {
    name: '奶蛙',
    model: 'naiwa',
    skill: '捧腹大笑',
    rules: '开局自带一次大笑，之后每过一圈再攒一次。交租前可以发动，本笔租金或餐费全免。',
  },
  whale: {
    name: '大肥鱼',
    skill: '敲盆收米',
    rules: '过圈敲盆，每位对手付一份饭钱，超过三人则平摊三份。每份按 170 元和园内最低租金取高，整圈没收租按 1.5 倍。另得 1 股随机股票。',
  },
  dog: {
    name: '刀盾狗',
    skill: '我的刀盾',
    rules: '开局自带一面盾，之后每 5 次出发各得一刀一盾。刀能在翻牌前抢走别人的牌；盾能挡住一次卡牌惩罚，或在交租时挡掉一半租金。',
  },
  penguin: {
    name: '咕咕嘎嘎',
    skill: '过圈奖励骰',
    rules: '每次走过起点，按本回合移动骰的点数之和 × 200 元领奖，最多按 6 点算（1,200 元）；卡牌直达起点时另掷一枚骰子。',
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
  '园区入口 梁龙栖息地 蕨谷营地 巡护驿站 三角龙栖息地 侏罗纪餐厅 副栉龙林 侏罗纪银行 剑龙林地 西索道站 河湾苗圃 暴雨峡口 翼龙栖息地 迅猛龙谷 肿头龙台地 野外医院 琥珀丘 棘龙浅滩 霸王龙栖息地 化石勘探站 食肉牛龙岩 侏罗纪咖啡馆 温泉眼 玄武岩坡 蛇颈龙港 探险补给店 古木工坊 东索道站 甲龙草甸 落石隘口 园区隔离所 足迹滩 鱼龙湾 地质馆 展望岩 沧龙礁'.split(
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
export const LANDMARKS = Object.fromEntries(SPECIES.map((a) => [a.tile, [a.name, a.era + ' · ' + a.group]]));
export const TILES = names.map((name, id) => {
  const tag = specials[id] || 'lot',
    meal = tag === 'diner' || tag === 'cafe',
    group = Math.floor(id / 6);
  const tier = [1, 4, 12, 18].includes(id) ? 3 : (id + group) % 3;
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
    price: meal ? 1200 : [500, 700, 900, 1200][tier],
    baseRent: [100, 150, 210, 300][tier],
    x: x + (endX - x) * t,
    z: z + (endZ - z) * t,
    next: ENTRIES.has(id) ? [(id + 1) % COAST_SIZE, ENTRIES.get(id).id] : [(id + 1) % COAST_SIZE],
    color: ZONE_COLORS[group],
  };
});
export const PLACES = [...TILES, ...TRAIL_TILES];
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
      text: '「河谷园艺」股价上涨 15 元（最高 500 元），并赠送你 1 股。',
      effect: 'market',
      n: 15,
    },
    { name: '野外补给箱', text: '巡护员塞给你一只补给箱，随机获得一张道具卡。', effect: 'item' },
    {
      name: '工程队支援',
      text: '园区工程队顺路帮忙，你等级最低的一块地免费加盖一层；没有可加盖的地则领取 300 元。',
      effect: 'upgrade',
      n: 300,
    },
    { name: '破壳庆典', text: '小恐龙破壳啦！每位对手送你 100 元贺礼，现金不够就给现有的。', effect: 'collect', n: 100 },
    {
      bagId: 'vip-pass',
      name: '贵宾通行证',
      text: '获得一次免租：下一笔租金或餐费直接免单。',
      effect: 'shield',
    },
    { name: '琥珀热卖', text: '琥珀标本卖到断货，「化石工坊」股价上涨 15%，并赠送你 1 股。', effect: 'market', stock: 2, pct: 0.15 },
    { name: '股东纪念日', text: '「翼龙索道」答谢游客，赠送你 2 股。', effect: 'shares', stock: 1, n: 2 },
    { name: '巡护车顺路', text: '搭巡护车直达园区入口，按过圈结算奖励和角色技能。', effect: 'lap' },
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
    { name: '设施年检', text: '名下每一级建筑缴纳 40 元年检维修费，没有建筑则免缴。', effect: 'repair', n: 40, bad: true },
    { name: '小翼龙抢午餐', text: '午餐被小翼龙叼走，只好去餐车再买一份，花费 150 元。', effect: 'fine', n: 150, bad: true },
    { name: '门票淋湿', text: '一场急雨泡烂了票夹，损失 20 点券。', effect: 'tickets', n: -20, bad: true },
    { name: '恐龙蛋孵化', text: '你照看的恐龙蛋顺利孵化，保育站奖励 200 元和一张巡护护盾。', effect: 'cash', n: 200, card: 'ward' },
    { name: '旅游旺季', text: '游客爆满，你名下每块地产各得 60 元客流奖励。', effect: 'season', n: 60 },
    { name: '火山灰警报', text: '火山灰飘向潟湖，船班停航，「古海航运」股价下跌 15%；船公司送你 1 股压惊，可以等它回涨。', effect: 'market', stock: 3, pct: -0.15 },
    { name: '补给车直通', text: '探险补给店的补给车正好路过，直达补给店并获得 20 点券，可以马上挑选道具或交通工具。', effect: 'shopTrip', n: 20 },
  ],
};
// 园区突发事件：每轮开盘有一定概率触发，影响所有游客。
export const PARK_EVENTS = [
  { id: 'meteor', name: '流星雨之夜', text: '流星划过河谷，本轮每位游客在自己回合开始时先翻一张命运卡。' },
  { id: 'sunspot', name: '太阳黑子活跃', text: '日照充足、植物疯长：所有草食恐龙领地，主人每块各得 150 元。', n: 150 },
  { id: 'migration', name: '翼龙迁徙季', text: '翼龙成群飞过峡谷：翼龙栖息地的主人得 300 元，「翼龙索道」股价上涨 10%。', n: 300 },
  { id: 'rexnight', name: '霸王龙夜游团', text: '夜游团场场爆满：霸王龙栖息地的主人得 300 元，「化石工坊」股价上涨 8%。', n: 300 },
  { id: 'rush', name: '游客高峰周', text: '本轮所有地产租金和餐费上涨 50%。' },
  { id: 'anniversary', name: '园区周年庆', text: '每位游客领取 200 元和 10 点券。', n: 200 },
  { id: 'storm', name: '暴雨冲刷', text: '每位游客按名下建筑每级 30 元缴纳维修费，现金不够就付光为止，不会因此欠款。', n: 30 },
  { id: 'airdrop', name: '补给空投', text: '巡护直升机空投补给，每位游客获得一张随机道具卡。' },
  { id: 'craze', name: '恐龙纪录片热播', text: '园区成了热门话题，六支股票全部上涨 10%。' },
  { id: 'audit', name: '园区稽查', text: '稽查组清点账目：净资产最高的游客补缴 200 元或净资产的 3%（取高者），并列时都要缴；现金不够就付光为止，不会因此欠款。', n: 200 },
];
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
// Park names for the upstream vehicles (prices and dice counts unchanged).
export const VEHICLE_NAMES = ['步行', '探险自行车', '丛林吉普'];
export const money = (n) => '¥' + (Math.round(n) || 0).toLocaleString('en-US'); // 避免显示 ¥-0
