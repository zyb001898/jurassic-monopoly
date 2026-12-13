// Character balance check: all-AI 4-player games over every 4-of-9 line-up,
// each line-up rotated through the seats. Prints win rate and mean final worth.
// skill = mean cash a character's own skill brought in over a game (p.stats.skillIncome).
// Usage: node tools/balance-sim.mjs [seedsPerSeating=2] [rounds=30]
// Try values without editing code: TUNE='{"naidanEvery":8,"riceFloor":150}' node tools/balance-sim.mjs
import { ParkGame, BALANCE } from '../jurassic/game.js';
import { ORDER, CAST } from '../jurassic/park.js';
import { TALENT_VALUES } from '../dist/talents.js?v=16'; // same module instance as the engine

for (const [k, v] of Object.entries(JSON.parse(process.env.TUNE || '{}')))
  Object.assign(k in BALANCE ? BALANCE : TALENT_VALUES, { [k]: v });

const seeds = +(process.argv[2] || 2),
  rounds = +(process.argv[3] || 30);
const stat = Object.fromEntries(ORDER.map((c) => [c, { games: 0, wins: 0, worth: 0, rank: 0, broke: 0, skill: 0 }]));
const combos = [];
const pick = (start, acc) => {
  if (acc.length === 4) return combos.push(acc);
  for (let i = start; i < ORDER.length; i++) pick(i + 1, [...acc, ORDER[i]]);
};
pick(0, []);
let n = 0, decisions = 0, branches = 0, meetings = 0;
const titles = [0, 0, 0, 0], mastery = [0, 0, 0, 0];
for (const combo of combos)
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < seeds; k++) {
      const characters = [...combo.slice(r), ...combo.slice(0, r)];
      const seed = 1000 + n++ * 7919;
      const g = ParkGame.start({ characters, humans: [], rounds, seed });
      let steps = 0;
      while (g.s.phase !== 'finished') {
        const phase = g.s.phase;
        if (++steps > 40000 || !g.aiMove())
          throw Error(`Simulator stopped on seed ${seed} (${characters}), round ${g.s.round}, phase ${phase}`);
        if (phase === 'branch') branches++;
        if (phase === 'encounter') meetings++;
      }
      decisions += steps;
      const ranked = g.ranking();
      ranked.forEach((p, i) => {
        if (!Number.isFinite(g.worth(p))) throw Error(`Invalid final worth on seed ${seed}, seat ${p.id}`);
        for (const [j, value] of p.affinity.entries()) {
          if (value >= 3) titles[j]++;
          if (value === 6) mastery[j]++;
        }
        const s = stat[p.character];
        s.games++;
        s.worth += g.worth(p);
        s.skill += p.stats?.skillIncome || 0;
        s.rank += i + 1;
        if (!p.alive) s.broke++;
        if (i === 0) s.wins++;
      });
    }
console.log(`${n} games, ${rounds} rounds, 4 players (fair win rate 25%)`);
console.log({ decisions, branches, meetings, titles, mastery });
for (const c of [...ORDER].sort((a, b) => stat[b].wins / stat[b].games - stat[a].wins / stat[a].games)) {
  const s = stat[c];
  console.log(
    CAST[c].name.padEnd(10, '　'),
    ('win ' + ((100 * s.wins) / s.games).toFixed(1) + '%').padEnd(11),
    'rank ' + (s.rank / s.games).toFixed(2),
    ' worth ' + Math.round(s.worth / s.games),
    ' broke ' + ((100 * s.broke) / s.games).toFixed(1) + '%',
    ' skill ' + Math.round(s.skill / s.games),
  );
}
