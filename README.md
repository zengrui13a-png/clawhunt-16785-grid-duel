# Grid Duel 领地争锋 — #16785 playtest-review package

## One-command acceptance check
Prerequisites: Node >= 20, `ffmpeg` + `ffprobe` on PATH (drift check
decodes marker frames with ffmpeg and probes with ffprobe), full
`git clone` (tags/history required for cross-tag replay; shallow
clones and ZIP downloads do not work). `npm run serve` uses the
bundled zero-dependency `tools/serve.mjs` (no `python3` required).

| command | expected | gate it proves |
|---|---|---|
| `npm ci` | installs @playwright/test 1.66.1 (lockfile-pinned) | reproducible tooling |
| `npm run verify:traces` | `verify:traces PASS (106 pass, 0 fail)` then `bug-checks PASS (6/6)`, exit 0 | JSONL monotonic, marker drift <=200ms, replay match, config/vendor SHA-256, review refs/SHAs, PlayCanvas WebGL equivalence trace, bug dual assertions |
| `npm run serve` then open `http://127.0.0.1:8000/game/playcanvas.html?mode=vs-ai` | playable offline, zero network requests | PlayCanvas entry, local 1v1 (`?mode=local`) + rule AI |
| `npx playwright install chromium && npm run check:playcanvas` | `pass: true`, all three modes | headless PlayCanvas evidence (Chromium download only needed for recording / this check) |
| `node tools/bug-replay.mjs v0.1 7` | frozen=253, 18-18 | bug-001 reproduces on tagged v0.1 code |

Status: complete 15-session set recorded 2026-12-30. Real version
chain, no behaviour switches, tags not moved: v0.1 7640ca3 (prototype,
deadlock bug real; draw/high-intensity slots honestly unfilled -
scripted baseline too weak, bug-003 evidence), v0.2 ca81599
(freeze-escape, swap freeze, node triple, greedy baseline; all five
labels), v0.3 55a2c5d (territory decay; all five labels). Overall
five-label coverage complete. Smoke recording under `traces/smoke/`
(gitignored) is NOT formal history. `npm run verify:traces` runs the
trace gate and then the bug-checks dual assertions, exit 0
(see logs/verify-traces-final.log, logs/bug-checks.log).

## Game and mechanism mapping (bid wording -> implemented rule)
1v1 timed territory duel, 9x9, 45 s, 60 Hz fixed tick, local play vs
rule AI (same discrete input interface for human/script/keyboard-agent).
- 帧窗口抢点 (frame-window point grab): both players moving into the
  same cell on the same move tick freeze both (same-cell freeze);
  contesting a node cell is decided inside that tick window.
- 资源雪球 (resource snowball): 3 symmetric nodes score double in v0.1, triple from v0.2;
  captured territory keeps scoring every snapshot, so early node +
  territory leads compound.
- 反制链 (counter chain): freezing a node rush, stealing nodes back,
  and (from v0.2, after v0.1 review) freeze-escape sidesteps break
  deadlock contests and enable counter-grabs. v0.1 has no escape:
  same-cell contests can deadlock (real v0.1 bug, seed 7 frozen=253
  move-steps, 18-18; 4/23 AI-vs-AI seeds deadlock).

## Alignment definition (two layers, no overclaim)
- Layer 1, logical: JSONL input/event/snapshot records share the sim
  tick clock; the canvas overlays the same tick number. Input, state
  and rendered frame agree at tick granularity.
- Layer 2, recording: WebM wall-clock vs JSONL sync markers
  (match-start white / midpoint magenta / match-end cyan full-screen
  flashes) are decoded from the actual video frames by
  `tools/check-drift.mjs`; gate total drift and each marker <=200 ms.
  This is a bounded sync error, not literal zero frame offset.
  Measured across the 15 formal sessions: max marker drift 150 ms.
  In short: logical layer tick-level deterministic (zero logical
  offset, 100% replay in a fixed environment); media layer
  WebM-vs-JSONL drift <=150 ms measured (gate <=200 ms).

## Layout
- `game/` — sim+AI (`src/sim.js` UMD pure logic, zero switches),
  `index.html` canvas + sync markers + tick overlay + freeze/decay
  indicators, `design/DESIGN.md`, `config/v0.1|v0.2|v0.3.json`.
