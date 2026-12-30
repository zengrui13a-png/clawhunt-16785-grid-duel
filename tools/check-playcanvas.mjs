// Headless check of the PlayCanvas offline entry (game/playcanvas.html):
// local static server, zero console.error/pageerror/external requests,
// sim state advances, screenshot non-black. Evidence:
// logs/playcanvas-check.json + logs/playcanvas-entry.png
import { chromium } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.md': 'text/plain', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/game/playcanvas.html?seed=42&mode=ai-vs-ai`;

const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
const consoleErrors = [], pageErrors = [], external = [], failed = [];
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', e => pageErrors.push(String(e)));
page.on('request', r => { if (!r.url().startsWith(`http://127.0.0.1:${port}/`)
  && !r.url().startsWith('data:')) external.push(r.url()); });
page.on('requestfailed', r => failed.push(r.url()));

await page.goto(url, { waitUntil: 'load', timeout: 30000 });
await page.waitForFunction(() => window.__GRID_DUEL_PC__ && window.__GRID_DUEL_PC__.state.tick > 5,
  null, { timeout: 20000 });
const before = await page.evaluate(() => window.__GRID_DUEL_PC__.snapshot());
await page.waitForTimeout(3000);
const after = await page.evaluate(() => window.__GRID_DUEL_PC__.snapshot());
const pcVersion = await page.evaluate(() => window.__GRID_DUEL_PC__.pcVersion);
const shot = path.join(root, 'logs/playcanvas-entry.png');
await page.screenshot({ path: shot });
// Non-black check: decode PNG pixels in-page via canvas.
const shotStats = await page.evaluate(async () => {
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
await browser.close();
server.close();

const checks = {
  pcVersion,
  zeroConsoleErrors: consoleErrors.length === 0,
  zeroPageErrors: pageErrors.length === 0,
  zeroExternalRequests: external.length === 0,
  zeroFailedRequests: failed.length === 0,
  simAdvances: after.tick > before.tick + 60,
  territoryClaimed: after.score[0] + after.score[1] > 0,
  screenshotNonBlack: shotStats.meanLuma > 5 && shotStats.brightRatio > 0.05
};
const pass = Object.values(checks).every(v => v === true || typeof v === 'string');
const evidence = { url: 'game/playcanvas.html?seed=42&mode=ai-vs-ai (local server)',
  engine: 'PlayCanvas vendored vendor/playcanvas.min.js',
  before, after, consoleErrors, pageErrors, external, failed,
  screenshot: 'logs/playcanvas-entry.png', shotStats, checks, pass };
fs.writeFileSync(path.join(root, 'logs/playcanvas-check.json'),
  JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify({ pcVersion, beforeTick: before.tick, afterTick: after.tick,
  score: after.score, consoleErrors, pageErrors, external, failed, shotStats, pass }, null, 2));
process.exit(pass ? 0 : 1);
