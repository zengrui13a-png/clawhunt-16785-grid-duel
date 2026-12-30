// Cross-tag bug replay without polluting the working tree.
// Usage: node tools/bug-replay.mjs <gitTag> <seed>
// Exports the tag with `git archive` into a temp dir, runs that version's
// sim AI-vs-AI headlessly, prints freeze stats, and always cleans up
// (finally). Never `git checkout` in place. Requires a full clone:
// shallow clones / ZIP downloads have no tags and get a clear message.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const [tag, seedArg] = process.argv.slice(2);
if (!tag) { console.error('usage: bug-replay.mjs <gitTag> [seed]'); process.exit(2); }
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
function git(args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); }
let shallow = 'unknown';
try { shallow = git(['rev-parse', '--is-shallow-repository']); } catch { /* not a repo */ }
if (shallow === 'true') {
  console.error('FAIL shallow clone: cross-tag replay needs a full `git clone` (tags + history).');
  process.exit(1);
}
try { git(['rev-parse', '--verify', `refs/tags/${tag}`]); }
catch {
  console.error(`FAIL tag ${tag} not found. Full clone required (ZIP download has no tags); ` +
    'available tags: ' + (() => { try { return git(['tag', '--list']) || '(none)'; } catch { return '(not a git repo)'; } })());
  process.exit(1);
}
const tmp = mkdtempSync(join(tmpdir(), 'grid-duel-replay-'));
try {
  const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', tmp], { input: tar });
  const require = createRequire(import.meta.url);
  const sim = require(join(tmp, 'game/src/sim.js'));
  const seed = (seedArg !== undefined && /^-?\d+$/.test(seedArg)) ? (Number(seedArg) >>> 0) : 7;
  const st = sim.createState(seed);
  const rng = sim.mulberry32(seed ^ 0x9e3779b9);
  let ai = [{ dx: 0, dy: 0 }, { dx: 0, dy: 0 }];
  for (let t = 0; t < sim.DURATION_TICKS; t++) {
    if (t % 12 === 0) ai = [sim.aiInput(st, 0, rng), sim.aiInput(st, 1, rng)];
    sim.step(st, ai);
  }
  console.log(JSON.stringify({ tag, seed, ...sim.snapshot(st) }, null, 2));
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
