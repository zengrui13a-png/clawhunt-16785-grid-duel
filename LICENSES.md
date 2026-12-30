# Licences and provenance

Compliance statement: this package contains no real production data,
no valid credentials, no personal or private information, and no
third-party content that we are not authorised to deliver. All game
data, traces and reviews are programmatically generated / synthetic
(deterministic simulation, scripted and AI inputs, procedural
graphics); the only third-party components are the permissively
licensed open-source items listed below, with source and licence.

Original work (design, code, procedural graphics, design documents):
granted perpetually and royalty-free for AI model training and evaluation,
rewriting/modification and redistribution per platform terms.

Third-party components (original licences still apply; not transferred):
| component | version | use | upstream | SPDX |
|---|---|---|---|---|
| PlayCanvas Engine | 2.25.0 | offline runtime layer (vendored `vendor/playcanvas.min.js`, SHA-256 15b1bfec99ac8d0387e2becb68f18446ac9a99dcb16dcd8321c64d109e62eafd; licence text in `vendor/PLAYCANVAS-LICENSE.txt`) | https://github.com/playcanvas/engine | MIT |
| Playwright | 1.66.1 | recording/verification tooling | https://playwright.dev | Apache-2.0 |

No paid assets, no third-party images/fonts/audio; graphics are
procedural, fonts are system stack. The PlayCanvas engine is bundled
only as the vendored offline runtime above (MIT).
Each bundled component must keep its copyright/licence text (and NOTICE
for Apache-2.0 where present) in the repository.
