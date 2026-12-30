# Delivery — #16785 Grid Duel playtest-review package

Status: complete. 15 formal sessions recorded 2026-12-30 (real
Playwright recordVideo 960x540), real version chain with tags:
v0.1 7640ca3, v0.2 ca81599, v0.3 55a2c5d. No behaviour switches,
tags not moved, history not backfilled.

Repository: <TO_FILL_AFTER_GITHUB_CREATE>
Commit: <TO_FILL_AFTER_FREEZE>
Version tags: v0.1 / v0.2 / v0.3 (local; pushed with repo creation)

## Acceptance mapping
| Platform / bid requirement | Package evidence | Status |
|---|---|---|
| One competitive playtest-review set + structure/format | README, traces/SCHEMA.md, review/SCHEMA.md, traces/manifest.json | done |
| Runnable game, version history, design draft | game/src/sim.js, game/index.html, game/design/DESIGN.md, game/config/v0.1-v0.3.json, git tags | done |
| PlayCanvas offline runnable, local 1v1 + rule AI (bid wording) | game/playcanvas.html + vendor/playcanvas.min.js 2.25.0 (MIT) rendering the same sim; modes ai-vs-ai/vs-ai/local; logs/playcanvas-check.json + playcanvas-entry.png | done as post-v0.3 packaging commit; traces were recorded from the canvas entry on the identical sim, history not backdated |
| Traces aligned picture/input/result, 15 sessions 5/5/5 | traces/session-01..15.webm+jsonl, keyframes x45 | done; v0.1 draw/high slots honestly unfilled (bug-003), v0.2+v0.3 all five labels, overall coverage complete |
| Drift total + start/mid/end markers each <=200ms | tools/check-drift.mjs visual decode, logs/record-session-*.log | done, all 15 pass (max marker drift 150 ms) |
| Review locatable to version/scene, Bug >=3 dual assertions | review/session-reviews.md, bug-001/002/003.md, tools/bug-checks.mjs 6/6, tools/bug-replay.mjs | done |
| Supply volume stated | README: this order 1 set, follow-on 3-4 sets/month | done |
| Provenance + licence, MIT/Apache only | LICENSES.md (PlayCanvas 2.25.0 MIT vendored + licence text; Playwright Apache-2.0 tooling; no paid assets) | done |
| Verify gate exit 0 | npm run verify:traces (ffprobe required), logs/alignment-check.json | done, see logs/verify-traces-final.log |
| Public repo + commit in delivery text | placeholders above | pending repo creation + owner review; not submitted yet |
