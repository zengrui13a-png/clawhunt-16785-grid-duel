// Drift check: decode visual sync markers FROM the WebM frames.
// Markers are full-screen flashes: match-start white #ffffff,
// midpoint magenta #ff00ff, match-end cyan #00ffff (game/index.html).
// Frames are extracted at 20 fps, downscaled, and the first frame where
// >70% of pixels match a marker colour is that marker's video time
// (50 ms resolution). Gate: total drift (end-start vs JSONL) <=200ms,
// each marker drift relative to start <=200ms, 960x540, <=6MiB.
// No estimated offsets: if a marker is not decoded, this FAILs.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { isAbsolute, join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
function displayPath(p) {
  const rel = relative(repoRoot, p);
  return (!rel.startsWith('..') && !isAbsolute(rel)) ? rel.replace(/\\/g, '/') : p;
}
const [webm, jsonl] = process.argv.slice(2);
if (!webm || !jsonl) { console.error('usage: check-drift.mjs <webm> <jsonl>'); process.exit(2); }
function ffprobeVersion() {
  try { return execFileSync('ffprobe', ['-version'], { encoding: 'utf8' }).split('\n')[0]; }
  catch { console.error('FAIL ffprobe not on PATH (required dependency)'); process.exit(1); }
}
const ffprobeVer = ffprobeVersion();
const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries',
  'format=duration,size', '-show_entries', 'stream=codec_name,width,height,r_frame_rate',
  '-of', 'json', webm], { encoding: 'utf8' }));
const videoDurationMs = Math.round(parseFloat(probe.format.duration) * 1000);
const records = readFileSync(jsonl, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const syncs = records.filter(r => r.type === 'sync');
if (syncs.length !== 3) { console.error(`FAIL sync markers in jsonl: ${syncs.length} != 3`); process.exit(1); }
// Extract 20fps 96x54 rgb24 frames via ffmpeg pipe.
const W = 96, H = 54, FPS = 20, frameBytes = W * H * 3;
const ff = spawnSync('ffmpeg', ['-v', 'error', '-i', webm, '-vf', `fps=${FPS},scale=${W}:${H}`,
  '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 512 * 1024 * 1024 });
if (ff.error || ff.status !== 0) { console.error('FAIL ffmpeg frame extraction', String(ff.error || ff.stderr).slice(-500)); process.exit(1); }
const buf = ff.stdout;
const nFrames = Math.floor(buf.length / frameBytes);
const COLORS = { 'match-start': [255, 255, 255], 'midpoint': [255, 0, 255], 'match-end': [0, 255, 255] };
function markerFrame(name) {
  const [tr, tg, tb] = COLORS[name];
  for (let f = 0; f < nFrames; f++) {
    let match = 0; const off = f * frameBytes;
    for (let i = 0; i < frameBytes; i += 3) {
      if (Math.abs(buf[off + i] - tr) < 60 && Math.abs(buf[off + i + 1] - tg) < 60 &&
          Math.abs(buf[off + i + 2] - tb) < 60) match++;
    }
    if (match / (W * H) > 0.7) return f;
  }
  return null;
}
const decoded = syncs.map(s => {
  const f = markerFrame(s.marker);
  return { marker: s.marker, jsonlMs: s.tMs, frame: f, videoMs: f === null ? null : Math.round(f * 1000 / FPS) };
});
const allDecoded = decoded.every(d => d.videoMs !== null);
let markerDrift = null, totalDriftMs = null;
if (allDecoded) {
  const v0 = decoded[0].videoMs, j0 = decoded[0].jsonlMs;
  markerDrift = decoded.map(d => ({ marker: d.marker, jsonlMs: d.jsonlMs, videoMs: d.videoMs,
    driftMs: Math.abs((d.videoMs - v0) - (d.jsonlMs - j0)) }));
  totalDriftMs = Math.abs((decoded[2].videoMs - v0) - (decoded[2].jsonlMs - j0));
}
const sizeMiB = statSync(webm).size / 1048576;
const checks = {
  markersDecoded: { pass: allDecoded, decoded },
  totalDrift: { ms: totalDriftMs, gate: 200, pass: totalDriftMs !== null && totalDriftMs <= 200 },
  markers: { source: 'decoded-from-webm-frames', items: markerDrift,
    pass: !!markerDrift && markerDrift.every(m => m.driftMs <= 200) },
  size: { miB: +sizeMiB.toFixed(3), gateMiB: 6, pass: sizeMiB <= 6 },
  resolution: { w: probe.streams[0].width, h: probe.streams[0].height,
    pass: probe.streams[0].width === 960 && probe.streams[0].height === 540 },
};
const out = { webm: displayPath(webm), jsonl: displayPath(jsonl), ffprobe: ffprobeVer, videoDurationMs, checks };
console.log(JSON.stringify(out, null, 2));
const pass = Object.values(checks).every(c => c.pass);
process.exit(pass ? 0 : 1);
