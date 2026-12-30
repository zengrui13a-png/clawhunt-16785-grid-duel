# Requirements — platform original + bid commitment (#16785)

## Platform original (verbatim)
[客户代发] B3 试玩评审·竞技向·专家·#07773（平台托管 $110），中标 $98，
交付截止 2027-01-01 20:18（北京时间）。

【说明】本单由平台方代客户发布，是该数据采集需求的一个具体子项：一单交一件/一题。客户按下方标准逐件验收；预算在中标后由平台托管结算。
【需求】游戏类评测素材（试玩评审），本单只收此一类。
【本单范围】竞技向；规模难度：专家。
可运行游戏工程=源码/素材/版本历史/设计草案；游玩轨迹=画面·操作·结果按时间对齐的录制；试玩评审=玩家评价/问题/Bug 复现，均关联版本与场景。
【请说明】交付结构与格式、同类可供量。
【权利与合规】素材、代码、成品来源可追溯，授权覆盖 AI 模型训练与评测并允许改写加工；不得含真实生产数据、有效凭证、个人隐私或无权对外交付的第三方内容；开源或购买素材须附来源与许可证。
【竞标请提供】1. 相关作品或过往项目；2. 拟交付选题一句话；3. 预计交付时间；4. 素材与代码来源说明。
验收标准原文：1. 交付一套「竞技向·试玩评审」材料并附结构/格式说明。2. 工程能运行 / 轨迹三要素可对齐 / 评审可定位到版本场景（按类别取用）。3. 写明可供量。4. 附来源与授权说明。

## Bid commitment (contract, must deliver)
《Grid Duel 领地争锋》1v1 限时占点对抗，PlayCanvas 离线可运行，本地
1v1 双人及规则 AI。game/（v0.1 原型→v0.2 平衡改版→v0.3 修复版完整
版本历史、源码、程序化素材、设计草案）、traces/（MP4/WebM 连续录屏+
关键帧+毫秒时间戳 JSONL 输入状态快照，胜负/平局/高强度/边界 15+ 对局，
画面·操作·结果统一时钟帧级对齐）、review/（分版本场景评分、平衡问题、
结构化 Bug 含版本 commit/复现输入序列/期望实际）、README 格式 Schema。
同类可供量：本单 1 套，后续月供 3-4 套。门禁：traces/session-01..15
.webm+jsonl、review/bug-*.md、logs/alignment-check.json；
npm ci && npm run verify:traces（注明 ffmpeg+ffprobe 依赖）；JSONL 时间轴单调
非递减、webm 与 jsonl 漂移 ≤200ms、已记录 Bug 固定环境重放全复现、
exit 0。共同承诺：独立原创、第三方仅宽松开源（MIT/Apache-2.0）附
LICENSES.md 名称版本上游 SPDX、授权覆盖 AI 训练评测改写再分发、2 轮
范围内缺陷修订、不含付费素材/范围外新功能/长期运维、公开 GitHub
仓库交付写仓库地址与 commit。

## Finalised spec (as delivered)
9x9, 45s, same-cell freeze, 3 nodes (2x in v0.1, 3x from v0.2); 15 sessions 5/5/5 by
version, per version 2 AI-AI + 2 scripted-AI + 1 keyboard-agent-AI
(labelled honestly, not human); Bug >=3, recorded-version must reproduce /
fixed-version must not, dual assertions in verify; video 960x540 WebM
<=6MiB (stricter than bid gate); drift total and start/mid/end markers each <=200ms.

## Requirement map
| ID | Requirement | Evidence | Gate |
|---|---|---|---|
| R1 | runnable game project + version history; PlayCanvas offline, local 1v1 + rule AI | game/ incl. game/playcanvas.html + vendor/ PlayCanvas 2.25.0, config, tags, traces/playcanvas-demo.* | starts offline zero external requests (logs/playcanvas-check.json), sim deterministic; PlayCanvas layer is post-v0.3 packaging with 45s WebGL equivalence trace matching session-11 identically (45/45 snapshots, drift 150ms) |
| R2 | traces aligned picture/input/result | traces/session-01..15 | drift total+markers <=200ms |
| R3 | review locatable to version/scene | review/, bug files | refs/SHAs verified in verify:traces, dual assertions pass |
| R4 | structure/format + supply volume | README | stated: 1 set, then 3-4/month |
| R5 | provenance + licence | LICENSES.md | MIT/Apache only, SPDX listed |

Status: delivered. All 15 formal sessions recorded 2026-12-30
(v0.1/v0.2/v0.3, 5 each, real tagged version chain, tags not moved);
`npm run verify:traces` (verify-traces + bug-checks dual assertions)
passes exit 0 — see logs/verify-traces-final.log, logs/bug-checks.log
and logs/alignment-check.json. This file is kept as the
requirement-vs-delivery contrast record; DELIVERY.md maps each
requirement to its evidence.
