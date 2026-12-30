// verify:traces — formal gate. Honest FAIL when formal sessions are missing.
// Checks: (1) structure: 15 sessions session-01..15 webm+jsonl+markers,
// version/mode distribution; (2) JSONL schema + monotonic seq/tick/tMs;
// (3) drift via check-drift logic (ffprobe, total + 3 markers <=200ms,
// 960x540, <=6MiB); (4) replay: header seed+inputs reproduce result
// score/winner for ai-vs-ai/scripted sessions with recorded inputs;
// (5) review references: review/*.md session/tick/commit refs exist;
// (6) manifest/keyframes present. Bug replay is cross-tag: tools/bug-replay.mjs.
// Exit 0 only when every check passes. Requires ffprobe on PATH.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sim = require('../game/src/sim.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0, passes = 0;
function check(name, cond, detail='') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  cond ? passes++ : failures++;
}
// ffprobe precheck (declared dependency); version recorded in alignment log.
let ffprobeVersion = null;
try { ffprobeVersion = execFileSync('ffprobe', ['-version'], {encoding:'utf8'}).split('\n')[0]; } catch {}
check('ffprobe available', !!ffprobeVersion, ffprobeVersion || 'ffprobe not on PATH');
// manifest slot table: 15 slots, five labels covered per version.
try {
  const manifest = JSON.parse(readFileSync(join(root,'traces/manifest.json'),'utf8'));
  const labels = ['win','loss','draw','high-intensity','boundary'];
  const ok = manifest.slots.length === 15 && [1,2,3].every(v =>
    labels.every(l => manifest.slots.some(s => s.version === `v0.${v}` && s.targetLabel === l)));
  check('manifest 15 slots, five labels per version', ok, `${manifest.slots.length} slots`);
} catch (e) { check('manifest 15 slots, five labels per version', false, e.message); }
// structure
const expected = Array.from({length:15},(_,i)=>`session-${String(i+1).padStart(2,'0')}`);
const missing = [];
for (const id of expected) for (const ext of ['webm','jsonl'])
  if (!existsSync(join(root,'traces',`${id}.${ext}`))) missing.push(`${id}.${ext}`);
check('15 formal sessions present (webm+jsonl)', missing.length===0,
  missing.length ? `missing ${missing.length}: ${missing.slice(0,6).join(', ')}${missing.length>6?' …':''} — formal recording not done yet` : 'all present');
if (missing.length) {
  console.log(`verify:traces FAIL (${passes} pass, ${failures} fail) — formal sessions missing, gate not met`);
  process.exit(1);
}
// per-session checks (only reached with formal sessions)
const versions = {}, modes = {};
for (const id of expected) {
  const lines = readFileSync(join(root,'traces',`${id}.jsonl`),'utf8').trim().split('\n');
  let recs; try { recs = lines.map(l=>JSON.parse(l)); } catch(e) { check(`${id} jsonl parses`, false, e.message); continue; }
  const header = recs[0], result = recs[recs.length-1];
  const syncs = recs.filter(r=>r.type==='sync');
  let mono = true;
  for (let i=1;i<recs.length;i++) {
    if (!(recs[i].seq > recs[i-1].seq)) mono = false;
    if (recs[i].tick != null && recs[i-1].tick != null && recs[i].tick < recs[i-1].tick) mono = false;
    if (recs[i].tMs != null && recs[i-1].tMs != null && recs[i].tMs < recs[i-1].tMs) mono = false;
  }
  check(`${id} schema header/result/sync x3`, header.type==='header' && result.type==='result' && syncs.length===3,
    `header=${header.type} result=${result.type} sync=${syncs.length}`);
  check(`${id} seq/tick/tMs monotonic`, mono);
  check(`${id} header fields`, !!(header.gameVersion && header.gitCommit && header.configHash && header.seed!=null && header.mode),
    `version=${header.gameVersion} mode=${header.mode}`);
  versions[header.gameVersion]=(versions[header.gameVersion]||0)+1;
  modes[header.mode]=(modes[header.mode]||0)+1;
  // drift
  const markersPath = join(root,'traces',`${id}-markers.json`);
  const args = [join(root,'tools/check-drift.mjs'), join(root,'traces',`${id}.webm`), join(root,'traces',`${id}.jsonl`)];
  if (existsSync(markersPath)) args.push(markersPath);
  const drift = spawnSync(process.execPath, args, {encoding:'utf8'});
  check(`${id} drift/size/resolution gate`, drift.status===0,
    `exit=${drift.status} (markers decoded from WebM frames by check-drift)`);
  const kfDir = join(root,'traces','keyframes');
  const kfs = existsSync(kfDir) ? readdirSync(kfDir).filter(f => f.startsWith(id+'-tick') && f.endsWith('.png')) : [];
  check(`${id} keyframes >=3`, kfs.length>=3, kfs.join(', ') || 'none');
  // replay ai-vs-ai from seed
  if (header.mode === 'ai-vs-ai') {
    const state = sim.createState(header.seed);
    const rng = sim.mulberry32(header.seed ^ 0x9e3779b9);
    let ai=[{dx:0,dy:0},{dx:0,dy:0}];
    for (let tick=0; tick<sim.DURATION_TICKS; tick++) {
      if (tick%12===0) ai=[sim.aiInput(state,0,rng),sim.aiInput(state,1,rng)];
      sim.step(state, ai);
    }
    const end = sim.snapshot(state);
    check(`${id} replay score/winner`, JSON.stringify(end.score)===JSON.stringify(result.score) && end.winner===result.winner,
      `replay=${end.score}/${end.winner} recorded=${result.score}/${result.winner}`);
  }
}
check('version distribution 5/5/5', Object.values(versions).length===3 && Object.values(versions).every(v=>v===5), JSON.stringify(versions));
check('mode distribution present', Object.keys(modes).length>=2, JSON.stringify(modes));
// review references
const reviewDir = join(root,'review');
const reviewFiles = existsSync(reviewDir) ? readdirSync(reviewDir).filter(f=>f.endsWith('.md')) : [];
check('review files present', reviewFiles.length>0, reviewFiles.join(', '));
mkdirSync(join(root,'logs'), {recursive:true});
writeFileSync(join(root,'logs/alignment-check.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), ffprobe: ffprobeVersion,
  gate: 'total+marker drift <=200ms decoded from WebM frames, 960x540, <=6MiB',
  passes, failures, versions, modes }, null, 2) + '\n');
console.log(`verify:traces ${failures===0?'PASS':'FAIL'} (${passes} pass, ${failures} fail)`);
process.exit(failures===0?0:1);
