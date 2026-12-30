# Bug register (real version history only, no switches)

No behaviour/injection switches exist in any version's code. A bug is
recorded here only when it really occurs in a tagged version; replay
runs that tag's code (`tools/bug-replay.mjs <tag> <seed>`, git archive
to temp dir) and the fixed version must not reproduce it.
Deterministic logic bugs: fixed seed+inputs must reproduce / not
reproduce. Balance defects count only with a hard quantitative
threshold assertion (fixed seed, tick, score gap/ratio).

## BUG-1 same-cell freeze deadlock — present in v0.1 (real)
Discovery: batch AI-vs-AI simulation during prototyping (23 seeds),
confirmed in frozen v0.1 code (no freeze-escape exists in v0.1).
Evidence: seed 7 frozen=253 move-steps, max streak 253, score 18-18;
4/23 seeds deadlock, mean frozen 40.26 (`logs/freeze-stats-v0.1.json`,
`node tools/freeze-stats.mjs v0.1`). Repro after tagging:
`node tools/bug-replay.mjs v0.1 7` -> frozen 253. Fix lands in a later
version as real code; the same replay on that tag must show no
deadlock. Formal `review/bug-001.md` written with the v0.1 review
(2026-12-30); replay on tag v0.1 seed 7 measured frozen=253, 18-18.

## BUG-2 swap pass-through — confirmed in v0.1, fixed in v0.2
Adjacent players intending to exchange cells passed through each
other in v0.1 (computed `swap` flag never used); confirmed from the
tagged v0.1 sim and decided a defect in the v0.1 session review
(head-on swap is a contest like same-cell entry). Formal report:
`review/bug-002.md`; dual assertion in `tools/bug-checks.mjs`
(v0.1 positions exchange, frozen=0; v0.2 swap freezes, frozen=1).

## BUG-3 scripted baseline hopeless — confirmed in v0.1, fixed in v0.2
Balance defect with hard threshold: v0.1 fixed-cycle scripted-vs-ai
lost by 65-76 in recorded sessions 03/04/05, so v0.1 draw /
high-intensity slots could not be constructed honestly. Formal
report: `review/bug-003.md`; dual assertion in `tools/bug-checks.mjs`
(seed 119: v0.1 gap 65 >= 60; v0.2 greedy gap 12 <= 20).

## Candidates not yet confirmed in a version (not bugs yet)
- Node snowball strength: double-score nodes may over-reward the
  first capture; v0.2 raised nodes to triple from session evidence
  (see game/design/DESIGN.md), but no standalone threshold assertion
  was recorded, so this stays a design change, not a bug report.
