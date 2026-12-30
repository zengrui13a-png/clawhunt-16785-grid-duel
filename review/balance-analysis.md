# Balance analysis

Sample sizes stated; 5 sessions/version support qualitative findings,
not win-rate proof. Batch simulation is the quantitative leg.

## v0.1 (commit 7640ca3, 5 recorded sessions + 23-seed batch)
- AI-vs-AI is competitive: session-01 comeback 18-38 -> 48-36
  (6 lead changes), session-02 close to 35 s (7 lead changes).
  Batch (23 seeds): winners 11/9/3, scores 18-58 — no first-move
  dominance visible at this sample size.
- Nodes are not the snowball driver they were designed to be:
  node captures split 31/29 and 27/27 in the two AI games while
  score gaps reached 12-20. Territory retention/churn decides;
  double-score nodes (3 cells) are too small a share of an 84-point
  board to dominate. v0.2 question: raise node weight or accept
  territory churn as the core loop and re-label the design.
- Freeze deadlock is the dominant balance defect: 4/23 batch seeds
  deadlock (bug-001, seed 7 frozen=253 move-steps, 18-18).
- Scripted/keyboard baselines are not opponents: recorded gaps
  65/76/70 points; 1000-seed scripted sweep closest game 9-74,
  no draw constructible. Any win-rate read from those modes is
  meaningless until the baselines are strengthened (v0.2 action).
- Boundary clamping works (session-05): edge-hugging agent stays
  in bounds, no crash, scoring continues.

## Pending
v0.2/v0.3 sessions (10) + re-run batch per version before any
cross-version balance claim.