- PlayCanvas offline entry: `game/playcanvas.html` renders the same
  authoritative sim (`game/src/sim.js`, unmodified) with the vendored
  PlayCanvas 2.25.0 engine (`vendor/playcanvas.min.js`, MIT, zero
  network requests). One-command preview: `npm run serve`
  (zero-dependency Node static server `tools/serve.mjs` on port 8000), then open
  `http://127.0.0.1:8000/game/playcanvas.html` — modes `?mode=ai-vs-ai` (default),
  `?mode=vs-ai` (you are P1, WASD/arrows), `?mode=local` (P1 WASD,
  P2 arrows), `?seed=N`, R restarts. This entry is a packaging
  commit after v0.3: the 15 recorded sessions were captured from the
  canvas entry rendering the identical sim, and the v0.1-v0.3
  version history/tags are unchanged — the PlayCanvas layer is not
  backdated into that history. To prove cross-renderer equivalence
  directly in WebGL, `traces/playcanvas-demo.webm` + `.jsonl` + 3
  keyframes were recorded via `node tools/record.mjs playcanvas-demo 15 ai-vs-ai v0.3 55a2c5dd4d53c5f3dc6396c9e9af50d71f0b0022 traces --playcanvas`:
  `renderer: "playcanvas-2.25.0"`, live SHA-256 `configHash: "59c61ca1c804"`,
  max marker drift 150 ms (`<=200 ms`, 3.006 MiB, 960x540), and all 45
  snapshots + final `[48, 38]` winner `0` match `traces/session-11.jsonl`
  identically (checked automatically by `npm run verify:traces`).
  Headless evidence:
  `npm run check:playcanvas` -> `logs/playcanvas-check.json`
  + `logs/playcanvas-entry.png` (ai-vs-ai/vs-ai/local modes incl. key
  response, zero console/page errors, zero external requests, sim
  advances, screenshot non-black; needs
  `npx playwright install chromium` once).
- `traces/` — formal `session-01..15.webm/.jsonl`, `keyframes/*.png`,
  `manifest.json` 15-slot table (5/5/5 by version; win/loss/draw/
  high-intensity/boundary target label per version), `SCHEMA.md`.
  Smoke recordings live in gitignored `traces/smoke/`.
- `review/` — rubric, session reviews, balance analysis, bug reports
  (`bug-NNN.md` with discovery version/method/tag/repro).
- `tools/` — `serve.mjs` (zero-dependency local HTTP server),
  `record.mjs` (real Playwright recordVideo + keyframes + config SHA-256),
  `check-drift.mjs` (visual marker decode), `verify-traces.mjs`
  (trace gate + vendor SHA-256 + review refs/SHAs),
  `bug-replay.mjs` (cross-tag replay via git archive to a temp dir,
  finally-cleaned; never in-place checkout), `freeze-stats.mjs`,
  `bug-checks.mjs` (dual assertions), `check-playcanvas.mjs`.
- `logs/` — verification evidence incl. per-session `alignment-check.json`; index in `logs/README.md`.

## Format
15 sessions, 5 per version (v0.1/v0.2/v0.3); per version 2 AI-vs-AI +
2 scripted-vs-AI + 1 keyboard-agent-vs-AI, labelled honestly
(keyboard-agent is an agent driving keys, not a human). Video
960x540 WebM <=6 MiB/session (15 sessions <=90 MiB). Only recordings
passing check-drift + size gate are committed; smoke/trial videos are
gitignored so git history does not bloat.

## Supply volume （可供量）
This order: 1 set. Follow-on capacity: 3-4 sets/month of the same
kind, reusing the sim/trace/verify pipeline.

## Verify (full clone required)
Cross-tag bug replay needs tags and history: use a full
`git clone` — `--depth 1` shallow clones and GitHub ZIP downloads do
not support it (`tools/bug-replay.mjs` says so explicitly).
```
npm ci                  # @playwright/test 1.66.1 exact, package-lock pinned
npm run verify:traces   # requires ffmpeg + ffprobe on PATH; runs trace
                        # gate then bug-checks dual assertions; exit 0
                        # only when all gates pass
npm run serve           # preview at http://127.0.0.1:8000/game/playcanvas.html
npx playwright install chromium   # once, only for recording / PlayCanvas check
npm run check:playcanvas          # headless ai-vs-ai/vs-ai/local evidence
node tools/bug-replay.mjs v0.1 7    # replay a tagged version headlessly
node tools/freeze-stats.mjs v0.3
node tools/bug-checks.mjs   # 3 bugs, dual assertions across tags
```

## Licence / provenance
Original design/code/procedural assets. Third-party MIT/Apache-2.0
only, see LICENSES.md. Granted for AI training/evaluation, rewriting
and redistribution per platform terms; third-party components remain
under their original licences.
