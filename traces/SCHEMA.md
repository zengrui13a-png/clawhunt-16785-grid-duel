# Traces schema

One session = `traces/session-NN.webm` + `session-NN.jsonl` +
3 keyframes in `traces/keyframes/`. There are no per-session
`session-NN-markers.json` files: measured sync-flash times (decoded
from the WebM frames by `tools/check-drift.mjs`) are recorded per
session in `logs/alignment-check.json` (`sessions[].markers`, written
by `npm run verify:traces`) and in each `logs/record-session-NN.log`.
15 sessions: 01-05 v0.1, 06-10 v0.2, 11-15 v0.3 (planned distribution;
actual header gameVersion is authoritative). Per version: 2 ai-vs-ai,
2 scripted-vs-ai, 1 keyboard-agent-vs-ai (agent on keys, NOT human).

JSONL: UTF-8, one JSON object per line.
- header (first, seq 0): type, schemaVersion, sessionId, gameVersion,
  gitCommit (full SHA), configHash, seed, tickRate, mode, videoFile,
  videoOffsetMs, videoTailPaddingMs. Note: in the 15 captured sessions,
  the initial recorder omitted the `configHash` query param so
  `header.configHash` fell back to `"v0.1-default"`; authoritative
  config identity is bound by `gameVersion` + `gitCommit` (SHA-256 map
  in `manifest.json` `configHashes`). `tools/record.mjs` now passes the
  12-hex SHA-256 prefix of `game/config/<gameVersion>.json` automatically.
- sync x3: type, seq, tick, tMs, marker (match-start/midpoint/match-end).
- input: type, seq, tick, tMs, player, action (up/down/left/right/none).
  Recorded on decision ticks; replay reconstructs per-tick input state.
- event: type, seq, tick, tMs, event, player?, cell?.
- snapshot: type, seq, tick, tMs, score, positions (every 60 ticks).
- result (last): type, seq, tick, tMs, winner (-1 tie), score.
Invariants: seq strictly increasing; tick/tMs monotonic non-decreasing;
tMs = round(tick*1000/tickRate). Unified clock: sim tick is authoritative;
video time mapped via measured markers, never assumed offset.
Gate: total drift and each marker drift <=200ms decoded from WebM
frames (white/magenta/cyan sync flashes), 960x540, <=6MiB.
Alignment is two-layer: JSONL tick-level agreement (input/state/tick
overlay) plus bounded <=200ms recording sync; not literal zero offset.
Keyframes: traces/keyframes/session-NN-tick<tick>.png (start/mid/end).
Bonus WebGL equivalence trace: `playcanvas-demo.webm` + `.jsonl`
(+ `keyframes/playcanvas-demo-tick*.png`) adds `renderer: "playcanvas-2.25.0"`
and live SHA-256 `configHash` to the header and proves exact 45/45 snapshot
equivalence with `session-11` (Canvas 2D) on the same unmodified sim.
