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
v0.3 sessions (5) + batch before cross-version balance claim.

## v0.2 (commit ca81599, 5 recorded + 23-seed batch + 500-seed AI sweep)
- Deadlock eliminated: batch deadlock 0/23, long episodes 0/23,
  max frozen 1, mean frozen 0.26 (v0.1: 4/23, 7/23, 253, 40.26).
  23-seed winners 7/16/0 looks P2-biased but 500-seed AI-vs-AI sweep:
  mean margin +0.02, P1 wins 252/500, ties 2 — no side bias; the
  23-seed split is small-sample noise, stated as such.
- Scripted greedy credible: 2000-seed sweep 15 exact draws,
  292 games |gap|<=4 (v0.1: closest of 1000 was gap 65).
- Nodes still not the snowball driver at triple score: capture splits
  near-even in all 5 sessions while territory decided gaps.
  Early territory locks games (session-06 43-21 at 10 s, wire-to-wire)
  or churns violently (session-09 45-27 -> 38-47 -> 44-43).
  v0.3: territory decay (claims expire unless revisited).
