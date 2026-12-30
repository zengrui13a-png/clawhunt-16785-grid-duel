// Freeze statistics: AI-vs-AI 45s per seed, same driver as make-synthetic
// (shared rng seeded seed^0x9e3779b9, AI decision every 12 ticks).
// frozen unit: one frozen move-step (move attempts happen every 10 ticks,
// so 1 frozen = 10 ticks = 1/6 s of no movement).
// Long-freeze episode: >10 consecutive frozen move-steps (>100 ticks, >1.67s).
// Deadlock game: any episode >=100 frozen move-steps (>=1000 ticks, >=16.7s)
// or total frozen >=135 (half of the 270 move-steps in a 45s game).
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sim = require('../game/src/sim.js');

const label = process.argv[2] || 'after';
const seeds = [42, 7, ...Array.from({ length: 22 }, (_, i) => i + 1).filter(s => s !== 7)];
// 23 seeds total: 42, 7, 1..22 (except 7 dup)
function run(seed) {
  const state = sim.createState(seed);
  const rng = sim.mulberry32(seed ^ 0x9e3779b9);
  let ai = [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }];
  let streak = 0, maxStreak = 0, episodes = 0, longEpisodes = 0;
  for (let tick = 0; tick < sim.DURATION_TICKS; tick++) {
    if (tick % 12 === 0) ai = [sim.aiInput(state, 0, rng), sim.aiInput(state, 1, rng)];
    const before = state.frozen;
    sim.step(state, ai);
    if (state.frozen > before) {
      if (streak === 0) episodes++;
      streak++; if (streak > maxStreak) maxStreak = streak;
    } else if (tick % 10 === 0) {
      if (streak > 10) longEpisodes++;
      streak = 0;
    }
  }
  if (streak > 10) longEpisodes++;
  const end = sim.snapshot(state);
  return {
    seed, score: end.score, winner: end.winner,
    frozen: state.frozen, maxStreak, episodes, longEpisodes,
    escapes: state.escapes || 0,
    deadlock: maxStreak >= 100 || state.frozen >= 135
  };
}
const rows = seeds.map(run);
const summary = {
  label, games: rows.length,
  deadlockGames: rows.filter(r => r.deadlock).length,
  longEpisodeGames: rows.filter(r => r.longEpisodes > 0).length,
  maxFrozen: Math.max(...rows.map(r => r.frozen)),
  maxStreak: Math.max(...rows.map(r => r.maxStreak)),
  meanFrozen: +(rows.reduce((a, r) => a + r.frozen, 0) / rows.length).toFixed(2),
  winners: { p0: rows.filter(r => r.winner === 0).length,
             p1: rows.filter(r => r.winner === 1).length,
             tie: rows.filter(r => r.winner === -1).length },
  scoreRange: [Math.min(...rows.flatMap(r => r.score)), Math.max(...rows.flatMap(r => r.score))]
};
mkdirSync(new URL('../logs', import.meta.url), { recursive: true });
writeFileSync(new URL(`../logs/freeze-stats-${label}.json`, import.meta.url),
  JSON.stringify({ summary, rows }, null, 2));
console.log('| seed | score | winner | frozen | maxStreak | episodes | longEp | escapes | deadlock |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (const r of rows)
  console.log(`| ${r.seed} | ${r.score.join('-')} | ${r.winner === -1 ? 'tie' : 'P' + (r.winner + 1)} | ${r.frozen} | ${r.maxStreak} | ${r.episodes} | ${r.longEpisodes} | ${r.escapes} | ${r.deadlock ? 'YES' : 'no'} |`);
console.log(JSON.stringify(summary));
