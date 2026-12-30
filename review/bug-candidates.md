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

## Candidates not yet confirmed in a version (not bugs yet)
- Swap pass-through: v0.1 does not freeze adjacent swaps. Whether it
  is a defect or a feature is decided from v0.1 session review.
- Node snowball strength: double-score nodes may over-reward the
  first capture; needs a threshold assertion from session data before
  it counts as a bug.
