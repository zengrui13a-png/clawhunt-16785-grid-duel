# Session reviews

## v0.1 (commit 7640ca337bf364392d4526f26b112248bbe43395, tag v0.1)

Recorded 2026-12-30, real Playwright recordVideo 960x540. Seed selection
by headless sweep per manifest construction; actual labels recorded
honestly where the target slot could not be constructed (session-03/04).
Rubric: review/rubric.md, 0/1/2 per dimension with evidence refs.

### session-01 — ai-vs-ai, seed 3, target win, actual win, P1 48 : 36 P2
Verdict: genuine comeback game; the strongest v0.1 session.
Key moments: tick 600 score 18-38 (P2 snowballing); tick 1322 keyframe
33-45; tick 2100 44-40 (lead taken); 6 lead changes over snapshots,
60 node captures split 31/29, 1 freeze event at tick 1270.
Problems: freeze at tick 1270 has no on-screen indicator (JSONL event
only). Drove next-version change: freeze indicator + escape (bug-001).
Rubric: readability 1 (HUD tick/score, node dots; freeze invisible),
input 2 (12-tick decisions, JSONL regular), tension 2 (20-point deficit
overturned), fairness 2 (symmetric spawns/nodes), AI 1 (goal-directed
but deadlock-prone, bug-001), balance 1 (comeback possible, gap swung
21), stability 2 (drift 0/50/0 ms, 2.291 MiB), locatability 2
(tick overlay matches JSONL).

### session-02 — ai-vs-ai, seed 2, target loss, actual loss, P1 32 : 52 P2
Verdict: close until mid-game, then P2 territory churn wins it.
Key moments: tick 600 27-33; tick 1350 36-39; tick 2100 38-46;
7 lead changes, node captures exactly split 27/27, 2 freeze events
(first tick 190).
Problems: node captures split evenly yet score gap 20 — territory
retention, not nodes, decided it; node double-score readability is
therefore weaker than designed. Drove next-version change: review
node weight vs territory churn in v0.2 balance pass.
Rubric: readability 1, input 2, tension 1 (suspense until ~35 s),
fairness 2, AI 1, balance 1, stability 2 (drift 0/100/50 ms,
2.335 MiB), locatability 2.

### session-03 — scripted-vs-ai, seed 119, target draw, actual LOSS, P1 9 : 74 P2
Verdict: target slot NOT met. The fixed scripted policy (8-step cycle
in game/index.html) walks to the right/bottom edge and stays there
(final position [8,8]); it cannot draw. A 1000-seed headless sweep of
scripted-vs-ai found no draw and no close game — this seed (9-74) was
the closest of 1000. Seed selection cannot construct the target.
Key moments: tick 600 already 12-52; tick 1350 8-75; 0 freeze events,
node captures 1/3.
Problems: scripted baseline is not a credible opponent (gap 65).
Drove next-version change: v0.2 must replace/strengthen the scripted
policy (deterministic greedy script) before its draw/high-intensity
slots can be filled honestly.
Rubric: readability 1, input 2 (script inputs applied on decision
ticks), tension 0 (decided by 10 s), fairness 2 (map symmetric; the
gap is policy, not map), AI 1, balance 0 (scripted baseline hopeless),
stability 2 (drift 0/100/50 ms, 2.006 MiB), locatability 2.

### session-04 — scripted-vs-ai, seed 516, target high-intensity, actual LOSS, P1 4 : 80 P2
Verdict: target slot NOT met, same root cause as session-03. Chosen as
the highest-event scripted seed in the sweep (4 freeze events, first
at tick 40); still a 76-point blowout with 0 lead changes, so it is
not high-intensity by any honest definition.
Key moments: tick 600 4-53; tick 2100 2-75; final position [8,8].
Problems: as session-03. Drove next-version change: same v0.2 action.
Rubric: readability 1, input 2, tension 0, fairness 2, AI 1,
balance 0, stability 2 (drift 0/50/50 ms, 2.073 MiB), locatability 2.

### session-05 — keyboard-agent-vs-ai, seed 19, target boundary, actual boundary, P1 7 : 77 P2
Verdict: boundary behaviour demonstrated as labelled — the
keyboard-agent (agent on arrow keys, not a human) drives into the
right wall and is clamped there (final position [8,7], x=8 edge for
most of the match); no out-of-bounds, no crash, score keeps counting.
It is also a blowout loss; boundary is the honest primary label.
Key moments: tick 600 8-50; 1 freeze event tick 1150; node captures 1/3.
Problems: keyboard-agent key cycle is as weak as the scripted policy;
boundary clamping itself works. Drove next-version change: stronger
keyboard-agent policy in v0.2 if its slot is to test more than clamping.
Rubric: readability 1, input 1 (800 ms wall-clock key cycle, timing
jitter vs tick clock), tension 0, fairness 2, AI 1, balance 0,
stability 2 (drift 0/100/50 ms, 2.072 MiB), locatability 2.

## v0.1 summary
AI-vs-AI is a real game (comebacks, lead changes, even node splits).
Scripted/keyboard baselines are not opponents yet — that, plus the
freeze deadlock (bug-001) and invisible freeze state, are the three
v0.2 actions. Coverage honesty: win/loss/boundary slots filled;
draw/high-intensity slots unfilled in v0.1 because the construction
method cannot produce them with the v0.1 scripted policy.
