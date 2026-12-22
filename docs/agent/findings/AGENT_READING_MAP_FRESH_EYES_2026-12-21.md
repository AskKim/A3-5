SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent reading map fresh-eyes read — 2026-12-21

**Last-Edited Timestamp:** 2026-12-22
**Job:** Fresh-eyes read of `docs/agent/rules/AGENT_READING_MAP.md`, the page every platform's agent is sent to first. Read only: no edit to the map during the read; the fix round then edited four hand-written prose spots only.
**Base:** fresh `origin/main` from `AskKim/A3-5`, `1cbd2bc49b55c5af38f3848f8698c327f90cc74d` (`1cbd2bc49`), read 2026-12-22.
**Fix round:** on fresh `origin/main` `83191f93df97ee035aaefe6383f6e9bf597d9a8c` (`83191f93d`), fixed `C04`, `C05`, `C07` and `C17` in `AGENT_READING_MAP.md`; `C14` and `C15` stay open for a decision by Kim. Kim was offered the split and said no, so the poll paragraph at lines 43-45 was not changed by her instruction.

## PART 1 — FOR HUMANS

**Short answer: the reading map has 29 checkable claims. 21 HOLD, 4 FIXED breaks, 2 open BREAKs and 2 unproven.**

The four fixed breaks:

1. **Any other brief gets the full owner block (line 27) and the self-check (line 28).** Now both carry the read-only Q&A exception from `ASSISTANT_ROUND.md:61-62` and `AGENTS.md:147`, in the page's own voice, with `ASSISTANT_ROUND.md` still winning ties at line 23.
2. **Every required file is in §1 with its measured cost (lines 16-18).** Now the sentence says every in-tree required file has a measured cost and the two outside pages are named as unmeasured. `FREEBUFF.md` (8,857 B) is now costed at line 35, and line 37 says neither `AskKim/buffy` guidance page is in this tree, so its byte cost is not measured here.
3. **Every carrier is written from `ENGINE_DIGEST.md` and `docs/agent/platforms/<name>.md` (lines 49-53).** The sentence is split: carriers that embed the engine digest read `ENGINE_DIGEST.md` plus the platform page; the three delta-only carriers (`GEMINI.md`, `FREEBUFF.md`, `.cursor/rules/project.mdc`) use only the platform page.

The two open breaks are `C14` and `C15` on the poll paragraph (lines 43-45). The paragraph was not changed: Kim was offered that split and said no. It still fits Buffy team seats only, and the wake-card line still ignores the no-card skip and the `AskKim/buffy` home.

The byte table is sound: every figure matches `wc -c` on this tip, and `scripts/regen-agent-config.ts:523-544` writes the whole block, so the numbers are generated, not typed. The three-file route total is **39,177 B** (`22,612 + 3,893 + 12,672`). The Aider total is **26,505 B** (`AGENTS.md` `22,612` + `GEMINI.md` `3,893`), which matches `.aider.conf.yml:1-3` reading `AGENTS.md` and `GEMINI.md`. No figure moved.

## PART 2 — FOR AI / DEVELOPERS

### Claims and verdicts

