# logs/ — verification evidence index

All 15 formal sessions are recorded and the gate passes; these logs
are the final evidence, regenerated 2026-12-30.

| file | what it is | produced by |
|---|---|---|
| `verify-traces-final.log` | full `npm run verify:traces` output (106 trace/config/vendor/review/playcanvas-demo checks, then 6/6 bug-checks dual assertions), exit 0 | `npm run verify:traces` |
| `bug-checks.log` | bug-001/002/003 dual assertions across tags v0.1/v0.2 (6/6 PASS) | `node tools/bug-checks.mjs` (also chained in verify:traces) |
| `alignment-check.json` | per-session alignment detail: version/mode/size/resolution, start/mid/end marker drift (ms, decoded from WebM frames), maxDriftMs, replayMatch | `tools/verify-traces.mjs` |
| `record-session-01..15.log` | per-session recording + drift-check output (measured marker times, repo-relative paths) | `tools/record.mjs` / `tools/check-drift.mjs` |
| `record-session-09-attempt1-drift400.log`, `record-session-15-attempt1-keyboard-stuck.log` | failed first recording attempts, kept deliberately as an honest re-record audit trail (drift 400ms / keyboard stuck; both sessions re-recorded and passing in the final logs above) | `tools/record.mjs` |
| `freeze-stats-v0.1.json` / `v0.2` / `v0.3` | 23-seed AI-vs-AI batch statistics per version | `tools/freeze-stats.mjs <label>` |
| `playcanvas-check.json`, `playcanvas-entry.png` | headless PlayCanvas check: ai-vs-ai / vs-ai / local modes, key response, zero console/page/external errors, screenshot | `npm run check:playcanvas` |
| `record-playcanvas-demo.log` | 45s PlayCanvas WebGL equivalence recording (`traces/playcanvas-demo.webm/.jsonl`, 3 keyframes, drift 150ms, 45/45 snapshots identical to `session-11`) | `node tools/record.mjs playcanvas-demo ... --playcanvas` |
