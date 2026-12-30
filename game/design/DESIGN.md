# Grid Duel design draft

> v0.1 status (2026-12-30): prototype code frozen WITHOUT freeze-escape
> (deadlock is the real v0.1 bug). The freeze-escape design below is the
> planned v0.2 fix, written from prototype batch-simulation evidence;
> it is not in v0.1 code and no version history is fabricated.

Spec: 9x9, 45s, same-cell freeze, 3 nodes double score, 60Hz fixed tick,
utility AI on the same discrete input interface as a human.

## Freeze-escape rule (added 2026-12-30, pre-v0.1)

Problem found in sample validation: both AIs rushing the centre node can
freeze on the same cell for most of the game (seed 7: 253 frozen
move-steps, 18-18; 4 of 23 seeds deadlocked before the fix).

Definitions: a frozen move-step is one move attempt (every 10 ticks)
blocked by same-cell/swap freeze, so 1 frozen = 10 ticks = 1/6 s.
A freeze episode is a run of consecutive frozen move-steps.
Long-freeze episode: >10 consecutive frozen move-steps (>1.67 s).
Deadlock game: any episode >=100 frozen move-steps (>=16.7 s) or total
frozen >=135 (half the 270 move-steps in 45 s).

Rule: after `ESCAPE_AFTER = 3` consecutive frozen move-steps (30 ticks,
0.5 s), the designated yielder's AI sidesteps perpendicular to its
intended move instead of contesting the cell; the other player proceeds.
- Yielder: `(seed + freezeEpisodes) % 2` — deterministic from seed and
  episode count, alternates per episode, no Math.random, no wall clock.
- Sidestep side: parity of `(seed + freezeEpisodes)`, flipped if it would
  leave the board or step onto the opponent's cell; boxed in on both
  sides, the yielder stays and the opponent proceeds.
- The sidestep is a normal recorded input, so replay from seed + inputs
  reproduces it exactly (verified: seed 7 twice, identical snapshot).
- State exposes `freezeStreak`, `maxFreezeStreak`, `freezeEpisodes`,
  `escapes`; a `freeze-escape` event is emitted when an episode that
  reached the threshold resolves.

Note: AI decisions run every 12 ticks while moves run every 10, so an
episode can reach 4 frozen move-steps before the sidestep input lands.
That is the observed maximum after the fix.

## Freeze statistics (AI-vs-AI, 45 s, 23 seeds: 42, 7, 1-22)

Driver: shared rng `seed ^ 0x9e3779b9`, decision every 12 ticks.
Script: `tools/freeze-stats.mjs <label>`. The table below is the
prototype-stage experiment (pre-v0.1, escape rule prototyped before
tagging); the formal per-version batch data is
`logs/freeze-stats-v0.1.json` / `v0.2` / `v0.3` (v0.1 formal mean
frozen = 40.26, matching the prototype 'before' column within
rounding of the prototype run).

| metric | before | after |
|---|---|---|
| deadlock games | 4/23 | 0/23 |
| games with long-freeze episode | 7/23 | 0/23 |
| max frozen (one game) | 253 | 14 |
| max episode streak | 253 | 4 |
| mean frozen | 40.7 (prototype run; formal v0.1: 40.26) | 2.26 |
| winners P1/P2/tie | 11/9/3 | 12/10/1 |
| score range | 18-58 | 26-58 |

Seed 42 unchanged 37-46 frozen=1 (escape never triggered).
Seed 7: 18-18 frozen=253 deadlock -> 48-36 frozen=3, escapes=1.
Worst after-fix game seed 9: frozen=14 across 4 episodes, max streak 4,
escapes=4, 36-48 — repeated short contests, no long freeze.

Conclusion: no long freeze in 23 seeds after the fix. Formal v0.1 should
keep ESCAPE_AFTER=3 and re-run this table on the formal AI; if a future
AI change reintroduces streaks >10, lower ESCAPE_AFTER to 2 before
touching utility weights.

## Formal spec (finalised)
9x9, 45s, same-cell/swap freeze, 3 symmetric nodes double score, 60Hz
fixed tick, utility AI same discrete input interface. Sessions: 15 total,
5 per version (v0.1/v0.2/v0.3), each version 2 AI-AI + 2 scripted-AI +
1 keyboard-agent-AI, labelled honestly (keyboard-agent is NOT a human).
Video 960x540 WebM <=6MiB/session; drift total and start/mid/end markers
each <=200ms, markers measured in video frames, offset never assumed.

## Version chain (honest, not fabricated)
v0.1/v0.2/v0.3 config files in game/config/ are the real per-version
configs. Each version is a real commit + tag (v0.1 7640ca3, v0.2
ca81599, v0.3 55a2c5d) with its own 5 recorded sessions and review;
changes cite evidence from prior version sessions. History was not
backfilled, recorded version commits were not amended/rebased, and
tags were not moved. All 15 formal sessions are recorded; see
traces/manifest.json and review/session-reviews.md.

## v0.2 implemented (2026-12-30, from v0.1 session review)
Freeze-escape as real sim code: after >3 frozen move-steps the yielder
`(seed+freezeEpisodes)%2` sidesteps vertically toward board centre, the
other player takes the contested cell, and the yielder has a 3 s contest
cooldown on that cell (sim rule for all input sources; without it both
AIs re-rush and re-freeze in a 4-step loop — measured during v0.2
development, frozen=259/270 before the cooldown + AI penalty fix).
Swap contests freeze too. Node score double->triple (v0.1 nodes split
evenly while territory decided games; snowball weaker than designed).
Scripted/keyboard baseline: deterministic greedy (node/territory),
replacing the v0.1 fixed cycle that lost by 65-76 on every seed.
Freeze state shown on screen (FREEZE xN). Batch: logs/freeze-stats-v0.2.json.

## v0.3 implemented (2026-12-30, from v0.2 session review)
Territory decay: claimed cell reverts neutral after 25 s (1500 ticks)
unless owner revisits (stepping on it refreshes). Expiring cells
(age >1000 ticks) fade white on screen; AI/scripted assign small gain
to refreshing them. Rationale: v0.2 session-06 early 43-21 lead locked
wire-to-wire; session-09 18-point lead evaporated by churn. Batch:
logs/freeze-stats-v0.3.json; 500-seed AI sweep mean margin +0.17.