| ID | Page line | Claim | Verdict | Evidence |
| --- | --- | --- | --- | --- |
| `C01` | 22 | `ASSISTANT_ROUND.md` wins if the two pages disagree. | HOLD | `docs/agent/rules/ASSISTANT_ROUND.md:25` says "this page is the rule"; the page exists at the linked path. |
| `C02` | 24 | `AR:` brief → `ALIGNED` on line 1, the work order name, `complete`, rest dropped. | HOLD | `ASSISTANT_ROUND.md:47-49` gives the same shape and says `ALIGNED` is never dropped. |
| `C03` | 25 | `WO:` brief → the content report the brief asks for; owner block dropped. | HOLD | `ASSISTANT_ROUND.md:54-56` says the reply ends with the content report and the block is dropped. |
| `C04` | 27 | Any other brief → the full owner block, except a read-only Q&A round. | **FIXED** | Line 27 now carries the read-only Q&A exception from `ASSISTANT_ROUND.md:61-62` and `AGENTS.md:147`; `ASSISTANT_ROUND.md` still wins ties at line 23. |
| `C05` | 28 | Self-check: dropping `ALIGNED` on an `AR:` brief, or starting with a closing block on a brief without a trigger that is not a read-only Q&A round, is wrong. | **FIXED** | Line 28 now excludes a read-only Q&A round from the second half; the `AR:` half still matches `ASSISTANT_ROUND.md:49`. |
| `C06` | 28 | Vary briefs: never every brief a findings page; anchor `#vary-what-briefs-ask-for` exists. | HOLD | `ASSISTANT_ROUND.md:17-25` holds the rule, heading `### Vary what briefs ask for` at line 17; `verify:agent-doc-links` resolves the fragment. |
| `C07` | 16-18 | Every in-tree required file is listed in §1 with its measured cost; the two required pages outside this tree are named as unmeasured. | **FIXED** | Lines 16-18 now say that; line 35 gives `FREEBUFF.md` its 8,857 B cost and line 37 says the two `AskKim/buffy` pages are not in this tree so their byte cost is not measured here. |
| `C08` | 32 | `AGENTS.md` is loaded automatically by Codex, Freebuff and Antigravity. | HOLD | `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:27-28,69,175-176,203,259` lists those three; `AGENTS.md:27` says most tools auto-load it; row 55 says `auto-loaded`. |
| `C09` | 34 | `GEMINI.md` is the Gemini delta: a `WORK_ORDER_PROTOCOL.md` pointer plus Gemini notes. | HOLD | `docs/agent/platforms/gemini.md:12` holds the pointer; `GEMINI.md:5` is the generated delta preamble. |
| `C10` | 34 | A Freebuff session adds `FREEBUFF.md`, which `AGENTS.md` §1 points to. | HOLD | `AGENTS.md:28` points to `FREEBUFF.md`; the file exists and row 58 marks it not auto-loaded. |
| `C11` | 36 | The two `AskKim/buffy` guidance pages exist. | HOLD | External to this tree; both raw URLs returned HTTP 200 on 2026-12-22. Not pinned to this tip. |
| `C12` | 38-40 | `npm run rules:load` loads all three, prints the reply protocol, writes the receipt `verify:agent-config` compares, and a skipped load is the shortcut nothing else sees. | HOLD | `package.json:71` maps to `tsx scripts/agent-rules.ts --load`; `scripts/agent-rules.ts:48-51,111-116,125` loads the three, writes `/tmp/pf-rules-receipt.<cwd-hash>.json` and prints the protocol; `scripts/verify-agent-config.ts:328,774-818` compares the receipt and fails a dirty tree with no receipt. Ran both commands: exit 0, same path `/tmp/pf-rules-receipt.fc2b43627a89.json` and same file digests. |
| `C13` | 43 | On every poll, read `MEMORY_JOGGER.md` first. | HOLD | `docs/agent/rules/POLL_LIST.md:27` lists it first; `docs/agent/MEMORY_JOGGER.md` exists. |
| `C14` | 43-44 | All four per-assistant files in your own `AskKim/buffy` `agent/per-assistant/<your name>/` folder. | **BREAK — open, for Kim** | `AskKim/buffy` `agent/per-assistant/` holds only `bea/`, `bo/`, `casey/`, `dana/`, `nora/` and `README.md` (fetched 2026-12-22); `POLL_LIST.md:24` repeats it for every poll reader, and no A3-5 page says a work chat may skip it. Fits the five Buffy team seats only. Poll paragraph not changed: Kim was offered that split and said no. |
| `C15` | 43-45 | On every poll, read your own wake card under `team/wake/`, one file per chat named by its chat label. | **BREAK — open, for Kim** | `docs/agent/team/wake/README.md:10-12` says a card exists only when a chat has one and a chat with no card skips that read; the folder holds 0 cards (`verify:wake-cards` exit 0, `0 wake card(s)`). `POLL_LIST.md:26` and `MEMORY_JOGGER.md:31` name `AskKim/buffy` `agent/team/wake/<your seat>.md`, a different home. Poll paragraph not changed: Kim was offered that split and said no. |
| `C16` | 44-45 | A wake card holds exactly three single-line fields — wire mark, next step, proof line — gated by `verify:wake-cards`. | HOLD | `docs/agent/team/wake/README.md:15,40-48` gives the three fields; `package.json:112` maps the gate; `verify:wake-cards` ran exit 0. |
| `C17` | 49-53 | Carriers that embed the engine digest read `ENGINE_DIGEST.md` plus `docs/agent/platforms/<name>.md`; the three delta-only carriers use only the platform page. | **FIXED** | Lines 49-53 now split the sentence as stated; this matches `scripts/regen-agent-config.ts:239-247` and the `delta only` rows at lines 60-62. |
| `C18` | 53 | The byte table is generated too, so its figures cannot drift. | HOLD | `scripts/regen-agent-config.ts:523-544` builds the rows and totals; lines 606-613 replace the block between `BEGIN:AGENT_SIZES` and `END:AGENT_SIZES`; `verify:agent-config` exit 0 reports `the reading map matches 14 file(s) and its route sum`. |
| `C19` | 58-69 | Byte figures: `AGENTS.md` 22,612; master prompt 12,672; `GEMINI.md` 3,893; `FREEBUFF.md` 8,857; `.cursor/rules/project.mdc` 932; `CLAUDE.md` 2,466; `.github/copilot-instructions.md` 2,701; `.windsurfrules` 2,347; `.clinerules` 2,260; `.roorules` 2,385; `.roo/rules/project.md` 2,385; Aider `read:` list 26,505. | HOLD | `wc -c` on this tip returns every figure exactly. Aider 26,505 = `AGENTS.md` 22,612 + `GEMINI.md` 3,893, computed at `scripts/regen-agent-config.ts:537` from `.aider.conf.yml:1-3` (reads `AGENTS.md` and `GEMINI.md`). No figure moved from `1cbd2bc49`. |
| `C20` | 71 | Three-file route (`AGENTS.md` + `GEMINI.md` + master prompt) is 39,177 B. | HOLD | `22,612 + 3,893 + 12,672 = 39,177`; computed at `scripts/regen-agent-config.ts:544`. |
| `C21` | 71 | `AGENTS.md` alone must stay under 24,000 B. | HOLD | `scripts/regen-agent-config.ts:41` `AGENTS_CAP_BYTES = 24_000`; `scripts/verify-agent-config.ts:366` `AGENTS_BUDGET_BYTES = 24_000`; `AGENTS.md` is 22,612 B, 1,388 B headroom. |
| `C22` | 74-75 | Every copy names `AGENTS.md` as its canonical source. | HOLD | All nine generated carriers carry the `GENERATED by npm run regen:agent-config — edit AGENTS.md` marker at line 1 and a `Canonical source: AGENTS.md` line (for example `CLAUDE.md:1,5`, `.github/copilot-instructions.md:1,7`, `GEMINI.md:1,5`, `FREEBUFF.md:1`). |
| `C23` | 79-80 | The three ledgers together are larger than every source file in the project. | unproven | Their sum is 370,013 B (`wc -c`: 139,712 + 80,070 + 150,231), but no measurement of every source file was run here. |
| `C24` | 84-86 | Skip-table figures: `EXTRACTION_INVENTORY.md` 139,712; `MODULES.md` 80,070; `KNOWLEDGE_BASE.md` 150,231. | HOLD | `wc -c` returns 139,712, 80,070 and 150,231 on this tip; `scripts/regen-agent-config.ts` rewrites these rows too. |
| `C25` | 88-90 | `import/`, `old/`, `export/`, `docs/archive/`, `android-wrapper/` and `dist/` exist to skip. | HOLD | All five directories exist in the tree; `dist/` is absent in a clean checkout (build output, as the line says, read the source not the bundle). |
| `C26` | 88 | `old/` is never imported and never built. | unproven | No check of every import or build config was run for `old/` in this read. |
| `C27` | 94-113 | Every A3-5 file named on the page exists. | HOLD | Checked 29 paths named on the page (including `docs/agent/MEMORY_JOGGER.md`, `WORK_ORDER_PROTOCOL.md`, `PLAN_LIFECYCLE.md`, `LIVE_HOSTING_AND_TOPOLOGY.md`, `PLATFORM_SHELLS.md`, `POLL_LIST.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `FULL_SWEEP_SKILL.md`, `docs/RECEIPTS_SKILL.md`, `src/app/moduleHiderIds.ts`, `docs/decisions/decisions.json`, `.github/workflows/ci.yml`): all present. External `AskKim/buffy` paths are covered at `C11`. |
| `C28` | 117-119 | `AGENTS.md` is auto-loaded on every task and gated at 24,000 B; Antigravity truncates there and Freebuff cuts at 32 KiB. | HOLD | `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:30-34,115,151-176` records Antigravity 24,000 B measured and Codex/Freebuff 32 KiB; `scripts/verify-agent-config.ts:366,383` holds both budgets; `AGENTS.md` is 22,612 B. |
| `C29` | 119-126 | The moved detail pages exist and are pointed at: `FULL_SWEEP_RUNBOOK.md`, `AI_STUDIO_FAST_BOOT.md`, `RECEIPTS_SKILL.md`, `RULE_DETAILS.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `PLAN_LIFECYCLE.md`, `LIVE_HOSTING_AND_TOPOLOGY.md`. | HOLD | All seven paths exist; `AGENTS.md:13,19,42,108,179,186,198` points to `AI_STUDIO_FAST_BOOT`, `RULE_DETAILS`, `FULL_SWEEP_RUNBOOK` and `RECEIPTS_SKILL`, and the map's §4 links the others. |

### Counts

- Total claims: **29**
- HOLD: **21**
- FIXED: **4** (`C04`, `C05`, `C07`, `C17`)
- BREAK: **2** open for Kim (`C14`, `C15`; poll paragraph lines 43-45 left unchanged by her instruction)
- unproven: **2** (`C23`, `C26`)

### Commands run on `1cbd2bc49`

| Command | Exit code | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | Loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`; wrote `/tmp/pf-rules-receipt.fc2b43627a89.json`. |
| `npx tsx scripts/agent-rules.ts --load` | 0 | Same receipt path and same file digests. |
| `npm run verify:agent-config` | 0 | PASS — 7 full-rule files, 15 invariants, reading map matches 14 files and its route sum, Aider reads `AGENTS.md` + `GEMINI.md`, receipt current. |
| `npm run verify:poll-list` | 0 | PASS — 13 poll reads, 7 A3-5 paths exist, jogger points to `POLL_LIST.md`. |
| `npm run verify:wake-cards` | 0 | PASS — 0 wake cards in `docs/agent/team/wake/`; jogger keeps one pointer and no per-chat state. |
| `npm run verify:live-docs` | 0 | PASS — 255 docs pages named in `docs/agent/LIVE_DOCS.txt`. |
| `npm run audit:docs -- --check` | 0 | OK — 3008 files scanned, 0 findings. |
| `npm run verify:agent-doc-links` | 0 | PASS — 856 Markdown links across 242 files resolve, 138 fragments match. |
| `npm run check:doc-index` | 1 | 0 findings; exit 1 only because `REPO` / `GITHUB_REPOSITORY` is not set, so the rolling issue could not be published. |

During the read, no edit was made to `AGENT_READING_MAP.md`, source, test, plan row, `vite.config.ts` or any ceiling. The fix round edited only hand-written prose in `AGENT_READING_MAP.md` (lines 14, 16-18, 27, 28, 35, 37 and 49-53), and left the generated byte block, the skip-table rows, lines 43-45 and every other file untouched. The findings page and its index rows are the only other changes.

### Fix-round commands on `83191f93d`

| Command | Exit code | Result |
| --- | --- | --- |
| `npm run rules:load` | 0 | PASS — loaded `AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`. |
| `npm run verify:agent-config` | 0 | PASS — 11 generated files match their sources; reading map matches 14 files and its route sum. |
| `npm run verify:live-docs` | 0 | PASS — 258 docs pages named in `docs/agent/LIVE_DOCS.txt` (260 lines). |
| `npm run audit:docs -- --check` | 0 | OK — all pages have both halves; 0 findings. |
| `npm run verify:agent-doc-links` | 0 | PASS — all Markdown links and fragments resolve. |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green. |
| `npm run verify:poll-list` | 0 | PASS — 13 poll reads, 7 A3-5 paths exist, jogger points to `POLL_LIST.md`. |
| `git diff --check` | 0 | Clean. |
