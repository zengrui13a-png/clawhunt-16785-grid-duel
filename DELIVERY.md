# Delivery — #16785 Grid Duel playtest-review package

Status: v0.1 prototype frozen + smoke pipeline verified (2026-12-30).
Formal v0.1 sessions not yet recorded (release gate pending);
recording waits for Gemini re-review or owner go-ahead, then
version-chain time gates (v0.1 2026-12-30 21:00, v0.2 2026-12-31
15:00, v0.3 2026-12-31 21:00, Beijing). Nothing here claims the
15-session / drift / verify gates are met yet.

Repository: <TO_FILL_AFTER_GITHUB_CREATE>
Commit: <TO_FILL_AFTER_FREEZE>
Version tags: <TO_FILL v0.1.0 / v0.2.0 / v0.3.0 after real recording>

## Acceptance mapping
| Platform / bid requirement | Package evidence | Current status |
|---|---|---|
| One competitive playtest-review set + structure/format | README, traces/SCHEMA.md, review/SCHEMA.md | skeleton done; formal set not recorded |
| Runnable game project, version history, design draft | game/src/sim.js, game/index.html, game/design/DESIGN.md, game/config/ | v0.1 sim+AI frozen (no escape, deadlock bug real); v0.2/v0.3 not yet built, not fabricated |
| Traces aligned picture/input/result, 15 sessions 5/5/5 | traces/ (planned session-01..15 .webm+.jsonl+-markers.json) | missing; sample/synthetic traces are separate, not formal |
| Drift total + start/mid/end markers each <=200ms | tools/check-drift.mjs, tools/record.mjs | algorithm + synthetic check done; real recordVideo drift unmeasured (no Chromium here, Lux environment to run) |
| Review locatable to version/scene, Bug >=3 dual assertions | review/rubric.md, review/bug-candidates.md, tools/bug-replay.mjs | BUG-1 deadlock real in v0.1 (4/23 seeds); bug-*.md with v0.1 review; cross-tag replay tool ready |
| Supply volume stated | README | done: this order 1 set, follow-on 3-4 sets/month |
| Provenance + licence, MIT/Apache only | LICENSES.md | done for skeleton; re-check at freeze |
| Verify gate exit 0 | package.json verify:traces, tools/verify-traces.mjs, package-lock.json | honestly FAIL now (15 formal sessions missing); lock pinned 1.66.1, npm ci not yet run in npm-equipped env |
| Public repo + commit in delivery text | this file | placeholders above, Lux to fill after repo creation/freeze |

## Known blockers
1. Gemini re-review / owner go-ahead before formal v0.1 recording.
2. Real recordVideo drift validation in Lux browser environment
   (offset measured from sync markers, not assumed).
3. `npm ci` run + any lockfile normalisation in npm environment.
4. Repository creation, version tags, commit freeze, fill placeholders.
