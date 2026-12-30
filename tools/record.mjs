// Session recorder (Playwright recordVideo, real browser recording).
// Usage: node tools/record.mjs <sessionId> <seed> <mode> <gameVersion> <gitCommit> [outDir] [--playcanvas]
// Default outDir traces/ (formal). Smoke runs pass traces/smoke (gitignored)
// and must never be presented as formal version history.
// Optional --playcanvas records from game/playcanvas.html?record=1 (WebGL).
// Writes <outDir>/<sessionId>.webm + .jsonl, decodes sync markers from the
// video via tools/check-drift.mjs, extracts keyframes to
// <outDir>/keyframes/<sessionId>-tick<tick>.png (start/mid/end neighbourhood).
// Gate (check-drift): markers decoded, total+marker drift <=200ms, <=6MiB.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { extname, join, dirname, relative, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const rawArgs = process.argv.slice(2);
const usePlayCanvas = rawArgs.includes('--playcanvas');
const posArgs = rawArgs.filter(a => a !== '--playcanvas');
const [sessionId, seedArg, mode, gameVersion, gitCommit, outArg] = posArgs;
if (!sessionId || !seedArg || !mode || !gameVersion || !gitCommit) {
  console.error('usage: record.mjs <sessionId> <seed> <mode> <gameVersion> <gitCommit> [outDir] [--playcanvas]');
  process.exit(2);
}
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, outArg || 'traces');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  try {
    let urlPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    if (urlPath === '/') urlPath = '/game/index.html';
    const file = normalize(join(root, urlPath));
    if (!(file === root || file.startsWith(root + sep))) { res.writeHead(403).end('forbidden'); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' }); res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await mkdir(join(outDir, 'raw'), { recursive: true });
await mkdir(join(outDir, 'keyframes'), { recursive: true });
const launchOpts = { args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (process.env.CHROMIUM_PATH) launchOpts.executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(launchOpts);
const context = await browser.newContext({
  viewport: { width: 960, height: 540 },
  recordVideo: { dir: join(outDir, 'raw'), size: { width: 960, height: 540 } },
});
const page = await context.newPage();
const cfgPath = join(root, 'game', 'config', `${gameVersion}.json`);
const configHash = existsSync(cfgPath)
  ? createHash('sha256').update(readFileSync(cfgPath, 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 12)
  : `${gameVersion}-default`;
const relPosix = (p) => relative(root, p).replace(/\\/g, '/');
const q = new URLSearchParams({ seed: seedArg, mode, session: sessionId, version: gameVersion, commit: gitCommit, configHash, autostart: '1' });
if (usePlayCanvas) q.set('record', '1');
const entryPath = usePlayCanvas ? 'game/playcanvas.html' : 'game/index.html';
await page.goto(`http://127.0.0.1:${port}/${entryPath}?${q}`);
if (mode === 'keyboard-agent-vs-ai') {
  // Keyboard-agent (agent on arrow keys, not a human): 4 s edge probe
  // (hold Right into the wall, boundary clamping on camera), then the
  // same deterministic greedy policy as scripted mode, driven through
  // real key events polled from page state.
  const { createRequire } = await import('node:module');
  const simKb = createRequire(import.meta.url)('../game/src/sim.js');
  const allKeys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'];
  let held = null; const t0 = Date.now();
  const timer = setInterval(async () => {
    try {
      let want = 'ArrowRight';
      if (Date.now() - t0 > 4000) {
        const st = await page.evaluate(() => ({
          tick: window.__GRID_DUEL__.state.tick,
          players: window.__GRID_DUEL__.state.players,
          owner: window.__GRID_DUEL__.state.owner,
          ownerAge: window.__GRID_DUEL__.state.ownerAge }));
        const d = simKb.scriptedInput(st, 0);
        want = d.dx > 0 ? 'ArrowRight' : d.dx < 0 ? 'ArrowLeft'
          : d.dy > 0 ? 'ArrowDown' : d.dy < 0 ? 'ArrowUp' : null;
      }
      if (want !== held) {
        for (const k of allKeys) if (k !== want) await page.keyboard.up(k);
        if (want) await page.keyboard.down(want);
        held = want;
      }
    } catch { clearInterval(timer); }
  }, 200);
  page.once('close', () => clearInterval(timer));
}
await page.waitForFunction(() => window.__GRID_DUEL_DONE__ === true, null, { timeout: 120000 });
await page.waitForTimeout(700);
const trace = await page.evaluate(() =>
  (window.__GRID_DUEL_PC__ ? window.__GRID_DUEL_PC__.trace : window.__GRID_DUEL__.trace));
const videoPath = await page.video().path();
await context.close(); await browser.close(); server.close();
const webmPath = join(outDir, `${sessionId}.webm`);
const jsonlPath = join(outDir, `${sessionId}.jsonl`);
await rename(videoPath, webmPath);
await writeFile(jsonlPath, trace.map(r => JSON.stringify(r)).join('\n') + '\n');
// Drift + marker decode from real frames.
const drift = spawnSync(process.execPath, [join(root, 'tools/check-drift.mjs'), webmPath, jsonlPath],
  { encoding: 'utf8' });
process.stdout.write(drift.stdout || ''); process.stderr.write(drift.stderr || '');
let driftJson = null;
try { driftJson = JSON.parse(drift.stdout); } catch { /* reported below */ }
// Keyframes near start/mid/end (offset past the 400ms sync flash).
const keyframes = [];
if (driftJson && driftJson.checks.markersDecoded.pass) {
  const syncs = trace.filter(r => r.type === 'sync');
  const decoded = driftJson.checks.markersDecoded.decoded;
  const spots = [decoded[0].videoMs + 1000, decoded[1].videoMs - 500,
    decoded[2].videoMs - 1000].map(videoMs => ({
      videoMs,
      tick: Math.round((videoMs - decoded[0].videoMs) / 1000 * 60),
    }));
  for (const s of spots) {
    const file = join(outDir, 'keyframes', `${sessionId}-tick${s.tick}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-ss', String(Math.max(0, s.videoMs) / 1000),
      '-i', webmPath, '-frames:v', '1', '-y', file]);
    keyframes.push(file);
  }
}
console.log(JSON.stringify({ ok: drift.status === 0, sessionId, seed: Number(seedArg), mode,
  gameVersion, gitCommit, configHash, records: trace.length,
  webmPath: relPosix(webmPath), jsonlPath: relPosix(jsonlPath),
  keyframes: keyframes.map(relPosix) }, null, 2));
process.exit(drift.status === 0 ? 0 : 1);
