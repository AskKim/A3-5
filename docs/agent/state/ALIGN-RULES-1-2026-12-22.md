SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ALIGN-RULES-1 — four AGENTS.md rule conflicts aligned — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `ALIGN-RULES-1`. Fix four rule conflicts in `AGENTS.md` so the loaded-first page agrees with the rule pages that own the rule, from Casey's read-only finding `docs/agent/findings/AGENTS_MD_FRESH_EYES_2026-12-22.md` (breaks 6, 7, 8 and 10).
**Base:** fresh `origin/main` `33163273c`.
**Rule pages untouched:** `WORK_ORDER_PROTOCOL.md` and `ASSISTANT_ROUND.md` are the record. Only `AGENTS.md` and one line of `AI_STUDIO_FAST_BOOT.md` changed.

## PART 1 — FOR HUMANS

All four edits now point at the rule page instead of restating a shorter and different rule.

| # | Edit in `AGENTS.md` | Aligns to |
| --- | --- | --- |
| 1 | §7, line 144: `PLANS:` example is `PLANS: mine=<topic\|none> claimed=<n> [quiet=<n>] open=<n>`, exact spacing and order, and names `NO PENDING WORK` when staging holds no plan files. Points at `WORK_ORDER_PROTOCOL.md` lines 19-21, 28. | `docs/agent/rules/WORK_ORDER_PROTOCOL.md:19,21,28` |
| 2 | §7, line 147: the omission list adds `AR:` and `WO:` rounds, and a handoff-only request now replies `Saved: ...` and puts an `EXISTING INCOMPLETE:` line in the opener block instead of dropping the whole block. Points at `WORK_ORDER_PROTOCOL.md` lines 44-47. | `docs/agent/rules/WORK_ORDER_PROTOCOL.md:44-47`; `docs/agent/rules/ASSISTANT_ROUND.md:43,48,56` |
| 3 | §8, line 157: `Need from you:` is the last line of every reply except an `AR:` or `WO:` round, where the owner-facing block is dropped. Cites `ASSISTANT_ROUND.md` lines 43, 48, 56. | `docs/agent/rules/ASSISTANT_ROUND.md:43,48,56` |
| 4 | §8, line 180: the omission bullet adds `AR:` and `WO:` rounds beside §7 and §0. Cites `ASSISTANT_ROUND.md` lines 48, 56. | `docs/agent/rules/ASSISTANT_ROUND.md:48,56` |

Also, in the same change set, `docs/agent/rules/AI_STUDIO_FAST_BOOT.md:29` now teaches `PLANS: mine=<topic|none> claimed=<n> [quiet=<n>] open=<n>` with the colon after `PLANS`, matching `WORK_ORDER_PROTOCOL.md:19`.

Page size: `AGENTS.md` is 22,984 B after these edits, under the 24,000 B cap.

## PART 2 — FOR AI / DEVELOPERS

- Edited lines: `AGENTS.md:144,147,148,157,180`; `docs/agent/rules/AI_STUDIO_FAST_BOOT.md:29`.
- Checks: `npm run verify:agent-config`, `npm run rules:load`, `npm run land -- --dry-run`.
- No source, test, gate, plan row, ceiling, `vite.config.ts`, `release`, `deploy-pages.yml` or Pages source changed. No new tests.
