// Dual-assertion bug checks across tagged versions (real code, no switches).
// bug-001 deadlock: v0.1 seed7 frozen=253 / v0.2 seed7 frozen<10, score not 18-18.
// bug-002 swap pass-through: adjacent swap input — v0.1 players pass through
//   each other (positions exchanged, no freeze); v0.2 swap freezes.
// bug-003 scripted baseline hopeless (balance, hard threshold): v0.1 fixed
//   cycle scripted-vs-ai seed119 gap>=60; v0.2 greedy same seed gap<=20.
// Exit 0 only if every assertion holds. Full clone required (tags).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
function loadSim(tag) {
  const tmp = mkdtempSync(join(tmpdir(), 'grid-duel-bug-'));
  try {
    const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256*1024*1024 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    return require(join(tmp, 'game/src/sim.js'));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
function aiGame(sim, seed) {
  const st = sim.createState(seed), rng = sim.mulberry32(seed ^ 0x9e3779b9);
  let ai = [{dx:0,dy:0},{dx:0,dy:0}];
  for (let t = 0; t < sim.DURATION_TICKS; t++) {
    if (t % 12 === 0) ai = [sim.aiInput(st,0,rng), sim.aiInput(st,1,rng)];
    sim.step(st, ai);
  }
  return sim.snapshot(st);
}
const SCRIPT = [{dx:1,dy:0},{dx:1,dy:0},{dx:0,dy:-1},{dx:1,dy:0},{dx:0,dy:1},{dx:1,dy:0},{dx:0,dy:1},{dx:-1,dy:0}];
function scriptedGame(sim, seed, useGreedy) {
  const st = sim.createState(seed), rng = sim.mulberry32(seed ^ 0x9e3779b9);
  let ai = [{dx:0,dy:0},{dx:0,dy:0}];
  for (let t = 0; t < sim.DURATION_TICKS; t++) {
    if (t % 12 === 0) ai = [useGreedy ? sim.scriptedInput(st,0) : SCRIPT[Math.floor(t/12)%SCRIPT.length],
                             sim.aiInput(st,1,rng)];
    sim.step(st, ai);
  }
  return sim.snapshot(st);
}
function swapProbe(sim) {
  const st = sim.createState(1);
  st.players = [{x:4,y:4},{x:5,y:4}];
  sim.step(st, [{dx:1,dy:0},{dx:-1,dy:0}]); // tick 0 is a move tick
  return { positions: st.players.map(p=>[p.x,p.y]), frozen: st.frozen };
}
const v1 = loadSim('v0.1'), v2 = loadSim('v0.2');
const checks = [];
const b1a = aiGame(v1, 7), b1b = aiGame(v2, 7);
checks.push(['bug-001 v0.1 seed7 deadlock frozen=253', b1a.frozen === 253, `frozen=${b1a.frozen} score=${b1a.score}`]);
checks.push(['bug-001 v0.2 seed7 no deadlock', b1b.frozen < 10 && b1b.maxFreezeStreak < 10, `frozen=${b1b.frozen} maxStreak=${b1b.maxFreezeStreak} score=${b1b.score}`]);
const s1 = swapProbe(v1), s2 = swapProbe(v2);
checks.push(['bug-002 v0.1 swap passes through', JSON.stringify(s1.positions)==='[[5,4],[4,4]]' && s1.frozen===0, JSON.stringify(s1)]);
checks.push(['bug-002 v0.2 swap freezes', JSON.stringify(s2.positions)==='[[4,4],[5,4]]' && s2.frozen===1, JSON.stringify(s2)]);
const g1 = scriptedGame(v1, 119, false), g2 = scriptedGame(v2, 119, true);
checks.push(['bug-003 v0.1 scripted gap>=60 (seed119)', g1.score[1]-g1.score[0] >= 60, `score=${g1.score}`]);
checks.push(['bug-003 v0.2 greedy gap<=20 (seed119)', Math.abs(g2.score[1]-g2.score[0]) <= 20, `score=${g2.score}`]);
let fail = 0;
for (const [name, ok, detail] of checks) { console.log(`${ok?'PASS':'FAIL'} ${name} — ${detail}`); if (!ok) fail++; }
console.log(`bug-checks ${fail===0?'PASS':'FAIL'} (${checks.length-fail}/${checks.length})`);
process.exit(fail===0?0:1);
