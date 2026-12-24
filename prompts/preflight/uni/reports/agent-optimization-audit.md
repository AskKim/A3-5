# Agent Optimization Audit | 2026-12-24T20:19:00Z | freebuff | prompt v7 | preflight-alpha4-sweep-2026-12-24 @ 6344e6f86

DELTA: was 93 → now 95 | resolved: reading map and four scoped header stamps, decisions.json skip row, audit prompt/readme tree refresh, engine scoped globs, survey page "understates by 83" | new: `AGENTS.md` stamp 2026-12-22 vs last commit 2026-12-24, stale `decisions.json` 139,276 B figure in the audit prompt and readme (tree 139,647 B) | still open: `AGENTS.md` at 88.4% of budget, survey page says two pinned bullets while the gate carries one (`injection`)

## Verdict
SCORE 95/100 | FLAG (flagged=4 unresolved=4)

No HIGH finding: no gate is bypassed and the four permitted commands pass (`rules:load`, `verify:agent-config`, `regen:agent-config -- --check`, `gen-preflight --check`, all exit 0). Four WARNs remain: `AGENTS.md` size and stamp, the survey page's pinned-bullet count, and the audit prompt/readme's stale decisions byte figure.

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 11 | one canonical file; reading map and four scoped files now stamp 2026-12-24 and match their last commit; `AGENTS.md` says 2026-12-22 but `af7e625be` touched it on 2026-12-24 |
| Cross-file coherence | 15 | 14 | no retired protocol or contradicting opener; audit prompt/readme refreshed to the current tree; survey page still says two pinned bullets while the gate's `AGREED_BULLETS` carries one (`injection`) |
| Invariant coverage | 15 | 15 | gate: 7 full-rule files carry 15 invariants and 1 agreed bullet, 4 scoped files name their section and hard stops; engine scoped globs now point at `packages/engine/src/engine/**`, `packages/engine/src/features/**` and `src/utils/**` |
| Concurrency safety | 12 | 12 | `PLANS: mine=… claimed=<n> open=<n>` and the wire claim protocol reach every primer through `AGENTS.md` §7 and `WORK_ORDER_PROTOCOL.md` |
| Citation integrity | 12 | 11 | gate resolves 18 cited scripts and 0 cited script paths; survey page's "understates by 83" now matches 21,212 − 21,129; audit prompt/readme still cite `decisions.json` as 139,276 B while the file and reading map say 139,647 B |
| Context cost | 8 | 7 | `AGENTS.md` 21,212 B = 88.4% of 24,000 B (2,788 B headroom, above the 85% line); first-read set 40,855 B, +`GEMINI.md` 44,746 B, +`FREEBUFF.md` 49,512 B, all under 54,925 B floor; digest 1,774 B |
| Enforcement & instrument parity | 14 | 13 | budget, skip table, digest, Roo twin, Aider `read:`, scoped canonical line/hard stops, 11 renders all fail the gate; stamps, glob literals and prose counts are still unread |
| Site agent surface | 6 | 6 | `llms.txt`, robots AI-crawler policy + Sitemap, canonical/sitemap, JSON-LD and one runtime `h1` unchanged from run 12, gate exit 0 |
| Evidence discipline | 6 | 6 | every figure below is a `wc -c`, `git log`, or gate line from this run; the one absence quotes its search |

**TOTAL 95/100** (run 12 97, run 11 86, run 10 88, run 9 91, run 8 100, run 7 93, run 6 89).

## Coverage Matrix

