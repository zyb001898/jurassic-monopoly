import { RULES } from '../dist/rules-config.js';
import { MAX_AFFINITY, affinityTier } from './expeditions.js';
import { gainAffinity } from './visitors.js';
import { money } from './park.js';

export const SKULL_CASH = 1500, SKULL_POINTS = 4;
const prizes = {
  stone: { name: '普通矿石', weight: 25, cash: 200 },
  plant: { name: '远古植物化石', weight: 25, cash: 350 },
  tooth: { name: '恐龙牙齿', weight: 20 },
  amber: { name: '远古琥珀', weight: 15 },
  egg: { name: '完整恐龙蛋', weight: 10, cash: 800 },
  skull: { name: '霸王龙头骨', weight: 5 },
};

function find(g) {
  let roll = g.int(100);
  for (const [id, item] of Object.entries(prizes)) {
    roll -= item.weight;
    if (roll < 0) return id;
  }
  throw Error('勘探奖励概率未覆盖所有结果');
}
export function startExcavation(g) {
  // Draw on arrival, before any choice. The same unopened rocks survive a reload.
  const rocks = Array.from({ length: 3 }, () => find(g));
  g.s.excavation = { rocks, rock: null, prize: null, stock: null };
  g.s.phase = 'excavation';
  g.log(g.char().name + '抵达地质馆，可以选择一块岩石勘探。');
}
export function validExcavation(s) {
  const x = s.excavation;
  if (s.phase !== 'excavation') return x == null;
  const p = s.players[s.current];
  if (!p.alive || p.pos !== 33 || !Array.isArray(x?.rocks) || x.rocks.length !== 3 ||
      !x.rocks.every(k => typeof k === 'string' && Object.hasOwn(prizes, k))) return false;
  if (x.rock === null) return x.prize === null && x.stock === null;
  if (!Number.isInteger(x.rock) || x.rock < 0 || x.rock > 2 || x.prize !== x.rocks[x.rock]) return false;
  return x.prize === 'amber' ? Number.isInteger(x.stock) && !!s.market[x.stock] : x.stock === null;
}

export function prizeDetail(g) {
  const { prize, stock } = g.s.excavation;
  if (!prize) return '';
  if (prize === 'skull') return '出售给收藏家，或捐给研究所';
  if (prize === 'amber') return g.s.market[stock].name + ' × 2 股';
  if (prize === 'tooth') return g.player.cards.length >= RULES.handLimit
    ? '卡包已满，折为 ' + money(RULES.cardOverflowCash) : '随机道具卡 × 1';
  return '现金 ' + money(prizes[prize].cash);
}
export function dig(g, choice) {
  const s = g.s, x = s.excavation, p = g.player;
  if (s.phase !== 'excavation' || !x || s.handoff) return false;
  if (x.rock === null) {
    if (![0, 1, 2].includes(choice)) return false;
    x.rock = choice;
    x.prize = x.rocks[choice];
    if (x.prize === 'amber') x.stock = g.int(s.market.length);
    g.log(g.char().name + '敲开第 ' + (choice + 1) + ' 块岩石，发现了' + prizes[x.prize].name + '。');
    return true;
  }
  const reward = prizes[x.prize];
  if (x.prize === 'skull') {
    if (choice === 'donate' && p.affinity[2] < MAX_AFFINITY) {
      const note = gainAffinity(g, 2, SKULL_POINTS);
      g.log(g.char().name + '向研究所捐赠霸王龙头骨，霸王龙' + note);
    } else if (choice === 'sell') g.income(p, SKULL_CASH, '出售霸王龙头骨');
    else return false;
  } else {
    if (choice !== 'done') return false;
    if (reward.cash) g.income(p, reward.cash, reward.name);
    else if (x.prize === 'tooth') g.giveCard(p);
    else if (x.prize === 'amber') {
      p.stocks[x.stock] += 2;
      g.log(g.char().name + '凭远古琥珀获得' + prizeDetail(g) + '。');
    }
  }
  s.excavation = null;
  s.phase = 'end';
  return true;
}

export function autoDig(g, budget) {
  const x = g.s.excavation;
  if (x.rock === null) return dig(g, g.int(3));
  if (x.prize !== 'skull') return dig(g, 'done');
  const points = g.player.affinity[2];
  const upgrade = affinityTier(points + SKULL_POINTS) > affinityTier(points);
  return dig(g, upgrade && g.player.money >= budget.build ? 'donate' : 'sell');
}
