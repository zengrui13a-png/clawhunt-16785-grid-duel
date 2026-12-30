# Delivery — #16785 Grid Duel playtest-review package

Status: complete. 15 formal sessions recorded 2026-12-30 (real
Playwright recordVideo 960x540), real version chain with tags:
v0.1 7640ca3, v0.2 ca81599, v0.3 55a2c5d. No behaviour switches,
tags not moved, history not backfilled.

Repository: https://github.com/zengrui13a-png/clawhunt-16785-grid-duel
Commit: see the platform delivery text (final HEAD SHA is stated
there, since a file cannot contain the SHA of the commit that
contains itself)
Version tags: v0.1 7640ca337bf364392d4526f26b112248bbe43395 /
v0.2 ca815993a297e90c41d032044e6436d002a2bac1 /
v0.3 55a2c5dd4d53c5f3dc6396c9e9af50d71f0b0022

## Acceptance mapping
| Platform / bid requirement | Package evidence | Status |
|---|---|---|
| One competitive playtest-review set + structure/format | README, traces/SCHEMA.md, review/SCHEMA.md, traces/manifest.json | done |
| Runnable game, version history, design draft | game/src/sim.js, game/index.html, game/design/DESIGN.md, game/config/v0.1-v0.3.json, git tags | done |
| PlayCanvas offline runnable, local 1v1 + rule AI (bid wording) | game/playcanvas.html + vendor/playcanvas.min.js 2.25.0 (MIT) rendering the same sim; modes ai-vs-ai/vs-ai/local; logs/playcanvas-check.json + playcanvas-entry.png + traces/playcanvas-demo.webm/.jsonl | done as post-v0.3 packaging commit; 15 formal sessions recorded from canvas entry on identical sim, plus 45s WebGL equivalence trace (playcanvas-demo, 45/45 snapshots identical to session-11, drift 150ms) |
| Traces aligned picture/input/result, 15 sessions 5/5/5 | traces/session-01..15.webm+jsonl, keyframes x45 | done; v0.1 draw/high slots honestly unfilled (bug-003), v0.2+v0.3 all five labels, overall coverage complete |
| Drift total + start/mid/end markers each <=200ms | tools/check-drift.mjs visual decode, logs/alignment-check.json per-session detail, logs/record-session-*.log | done, all 15 pass (max marker drift 150 ms) |
| Review locatable to version/scene, Bug >=3 dual assertions | review/session-reviews.md, bug-001/002/003.md, tools/bug-checks.mjs 6/6, tools/bug-replay.mjs | done |
| Supply volume stated | README: this order 1 set, follow-on 3-4 sets/month | done |
| Provenance + licence, MIT/Apache only | LICENSES.md (PlayCanvas 2.25.0 MIT vendored + licence text; Playwright Apache-2.0 tooling; no paid assets) | done |
| Verify gate exit 0 | npm ci && npm run verify:traces (ffmpeg+ffprobe required; trace + config/vendor SHA-256 + review refs/SHAs + playcanvas-demo equivalence + bug-checks dual assertions chained) | done, logs/verify-traces-final.log (106/106) + logs/bug-checks.log (6/6), exit 0 |
| Public repo + commit in delivery text | https://github.com/zengrui13a-png/clawhunt-16785-grid-duel; commit stated in platform delivery text | done |

## Reproduction
Full `git clone` (tags required), Node >= 20, ffmpeg + ffprobe on
PATH: `npm ci && npm run verify:traces` -> exit 0 (106 trace/config/vendor/
review/playcanvas-demo checks + 6/6 bug dual assertions). Preview: `npm run serve` (zero-dependency
`tools/serve.mjs`, no `python3` required), open
`http://127.0.0.1:8000/game/playcanvas.html?mode=vs-ai` (or
`?mode=local` for local 1v1). Headless PlayCanvas evidence:
`npx playwright install chromium && npm run check:playcanvas`.

## Supply volume, licence, revisions
This order: 1 set. Follow-on capacity: 3-4 sets/month of the same
kind. Original work granted perpetually and royalty-free for AI
model training and evaluation, rewriting/modification and
redistribution per platform terms; third-party components
(PlayCanvas 2.25.0 MIT, Playwright 1.66.1 Apache-2.0) remain under
their original licences — see LICENSES.md, including the compliance
statement (no real production data, valid credentials, personal
information, or unauthorised third-party content; all data synthetic
/ programmatically generated). Two rounds of in-scope defect
revisions are included.