| Primer | R | L | E | T | V | G | P | N | B | C | S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `CLAUDE.md` (digest + delta) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `GEMINI.md` (delta) | . | . | . | . | . | . | Y | Y | . | Y | Y |
| `FREEBUFF.md` (delta, pointer-loaded) | . | Y | . | . | Y | Y | . | Y | . | . | . |
| `.clinerules` (digest + delta) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.roorules` (digest + delta) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.roo/rules/project.md` (twin) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/project.mdc` (delta) | . | . | . | . | . | . | . | . | . | . | . |
| `.windsurfrules` (digest + delta) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/copilot-instructions.md` (digest + delta) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| Aider `read:` set (`AGENTS.md` + `GEMINI.md`) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/android-wrapper.mdc` (scoped) | Y | . | . | Y | . | Y | Y | Y | Y | Y | Y |
| `.github/instructions/android-wrapper.instructions.md` (scoped) | Y | . | . | Y | . | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/engine-and-features.mdc` (scoped) | Y | . | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/instructions/engine-and-features.instructions.md` (scoped) | Y | . | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `docs/agent/rules/ENGINE_DIGEST.md` (source) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `scripts/verify-agent-config.ts` (gate) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

## Inventory

Surface, `wc -c` this run: `AGENTS.md` 21,212 · `prompts/master_system_prompt.md` 12,938 · `FREEBUFF.md` 8,657 · `GEMINI.md` 3,891 · `.github/copilot-instructions.md` 2,745 · `CLAUDE.md` 2,510 · `.roorules` and `.roo/rules/project.md` 2,429 each · `.windsurfrules` 2,391 · `.clinerules` 2,304 · `.cursor/rules/engine-and-features.mdc` 1,746 · `.github/instructions/engine-and-features.instructions.md` 1,608 · `.cursor/rules/android-wrapper.mdc` 1,434 · `.github/instructions/android-wrapper.instructions.md` 1,246 · `.cursor/rules/project.mdc` 932 · `.aider.conf.yml` 109. Sources and route pages: `docs/agent/rules/ENGINE_DIGEST.md` 1,774 · `docs/agent/rules/AGENT_READING_MAP.md` 4,028 · `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` 29,732 · `docs/agent/README.md` 220,734 · `docs/FULL_SWEEP_SKILL.md` 10,541 · `.github/structure.txt` 12,048. User-terms: `USER_TERMS.md` 663 · `HOUSEKEEPING.md` 6,042 · `WORK_ORDER_PROTOCOL.md` 17,207 · `LANDING.md` 37,849 · `FULL_SWEEP_RUNBOOK.md` 14,800. Audit prompt/readme: `agent-optimization-audit.md` 32,853 · `agent-optimization-audit-readme.md` 6,808. Measured, not opened: `docs/decisions/decisions.json` 139,647 · `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md` (skip-table rows measured by the gate).

| Surface | Bytes | Per-request load | Platform | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 21,212 | 21,212 | every platform that auto-loads it | canonical, hand-written |
| `prompts/master_system_prompt.md` + `USER_TERMS.md` + `HOUSEKEEPING.md` | 19,643 | +19,643 on the `rules:load` route = 40,855 | all | canonical, protected |
| `GEMINI.md` | 3,891 | 40,855 + 3,891 = 44,746 | Gemini / AI Studio / Antigravity | generated delta |
| `FREEBUFF.md` | 8,657 | 40,855 + 8,657 = 49,512 | Freebuff | generated delta, pointer-loaded |
| Aider `read:` set | 25,103 | 25,103 | Aider | two canonical files |
| `CLAUDE.md` / `.github/copilot-instructions.md` | 2,510 / 2,745 | 2,510 / 2,745 | Claude Code / Copilot | generated digest + delta |
| `.windsurfrules` / `.clinerules` | 2,391 / 2,304 | 2,391 / 2,304 | Windsurf / Cline | generated digest + delta |
| `.roorules` + `.roo/rules/project.md` | 2,429 each | 2,429 | Roo Code, old and current | generated, byte-identical |
| `.cursor/rules/project.mdc` | 932 | 932 | Cursor | generated delta |
| four scoped rule files | 1,246–1,746 | 1,246–1,746, only while matching files are open | Cursor / Copilot | hand-written scoped |
| `docs/agent/rules/ENGINE_DIGEST.md` | 1,774 | embedded in 9 primers | — | generation source |
| `scripts/verify-agent-config.ts` | — | — | — | the instrument |

Ceilings from `scripts/regen-agent-config.ts` / `scripts/verify-agent-config.ts`: `AGENTS_BUDGET_BYTES` 24,000, `AGENTS_HEADROOM_BYTES` 1,000, aggregate demotion floor 54,925 B, `DIGEST_CAP_BYTES` 2,500 with 200 B reserve. Gate says 11 generated files match (9 primers + reading map + survey page). `npm run rules:load`, `verify:agent-config`, `regen:agent-config -- --check` and `gen-preflight --check` all exit 0; `verify:agent-config` now reports AGENTS.md 21,212 B (2,788 B headroom), reading map 4 skip rows match their files, 18 cited scripts and 0 cited script paths.

Fixed since the 03:55Z run: reading-map and four scoped header stamps set to 2026-12-24; the reading map skip table now carries `decisions.json` 139,647 B with "measure it, never open the whole file"; the audit prompt/readme paths, counts and read lists were refreshed (commit `791b45545`); the engine scoped globs now name `packages/engine/src/engine/**`, `packages/engine/src/features/**` and `src/utils/**` (commit `2ee1def64`); the survey page's "understates" sentence now says 83.

Findings, ordered by severity:

HIGH: none.

[WARN] `AGENTS.md` — 21,212 B is 88.4% of the 24,000 B budget (above the 85% line, 2,788 B headroom; the 2026-12-24 reports-not-screenshots paragraph spent 488 B) → trim at least 812 B behind a pointer to return under 85% · gate: none (gate fails only over 23,000 B)
[WARN] `AGENTS.md` — header says `Last-Edited Timestamp: 2026-12-22` but `git log -1 --format=%cs` is 2026-12-24 (`af7e625be` added the reports-not-screenshots rule) → set the stamp to 2026-12-24 · gate: none (rule 31 unread)
[WARN] `docs/agent/rules/PLATFORM_RULES_FINDINGS.md:35` — says the repo pins "two bullets word-for-word (`claim`, `injection`)" while the gate's `AGREED_BULLETS` carries one (`injection`); the "understates … by 120" sentence at :198-199 is now correct (21,212 − 21,129 = 83) → correct the bullet count to one · gate: none
[WARN] `prompts/preflight/uni/run/agent-optimization-audit.md:43` and `prompts/preflight/uni/run/read/agent-optimization-audit-readme.md:29` — still state `docs/decisions/decisions.json` is 139,276 B while the file and the reading map skip row measure 139,647 B (371 B drift) → update both figures to 139,647 B or point at the skip row · gate: none (rule 30 unread)

[INFO] `docs/agent/README.md` — 199,619 B route index (338 table rows) grown by state pages; not auto-loaded, but opening it whole is a 50k-token read, so read it by section
[INFO] `.cursor/rules/project.mdc`, `GEMINI.md`, `FREEBUFF.md` — "." cells are delta-only by owner decision; the gate enforces pointer + `rules:load` (`DELTA_ONLY_INVARIANTS`); `GEMINI.md` C/S are `Y` through its `WORK_ORDER_PROTOCOL.md` pointer
[INFO] four scoped files — remaining "." cells are out of glob, not omissions: `android-wrapper/**` and `src/utils/**` cannot reach deploy workflows, boot-locked entries or a live release; each cites `AGENTS.md` §5.3/§7/§8 for the verify command and close-out
[INFO] `.aider.conf.yml` — 109 B carries `read: AGENTS.md, GEMINI.md`, `auto-lint: true`, `auto-test: false`; measured cost stays `npm run lint` (`tsc --noEmit`) per edit, not the test suite
[INFO] `src/components/PromptsDirectoryScreen.tsx` eagerly globs `/prompts/**/*.md`, but `src/domain/promptsCatalog.ts` excludes `reports/`, so this report adds 0 B to the bundle

SCOPE: 39 files read | 17 matrix rows (10 root, 4 scoped, 1 config, 1 digest, 1 gate) | 18 cited commands resolved | 4 route docs re-measured | 4 generated ledgers measured not opened | gate exit 0

## Unresolved
- `AGENTS.md` 21,212 B = 88.4% of budget — owner call; trim 812+ B behind a pointer.
- `AGENTS.md` stamp 2026-12-22 vs last commit 2026-12-24 — set the stamp.
- `PLATFORM_RULES_FINDINGS.md:35` says two pinned bullets while the gate carries one — correct prose to one (`injection`).
- Audit prompt + readme cite `decisions.json` 139,276 B vs measured 139,647 B — update the figure.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`

SEVERITY: crit=0 high=0 med=4 low=0 info=5
