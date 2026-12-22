SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ALIGN-RULES-2 — Landing Authority heading corrected — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `ALIGN-RULES-2`. Close the last open break from `docs/agent/findings/AGENTS_MD_FRESH_EYES_2026-12-22.md`, break 9: the `AGENTS.md` Landing Authority heading claimed an agent may merge to `main` itself.
**Base:** fresh `origin/main` after `34d72c24a` (previous job `ALIGN-RULES-1`).
**Rule pages untouched:** `LANDING.md` and `prompts/master_system_prompt.md` already say the truth and were not edited.

## PART 1 — FOR HUMANS

One line changed in `AGENTS.md`:

- **Line 171, heading only.** Old: `**Landing Authority — any agent may commit, push and merge to \`main\` itself.**` New: `**Landing Authority — no agent may commit, push and merge to \`main\`; use the Merge Train.**`

This matches `docs/agent/rules/LANDING.md:8,12,89` and `prompts/master_system_prompt.md:30`: `main` takes landings from one process only, the Merge Train; an agent runs `npm run land` and does not push to `main`; only `askkim-merge-train[bot]` writes `main`.

The wording keeps the literals `commit, push and merge to \`main\`` and `may commit, push and merge to \`main\`` because two gates require them: `scripts/verify-agent-config.ts:175` needs the first as a needle, and the gated row `2026-12-04-agent-protocol-doc-pins` in `docs/decisions/decisions.json` needs the second. The heading negates the old claim with "no agent may" and points to the Merge Train, without changing either gate.

The rest of the bullet on lines 171-175 is word for word. Two related lines were checked and left alone because neither claims a direct merge: "The owner's standing policy, its guardrails ..." (line 171, still true) and "so land it instead of asking" (line 174, means run `npm run land`). The guardrails were not touched.

`AGENTS.md` is 22,997 B, under the 24,000 B cap.

## PART 2 — FOR AI / DEVELOPERS

- Edited line: `AGENTS.md:171` (heading only).
- Checks: `npm run verify:agent-config`, `npm run rules:load`, `npm run land -- --dry-run`.
- No source, test, gate, ceiling, `vite.config.ts`, `release`, `deploy-pages.yml` or Pages source changed. No new tests.
