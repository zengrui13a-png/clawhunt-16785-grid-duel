# Review schema

- review/rubric.md — scoring rubric (0/1/2 per dimension, evidence refs).
- review/session-reviews.md — per session: id, version, commit, mode
  (labelled honestly, keyboard-agent != human), result, score, one-line
  verdict, 2-3 key moments (tick/tMs), problems or no-problem evidence,
  whether it drove a next-version change.
- review/balance-analysis.md — 15-session qualitative + headless batch
  simulation quantitative; state sample sizes, do not overclaim win rates.
- review/bug-NNN.md — structured bug: version, full commit, session,
  start tick, reproduction input sequence / injection config, expected,
  actual, fix commit, replay result before (must reproduce) and after
  (must not reproduce). Dual assertions run in verify:traces.
- review/bug-candidates.md — bug register (real tagged-version bugs only).
