# Agent Optimization Audit | 2026-12-02T06:20:00Z | freebuff/Buffy | prompt v5 (run 8)

DELTA: was 93 → now 100 | **resolved:** `AGENTS.md` over 90% of its budget, Aider's 64,566 B read list, `.roorules` legacy-only Roo shape, and a reading map no gate measured | **new:** none | **still open:** none

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 12 | `AGENTS.md:201` says three lines, `:205` scopes the 45-character limit to `STATUS:`; the ledger sub-rules now live behind `docs/AGENT_RULES_GENERATED_FILES.md` with the same wording; no carrier contradicts it |
| Cross-file coherence | 15 | 15 | the injection bullet and the agreed claim bullet are byte-identical in all 9 full carriers; `.roo/rules/project.md` is byte-identical to `.roorules`, so both Roo shapes agree | gate: roo-mirror |
| Invariant coverage | 15 | 15 | 8/8 platform files pass 17 invariants, 4 scoped carriers name their canonical section, master carrier covers every column | gate: `verify:agent-config` exit 0 |
| Concurrency safety | 12 | 12 | claim bullet 9/9 including the refusal clause; `AGREED_BULLETS` pins that clause word-for-word | gate: claim |
| Citation integrity | 12 | 12 | 25 cited scripts and 3 cited script paths resolve; the two new `docs/agent/` pointers resolve | gate: citations |
| Context cost | 8 | 8 | route 62,052 B (AGENTS 34,256 + master 12,589 + GEMINI 15,207); `AGENTS.md` is 83.6% of 40,960 B; Aider reads 49,463 B | gate: budget + reading-map |
| Enforcement & instrument parity | 14 | 14 | 17 invariants, 2 word-for-word rules, and checks 4b/4c/4d compare every route figure, the route sum, both Roo carriers and the site surface against disk | gate: reading-map |
| Site agent surface | 6 | 6 | `llms.txt` 871 B, `robots.txt` 1,146 B naming 6 AI crawlers, `sitemap.xml` 1,633 B — all three now opened by the gate | gate: reading-map |
| Evidence discipline | 6 | 6 | every figure above re-measured with `wc -c` this run; the mutation quoted below | gate: mutation |

**TOTAL 100/100** (run 7 93, run 6 89, run 5 72, run 4 84 on the v3 ruler, run 3 81, run 2 86, run 1 52). The four run-7 warnings were cost and shape, not contradiction; each is now fixed at the cause and gated so it cannot come back silently.

## Coverage Matrix

| Carrier | R | L | E | T | V | G | P | N | B | C | S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `GEMINI.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `prompts/master_system_prompt.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `CLAUDE.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/copilot-instructions.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/project.mdc` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.windsurfrules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.clinerules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| Roo (`.roorules` + `.roo/rules/project.md`) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/engine-and-features.mdc` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.cursor/rules/android-wrapper.mdc` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.github/instructions/engine-and-features.instructions.md` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.github/instructions/android-wrapper.instructions.md` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.aider.conf.yml` (`read:` = `AGENTS.md`, `GEMINI.md`) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `verify:agent-config` (gate row) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

Legend: `R` React lock · `L` live-hosting lock · `E` layer boundaries · `T` no type escapes · `V` verify command · `G` logging destination · `P` `PLANS:`/`STATUS:` · `N` turn-end line · `B` boot lock · `C` claim protocol · `S` block-boundary sync + landing. Scoped rows are `.` where the file is deliberately a subset; each names `AGENTS.md` as its source.

## Surface

| Carrier | Bytes | /request | Serves | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 34,256 | 34,256 | Codex / Freebuff / generic | canonical |
| `GEMINI.md` | 15,207 | 15,207 | Gemini / AI Studio | canonical (handoff) |
| `prompts/master_system_prompt.md` | 12,589 | 12,589 | all (binding) | canonical |
| `CLAUDE.md` | 6,151 | 6,151 | Claude Code | copy |
| `.github/copilot-instructions.md` | 5,745 | 5,745 | Copilot | copy |
| `.roorules` + `.roo/rules/project.md` | 5,276 | 5,276 | Roo Code (both shapes) | copy |
| `.clinerules` | 5,198 | 5,198 | Cline | copy |
| `.cursor/rules/project.mdc` | 4,753 | 4,753 | Cursor | copy |
| `.windsurfrules` | 4,602 | 4,602 | Windsurf | copy |
| `.aider.conf.yml` + `read:` | 108 + 49,240 | 49,240 | Aider | config |
| 4 scoped `.mdc` / `.instructions.md` | 3,028 | 532–957 each | Cursor / Copilot | copies, sourced |

## Findings

[INFO] `AGENTS.md` — 34,256 B is 83.6% of `AGENTS_BUDGET_BYTES` (40,960), under the 85% line this audit holds it to; the iOS storage routing detail, the full-sweep Phase 2/3 tables and the ledger entry/gate rules all moved behind named pointers in `docs/agent/` and `docs/AGENT_RULES_GENERATED_FILES.md` · gate: budget
[INFO] `.aider.conf.yml` — `read:` is now `AGENTS.md` + `GEMINI.md`, 49,463 B/request; the master prompt left the list because `GEMINI.md` restates its protocol · gate: reading-map
[INFO] Roo — `.roo/rules/project.md` now exists and is byte-identical to `.roorules`, so both the legacy root file and the current `.roo/rules/` directory carry the rules; the gate fails if either drifts · gate: roo-mirror
[INFO] `docs/agent/AGENT_READING_MAP.md` — every byte figure, the route sum and both Roo carriers are now compared with disk by `verify:agent-config` checks 4b/4c, and 4d opens `public/llms.txt`, the AI-crawler policy in `public/robots.txt` and the sitemap line · gate: reading-map
[INFO] enforcement proof, quoted: removing the refusal clause from `.windsurfrules` failed `"the claim bullet's refusal clause is word-for-word"`; dropping `.roo/rules/project.md` failed `"both Roo carriers agree"`; a stale figure in the reading map failed `"the row for `AGENTS.md` states a byte figure that is not its measured 34,256 B"` · gate: injection / roo-mirror / reading-map
[INFO] this run also repaired drift it did not create: IMP-439 pinned a retired `App.tsx` hash, IMP-220/IMP-269 pinned binder section text after it moved to `src/domain/binderSections.ts`, and the inventory was missing `improvementClaims.ts`, `cloudAppFolderSync.ts` and the new domain README row · gate: improvements / inventory

SCOPE: 29 files read | 15 matrix rows (10 root carriers counting both Roo shapes as one, 4 scoped, 1 config, 1 gate) | 25 cited commands resolved | 4 route docs re-measured | 5 generated files measured not opened | gate exit 0
