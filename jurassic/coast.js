import { TRAILS } from './expeditions.js';
import { TILES } from './park.js';

// Only the lots bypassed by this particular inland route are on offer.
// Never include the gateway, the shared exit or an inland tile.
const strips = new Map(
  TRAILS.map(({ gate, exit }) => [
    gate,
    TILES.filter((t) => t.kind === 'property' && t.id > gate && t.id < exit),
  ]),
);

export function validPermits(list) {
  return (
    list === undefined ||
    (Array.isArray(list) &&
      list.length <= strips.size &&
      list.length === new Set(list).size &&
      list.every((gate) => strips.has(gate)))
  );
}

export function covers(player, id) {
  return player.permits.some((gate) => strips.get(gate)?.some((t) => t.id === id));
}

export function grantPermit(player, from, to) {
  if (player.reverse || !strips.has(from) || to !== from + 1 || player.sites.includes(from)) return false;
  player.sites.push(from);
  if (!player.permits.includes(from)) player.permits.push(from);
  return true;
}

// The preview and the actual contract use the same price, cap and owner.
// Re-read the ledger after resolving the landing (auction, debt, etc.).
export function optionsAt(g, gate) {
  const p = g.player;
  const tiles = strips.get(gate) || [];
  return tiles.flatMap((tile) => {
    const o = g.s.ownership[tile.id];
    if (o && (o.player !== p.id || o.mortgaged || o.level >= g.levelCap(tile.id))) return [];
    const price = o ? g.buildPrice(tile) : tile.price;
    return [{ gate, tile, price, level: o ? o.level + 1 : 0, affordable: p.money >= price }];
  });
}

export function permits(g) {
  const p = g.player;
  if (g.s.phase !== 'end' || !p.alive || p.buildsUsed !== 0) return [];
  return p.permits.flatMap((gate) => optionsAt(g, gate));
}
