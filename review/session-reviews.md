# Session reviews

## v0.1 (commit 7640ca337bf364392d4526f26b112248bbe43395, tag v0.1)

Recorded 2026-12-30, real Playwright recordVideo 960x540. Seed selection
by headless sweep per manifest construction; actual labels recorded
honestly where the target slot could not be constructed (session-03/04).
Rubric: review/rubric.md, 0/1/2 per dimension with evidence refs.

### session-01 — ai-vs-ai, seed 3, target win, actual win, P1 48 : 36 P2
Verdict: genuine comeback game; the strongest v0.1 session.
Key moments: tick 600 score 18-38 (P2 snowballing); tick 1323 keyframe (traces/keyframes/session-01-tick1323.png)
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
Key moments: tick 600 27-33; tick 1320 36-39; tick 2100 38-46;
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
Key moments: tick 600 already 12-52; tick 1320 8-75; 0 freeze events,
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
Key moments: tick 600 4-53; tick 1320 2-75; tick 2100 4-80; final position [8,8].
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

## v0.2 (commit ca815993a297e90c41d032044e6436d002a2bac1, tag v0.2)
Changes from v0.1 review: freeze-escape+cooldown (bug-001), swap freeze
(bug-002), node triple score, deterministic greedy scripted/keyboard
baseline (bug-003), freeze on-screen indicator. All five labels filled
in-version. Drift/size per logs/record-session-0*.log; keyframes
non-black (YAVG 37.0-50.0).

### session-06 — ai-vs-ai, seed 4, win, P1 49:38
Early snowball lock: 43-21 at tick 600, lead never relinquished
(1 lead change), node captures split 25/25. Problems: first-10s
territory grab decides; late game is churn without suspense.
Drove v0.3 change: territory decay so early claims expire.
Rubric: readability 2 (freeze indicator present, not triggered),
input 2, tension 1, fairness 2, AI 2, balance 1, stability 2
(drift 0/100/50 ms, 2.314 MiB), locatability 2.
### session-07 — ai-vs-ai, seed 6, loss, P1 38:49
12 lead changes, 37-30 at 600 -> 42-44 at 1320 -> 38-49. Node split
27/28 yet gap 11: territory retention still outweighs triple nodes.
Rubric: readability 2, input 2, tension 2, fairness 2, AI 2,
balance 1, stability 2 (drift 0/150/50, 2.316 MiB), locatability 2.
### session-08 — scripted-vs-ai, seed 66, DRAW, 41:41
Greedy baseline credible: 10 lead changes, 40-35 -> 43-34 -> 42-40
-> 41-41. Only v0.2 session with freeze contest: 4 freeze events,
1 freeze-escape on camera (bug-001 fix exercised in formal trace).
Rubric: readability 2 (FREEZE indicator), input 2, tension 2,
fairness 2, AI 2, balance 2, stability 2 (drift 0/150/150,
2.318 MiB), locatability 2.
### session-09 — scripted-vs-ai, seed 14, high-intensity, P1 44:43
Wildest swing: 45-27 at 600, collapsed to 38-47 at 2100, won 44-43;
8 lead changes. Attempt 1 failed drift gate (total 400 ms, log kept
as record-session-09-attempt1-drift400.log), re-recorded same seed:
drift 0/150/50, 2.329 MiB. Problems: 18-point leads evaporate —
territory churn too volatile late. Drove v0.3 decay (smoother churn).
Rubric: readability 2, input 2, tension 2, fairness 2, AI 2,
balance 1, stability 2, locatability 2.
### session-10 — keyboard-agent-vs-ai, seed 19, boundary, P1 37:44
4 s edge probe into right wall (x=8 clamped, 3/45 snapshots at edge,
no out-of-bounds), cost visible: 15-42 at tick 600; greedy keys then
recovered to 35-41 by 1320, final 37-44. Boundary + credible play in
one session (v0.1 keyboard was 7-77).
Rubric: readability 2, input 1 (200 ms key polling jitter),
tension 1, fairness 2, AI 2, balance 1, stability 2
(drift 0/50/100, 2.280 MiB), locatability 2.

## v0.2 summary
All three v0.1 defects fixed with dual assertions (bug-checks 6/6).
Remaining balance issue: territory churn dominates nodes even at
triple score (splits 25/25, 27/28, 34/33, 34/33, 30/29 vs gaps
11/11/0/1/7) and early leads lock (session-06) or evaporate
(session-09). v0.3 action: territory decay.

## v0.3 (commit 55a2c5dd4d53c5f3dc6396c9e9af50d71f0b0022, tag v0.3)
Change from v0.2 review: territory decay 25 s unvisited -> neutral,
expiring cells fade on screen. All five labels filled in-version.

### session-11 — ai-vs-ai, seed 15, win, P1 48:38
Comeback under decay: 35-42 at 600, 48-38 at 1320, 52-34 at 2100,
settled 48-38; 8 lead changes. Early lead no longer locks.
Rubric: readability 2 (decay fade), input 2, tension 2, fairness 2,
AI 2, balance 2, stability 2 (drift 0/100/50, 2.324 MiB), locatability 2.
### session-12 — ai-vs-ai, seed 2, loss, P1 34:46
11 lead changes; P1 led 48-36 at 2100 then decay+churn flipped it
to 34-46 — late swing is large; decay punishes overextension.
Rubric: readability 2, input 2, tension 2, fairness 2, AI 2,
balance 1 (final-10s swing 12+), stability 2 (drift 0/50/50,
2.380 MiB), locatability 2.
### session-13 — scripted-vs-ai, seed 145, DRAW, 42:42
7 lead changes, 39-26 -> 46-37 -> 33-46 -> 42-42.
Rubric: readability 2, input 2, tension 2, fairness 2, AI 2,
balance 2, stability 2 (drift 0/100/100, 2.378 MiB), locatability 2.
### session-14 — scripted-vs-ai, seed 57, high-intensity, P1 28:27
12 lead changes, freeze contest 4 events + 1 escape, 34-29 ->
32-49 -> 33-36 -> 28-27. Lowest-scoring session (decay bites both).
Rubric: readability 2, input 2, tension 2, fairness 2, AI 2,
balance 1 (score deflation), stability 2 (drift 0/100/50,
2.371 MiB), locatability 2.
### session-15 — keyboard-agent-vs-ai, seed 23, boundary, P1 33:43
Edge probe clamped at x=8 (4/45 snapshots), then greedy keys:
28-33 at 600, 35-42 at 2100, final 33-43. Attempt 1 stuck at the
wall 1-85 (recorder omitted tick/ownerAge for v0.3 greedy, key
driver died; log kept record-session-15-attempt1-keyboard-stuck.log),
fixed and re-recorded same seed.
Rubric: readability 2, input 1, tension 1, fairness 2, AI 2,
balance 1, stability 2 (drift 0/50/0, 2.341 MiB), locatability 2.

## v0.3 / package summary
15 sessions: v0.1 win/loss/boundary + honest draw/high gap (bug-003
evidence), v0.2 and v0.3 all five labels in-version; overall
five-label coverage complete. Three bugs with dual assertions
(bug-checks 6/6). Decay fixed early-lead lock (comebacks in
11/13) at cost of late swings (12) and score deflation (14) —
recorded as the next balance question, not hidden.
