// verify:traces — formal gate. Honest FAIL when formal sessions are missing.
// Checks: (1) structure: 15 sessions session-01..15 webm+jsonl,
// version/mode distribution; (2) JSONL schema + monotonic seq/tick/tMs;
// (3) drift via check-drift logic (ffprobe, total + 3 markers <=200ms,
// 960x540, <=6MiB); (4) replay: header seed+inputs reproduce result
// score/winner for ai-vs-ai/scripted sessions with recorded inputs;
// (5) review references: review/*.md session/tick/commit refs exist;
// (6) manifest/keyframes present. Bug replay is cross-tag: tools/bug-replay.mjs.
// Exit 0 only when every check passes. Requires ffmpeg + ffprobe on
// PATH (check-drift decodes marker frames with ffmpeg, probes with
// ffprobe). `npm run verify:traces` then runs tools/bug-checks.mjs
// (dual bug assertions across tags) chained in package.json.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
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
let ffprobeVersion = null, ffmpegVersion = null;
try { ffprobeVersion = execFileSync('ffprobe', ['-version'], {encoding:'utf8'}).split('\n')[0]; } catch {}
try { ffmpegVersion = execFileSync('ffmpeg', ['-version'], {encoding:'utf8'}).split('\n')[0]; } catch {}
check('ffmpeg+ffprobe available', !!ffprobeVersion && !!ffmpegVersion,
  [ffmpegVersion, ffprobeVersion].filter(Boolean).join(' | ') || 'ffmpeg/ffprobe not on PATH');
// manifest slot table: 15 slots, five targetLabel slots per version
// (targetLabel is the coverage slot; actualLabel may differ, see manifest).
try {
  const manifest = JSON.parse(readFileSync(join(root,'traces/manifest.json'),'utf8'));
  const labels = ['win','loss','draw','high-intensity','boundary'];
  const ok = manifest.slots.length === 15 && [1,2,3].every(v =>
    labels.every(l => manifest.slots.some(s => s.version === `v0.${v}` && s.targetLabel === l)));
  check('manifest 15 slots, five targetLabel slots per version', ok, `${manifest.slots.length} slots`);
} catch (e) { check('manifest 15 slots, five targetLabel slots per version', false, e.message); }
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
const taggedSims = {};
function loadTaggedSim(tag) {
  if (tag in taggedSims) return taggedSims[tag];
  try {
    const tmp = mkdtempSync(join(tmpdir(), 'grid-duel-verify-'));
    const tar = execFileSync('git', ['archive', tag], { cwd: root, maxBuffer: 256*1024*1024 });
    execFileSync('tar', ['-x', '-C', tmp], { input: tar });
    taggedSims[tag] = require(join(tmp, 'game/src/sim.js'));
    rmSync(tmp, { recursive: true, force: true });
  } catch { taggedSims[tag] = null; }
  return taggedSims[tag];
}
// per-session checks (only reached with formal sessions)
const versions = {}, modes = {};
const sessionDetails = [];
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
  const args = [join(root,'tools/check-drift.mjs'), join(root,'traces',`${id}.webm`), join(root,'traces',`${id}.jsonl`)];
  const drift = spawnSync(process.execPath, args, {encoding:'utf8'});
  check(`${id} drift/size/resolution gate`, drift.status===0,
    `exit=${drift.status} (markers decoded from WebM frames by check-drift)`);
  // Per-session alignment detail for logs/alignment-check.json, parsed
  // from check-drift's measured output (decoded marker frames), never
  // estimated here.
  let driftDetail = null;
  try { driftDetail = JSON.parse(drift.stdout); } catch {}
  const markerItems = driftDetail?.checks?.markers?.items || null;
  const detail = {
    sessionId: id, version: header.gameVersion, mode: header.mode,
    sizeBytes: statSync(join(root,'traces',`${id}.webm`)).size,
    resolution: driftDetail ? `${driftDetail.checks.resolution.w}x${driftDetail.checks.resolution.h}` : null,
    videoDurationMs: driftDetail?.videoDurationMs ?? null,
    markers: markerItems, // [{marker,jsonlMs,videoMs,driftMs}] x3, relative to match-start
    totalDriftMs: driftDetail?.checks?.totalDrift?.ms ?? null,
    maxDriftMs: markerItems ? Math.max(...markerItems.map(m=>m.driftMs)) : null,
    replayMatch: null,
  };
  sessionDetails.push(detail);
  const kfDir = join(root,'traces','keyframes');
  const kfs = existsSync(kfDir) ? readdirSync(kfDir).filter(f => f.startsWith(id+'-tick') && f.endsWith('.png')) : [];
  check(`${id} keyframes >=3`, kfs.length>=3, kfs.join(', ') || 'none');
  // Replay recorded inputs through the TAGGED sim of the session's own
  // version (cross-version code changes must not invalidate old traces).
  {
    const vsim = loadTaggedSim(header.gameVersion);
    if (!vsim) { detail.replayMatch = false; check(`${id} replay score/winner`, false, `tag ${header.gameVersion} sim unavailable (full clone required)`); }
    else {
      const dirs = { right:{dx:1,dy:0}, left:{dx:-1,dy:0}, down:{dx:0,dy:1}, up:{dx:0,dy:-1}, none:{dx:0,dy:0} };
      const byTick = new Map();
      for (const r of recs) if (r.type==='input') {
        if (!byTick.has(r.tick)) byTick.set(r.tick, [{dx:0,dy:0},{dx:0,dy:0}]);
        byTick.get(r.tick)[r.player] = dirs[r.action] || {dx:0,dy:0};
      }
      const state = vsim.createState(header.seed);
      let ai=[{dx:0,dy:0},{dx:0,dy:0}];
      for (let tick=0; tick<vsim.DURATION_TICKS; tick++) {
        if (byTick.has(tick)) ai = byTick.get(tick);
        vsim.step(state, ai);
      }
      const end = vsim.snapshot(state);
      detail.replayMatch = JSON.stringify(end.score)===JSON.stringify(result.score) && end.winner===result.winner;
      check(`${id} replay score/winner`, detail.replayMatch,
        `replay=${end.score}/${end.winner} recorded=${result.score}/${result.winner} via tag ${header.gameVersion}`);
    }
  }
}
check('version distribution 5/5/5', Object.values(versions).length===3 && Object.values(versions).every(v=>v===5), JSON.stringify(versions));
check('mode distribution present', Object.keys(modes).length>=2, JSON.stringify(modes));
const VENDOR_SHA256 = {
  'vendor/playcanvas.min.js': '15b1bfec99ac8d0387e2becb68f18446ac9a99dcb16dcd8321c64d109e62eafd',
  'vendor/PLAYCANVAS-LICENSE.txt': '42fa51ddd556be151a29f381fb97ee975825dcc454e805ea3ea9c079cca04d34',
};
for (const [relPath, expectedSha] of Object.entries(VENDOR_SHA256)) {
  const absPath = join(root, relPath);
  if (!existsSync(absPath)) {
    check(`vendor ${relPath} sha256`, false, 'missing');
  } else {
    const actualSha = createHash('sha256').update(readFileSync(absPath)).digest('hex');
    check(`vendor ${relPath} sha256`, actualSha === expectedSha,
      actualSha === expectedSha ? `${actualSha.slice(0, 12)} matches LICENSES.md` : `${actualSha} != ${expectedSha}`);
  }
}
// review references (files, bug schema fields, keyframe paths, commit SHAs)
const reviewDir = join(root,'review');
const reviewFiles = existsSync(reviewDir) ? readdirSync(reviewDir).filter(f=>f.endsWith('.md')).sort() : [];
check('review files present', reviewFiles.length>0, reviewFiles.join(', '));
const bugFiles = ['bug-001.md', 'bug-002.md', 'bug-003.md'];
const missingBugFields = [];
for (const bf of bugFiles) {
  const bp = join(reviewDir, bf);
  if (!existsSync(bp)) { missingBugFields.push(`${bf}:missing`); continue; }
  const txt = readFileSync(bp, 'utf8');
  for (const field of ['Version:', 'Full commit:', 'Fix commit:', 'Start tick:', 'Expected', 'Actual']) {
    if (!txt.includes(field)) missingBugFields.push(`${bf}:${field}`);
  }
  const shas = txt.match(/\b[0-9a-f]{40}\b/g) || [];
  if (shas.length < 2) missingBugFields.push(`${bf}:40-char-shas(${shas.length})`);
}
check('review bug reports match schema (fields + 40-char SHAs)', missingBugFields.length === 0,
  missingBugFields.length ? missingBugFields.join(', ') : `${bugFiles.length} bug reports valid`);
