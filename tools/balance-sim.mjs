// Character balance check: all-AI games over every N-of-9 line-up,
// each line-up rotated through the seats. Prints win rate and mean final worth.
// skill = mean cash a character's own skill brought in over a game (p.stats.skillIncome).
// Usage: node tools/balance-sim.mjs [seedsPerSeating=2] [rounds=30] [seats=4]
// Try values without editing code: TUNE='{"naidanEvery":8,"riceFloor":150}' node tools/balance-sim.mjs
import { ParkGame, BALANCE } from '../jurassic/game.js';
import { BADGE_VALUES } from '../jurassic/badges.js';
import { AFFINITY_THRESHOLDS, TRAILS, affinityTier } from '../jurassic/expeditions.js';
import { ORDER, CAST } from '../jurassic/park.js';
import { TALENT_VALUES } from '../dist/talents.js?v=16'; // same module instance as the engine

for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}')))
  Object.assign(k in BALANCE ? BALANCE : k in BADGE_VALUES ? BADGE_VALUES : TALENT_VALUES, { [k]: v });

const seeds = +(process.argv[2] || 2),
  rounds = +(process.argv[3] || 30),
  seats = +(process.argv[4] || 4);
if (![seeds, rounds, seats].every((n) => Number.isSafeInteger(n) && n > 0) || seats < 2 || seats > 6)
  throw Error('Expected positive seeds and rounds and 2–6 seats');
const stat = Object.fromEntries(
  ORDER.map((c) => [
    c,
    { games: 0, wins: 0, worth: 0, rank: 0, broke: 0, skill: 0, badges: 0, badgeUses: 0 },
  ]),
);
const combos = [];
const pick = (start, acc) => {
  if (acc.length === seats) return combos.push(acc);
  for (let i = start; i < ORDER.length; i++) pick(i + 1, [...acc, ORDER[i]]);
};
pick(0, []);
let n = 0,
  decisions = 0,
  branches = 0,
  meetings = 0;
// Cumulative counts per trail, including players who later switched titles.
const titles = TRAILS.map(() => 0),
  tierTwoOrHigher = TRAILS.map(() => 0),
  mastery = TRAILS.map(() => 0);
// Count each seat once per threshold, even if several companions reach it.
const seatsReached = AFFINITY_THRESHOLDS.map(() => 0);
const firstTitleRounds = [];
for (const combo of combos)
  for (let r = 0; r < seats; r++)
    for (let k = 0; k < seeds; k++) {
      const characters = [...combo.slice(r), ...combo.slice(0, r)];
      const seed = 1000 + n++ * 7919;
      const g = ParkGame.start({ characters, humans: [], rounds, seed });
      const first = new Set();
      let steps = 0;
      while (g.s.phase !== 'finished') {
        const { phase, round } = g.s, player = g.player;
        if (++steps > 40000 || !g.aiMove())
          throw Error(
            `Simulator stopped on seed ${seed} (${characters}), round ${g.s.round}, phase ${phase}`,
          );
        if (phase === 'branch') branches++;
        if (phase === 'encounter') meetings++;
        if (!first.has(player.id) && player.affinity.some(affinityTier)) {
          first.add(player.id);
          firstTitleRounds.push(round);
        }
      }
      decisions += steps;
      const ranked = g.ranking();
      ranked.forEach((p, i) => {
        const best = affinityTier(Math.max(...p.affinity));
        for (let j = 0; j < best; j++) seatsReached[j]++;
        if (!Number.isFinite(g.worth(p))) throw Error(`Invalid final worth on seed ${seed}, seat ${p.id}`);
        for (const [j, value] of p.affinity.entries()) {
          const tier = affinityTier(value);
          if (tier >= 1) titles[j]++;
          if (tier >= 2) tierTwoOrHigher[j]++;
          if (tier === AFFINITY_THRESHOLDS.length) mastery[j]++;
        }
        const s = stat[p.character];
        s.games++;
        s.badges += p.badgeRound ? 1 : 0;
        s.badgeUses += p.badgeUses;
        s.worth += g.worth(p);
        s.skill += p.stats?.skillIncome || 0;
        s.rank += i + 1;
        if (!p.alive) s.broke++;
        if (i === 0) s.wins++;
      });
    }
console.log(`${n} games, ${rounds} rounds, ${seats} players (fair win rate ${(100 / seats).toFixed(1)}%)`);
console.log({ decisions, branches, meetings, thresholds: AFFINITY_THRESHOLDS, titles, tierTwoOrHigher, mastery });
firstTitleRounds.sort((a, b) => a - b);
const mid = firstTitleRounds.length / 2;
console.log({
  seatsPlayed: n * seats,
  seatsReached,
  firstTitleMedian: mid ? (firstTitleRounds[Math.ceil(mid) - 1] + firstTitleRounds[Math.floor(mid)]) / 2 : null,
});
for (const c of [...ORDER].sort((a, b) => stat[b].wins / stat[b].games - stat[a].wins / stat[a].games)) {
  const s = stat[c];
  console.log(
    CAST[c].name.padEnd(10, '　'),
    ('win ' + ((100 * s.wins) / s.games).toFixed(1) + '%').padEnd(11),
    'rank ' + (s.rank / s.games).toFixed(2),
    ' worth ' + Math.round(s.worth / s.games),
    ' broke ' + ((100 * s.broke) / s.games).toFixed(1) + '%',
    ' skill ' + Math.round(s.skill / s.games),
    ' badge ' + ((100 * s.badges) / s.games).toFixed(1) + '% / ' + (s.badgeUses / s.games).toFixed(2),
  );
}
