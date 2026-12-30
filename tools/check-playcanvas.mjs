// Headless check of the PlayCanvas offline entry (game/playcanvas.html):
// local static server, zero console.error/pageerror/external requests,
// sim state advances, screenshot non-black, and all three modes load
// with key response (ai-vs-ai auto-play; vs-ai P1 KeyD moves right;
// local P1 KeyD right + P2 ArrowLeft left). Evidence:
// logs/playcanvas-check.json + logs/playcanvas-entry.png
// Requires Chromium: npx playwright install chromium
import { chromium } from '@playwright/test';
import { createHash } from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.md': 'text/plain', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  const file = path.normalize(path.join(root, rel));
  if (!(file === root || file.startsWith(root + path.sep)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const EXPECTED_PC_SHA256 = '15b1bfec99ac8d0387e2becb68f18446ac9a99dcb16dcd8321c64d109e62eafd';
const vendorPcPath = path.join(root, 'vendor/playcanvas.min.js');
const actualPcSha256 = fs.existsSync(vendorPcPath)
  ? createHash('sha256').update(fs.readFileSync(vendorPcPath)).digest('hex')
  : null;
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});

async function runMode(mode, keys, { screenshot = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const consoleErrors = [], pageErrors = [], external = [], failed = [];
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', e => pageErrors.push(String(e)));
  page.on('request', r => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`)
    && !r.url().startsWith('data:')) external.push(r.url()); });
  page.on('requestfailed', r => failed.push(r.url()));
  await page.goto(`http://127.0.0.1:${port}/game/playcanvas.html?seed=42&mode=${mode}`,
    { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction(() => window.__GRID_DUEL_PC__ && window.__GRID_DUEL_PC__.state.tick > 5,
    null, { timeout: 20000 });
  const pageMode = await page.evaluate(() => window.__GRID_DUEL_PC__.mode);
  const before = await page.evaluate(() => window.__GRID_DUEL_PC__.snapshot());
  for (const k of keys) await page.keyboard.down(k);
  await page.waitForTimeout(keys.length ? 700 : 3000);
  for (const k of keys) await page.keyboard.up(k);
  const after = await page.evaluate(() => window.__GRID_DUEL_PC__.snapshot());
  const pcVersion = await page.evaluate(() => window.__GRID_DUEL_PC__.pcVersion);
  let shotStats = null;
  if (screenshot) {
    await page.screenshot({ path: path.join(root, 'logs/playcanvas-entry.png') });
    shotStats = await page.evaluate(async () => {
      const img = new Image();
      await new Promise((res, rej) => { img.onload = res; img.onerror = rej;
        img.src = '/logs/playcanvas-entry.png'; });
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      let sum = 0, bright = 0, n = 0;
      for (let i = 0; i < d.length; i += 16) {
        const l = (d[i] + d[i + 1] + d[i + 2]) / 3; sum += l; if (l > 40) bright++; n++;
      }
      return { width: img.width, height: img.height, meanLuma: +(sum / n).toFixed(2),
        brightRatio: +(bright / n).toFixed(4) };
    });
  }
  await page.close();
  return { mode, pageMode, keys, pcVersion, before, after,
    consoleErrors, pageErrors, external, failed, shotStats };
}

// Spawns: P1 [0,4], P2 [8,4]. Holding KeyD must move P1 right (x up);
// in local mode ArrowLeft must also move P2 left (x down).
const modes = {
  'ai-vs-ai': await runMode('ai-vs-ai', [], { screenshot: true }),
  'vs-ai': await runMode('vs-ai', ['KeyD']),
  'local': await runMode('local', ['KeyD', 'ArrowLeft']),
};
const ai = modes['ai-vs-ai'], vs = modes['vs-ai'], local = modes['local'];
const allClean = m => m.consoleErrors.length === 0 && m.pageErrors.length === 0
  && m.external.length === 0 && m.failed.length === 0 && m.pageMode === m.mode;
const checks = {
  pcVersion: ai.pcVersion,
  vendorSha256Match: actualPcSha256 === EXPECTED_PC_SHA256,
  zeroConsoleErrors: Object.values(modes).every(m => m.consoleErrors.length === 0),
  zeroPageErrors: Object.values(modes).every(m => m.pageErrors.length === 0),
  zeroExternalRequests: Object.values(modes).every(m => m.external.length === 0),
  zeroFailedRequests: Object.values(modes).every(m => m.failed.length === 0),
  simAdvances: ai.after.tick > ai.before.tick + 60,
  territoryClaimed: ai.after.score[0] + ai.after.score[1] > 0,
  screenshotNonBlack: ai.shotStats.meanLuma > 5 && ai.shotStats.brightRatio > 0.05,
  vsAiLoadsClean: allClean(vs) && vs.after.tick > vs.before.tick,
  vsAiKeyResponse: vs.after.positions[0][0] > vs.before.positions[0][0],
  localLoadsClean: allClean(local) && local.after.tick > local.before.tick,
  localKeyResponse: local.after.positions[0][0] > local.before.positions[0][0]
    && local.after.positions[1][0] < local.before.positions[1][0],
};
const pass = Object.values(checks).every(v => v === true || typeof v === 'string');
const evidence = { url: 'game/playcanvas.html?seed=42&mode=<ai-vs-ai|vs-ai|local> (local server)',
  engine: 'PlayCanvas vendored vendor/playcanvas.min.js',
  modes, screenshot: 'logs/playcanvas-entry.png', checks, pass };
fs.writeFileSync(path.join(root, 'logs/playcanvas-check.json'),
  JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({ pcVersion: ai.pcVersion,
  aiVsAi: { beforeTick: ai.before.tick, afterTick: ai.after.tick, score: ai.after.score },
  vsAi: { keys: vs.keys, p1Before: vs.before.positions[0], p1After: vs.after.positions[0] },
  local: { keys: local.keys, before: local.before.positions, after: local.after.positions },
  shotStats: ai.shotStats, checks, pass }, null, 2));
await browser.close();
server.close();
process.exit(pass ? 0 : 1);