const badKfRefs = [];
const badSessionRefs = [];
const badShaRefs = [];
const checkedShas = new Set();
for (const rf of reviewFiles) {
  const txt = readFileSync(join(reviewDir, rf), 'utf8');
  for (const m of txt.matchAll(/traces\/keyframes\/session-\d{2}-tick\d+\.png/g)) {
    if (!existsSync(join(root, m[0]))) badKfRefs.push(`${rf}:${m[0]}`);
  }
  for (const m of txt.matchAll(/\bsession-(\d{2})\b/g)) {
    if (!existsSync(join(root, 'traces', `session-${m[1]}.jsonl`))) badSessionRefs.push(`${rf}:session-${m[1]}`);
  }
  for (const m of txt.matchAll(/\b[0-9a-f]{40}\b/g)) {
    const sha = m[0];
    if (checkedShas.has(sha)) continue;
    checkedShas.add(sha);
    const cat = spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: root });
    if (cat.status !== 0) badShaRefs.push(`${rf}:${sha.slice(0, 12)}`);
  }
}
check('review keyframe/session references exist', badKfRefs.length === 0 && badSessionRefs.length === 0,
  badKfRefs.length || badSessionRefs.length
    ? [...badKfRefs, ...badSessionRefs].join(', ')
    : 'all referenced keyframes and sessions exist');
check('review 40-char commit SHAs resolve in git', badShaRefs.length === 0 && checkedShas.size > 0,
  badShaRefs.length ? badShaRefs.join(', ') : `${checkedShas.size} unique commit SHAs resolved`);
mkdirSync(join(root,'logs'), {recursive:true});
writeFileSync(join(root,'logs/alignment-check.json'), JSON.stringify({
  generatedAt: new Date().toISOString(), ffmpeg: ffmpegVersion, ffprobe: ffprobeVersion,
  gate: 'total+marker drift <=200ms decoded from WebM frames, 960x540, <=6MiB',
  note: 'per-session marker drift measured by tools/check-drift.mjs decoding the white/magenta/cyan sync flashes from the WebM frames (20fps, 50ms resolution), relative to match-start; replayMatch = recorded inputs replayed through the tagged sim reproduce result score/winner',
  passes, failures, versions, modes,
  maxDriftMs: sessionDetails.length ? Math.max(...sessionDetails.map(d=>d.maxDriftMs ?? -1)) : null,
  sessions: sessionDetails }, null, 2) + '\n');
console.log(`verify:traces ${failures===0?'PASS':'FAIL'} (${passes} pass, ${failures} fail)`);
process.exit(failures===0?0:1);
