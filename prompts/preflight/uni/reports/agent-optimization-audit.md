# Agent Optimization Audit | 2026-12-24T03:55:00Z | freebuff | prompt v7

DELTA: was 97 → now 93 | resolved: the reading map's "carrier" wording, the digest headroom warning | new: `AGENTS.md` at 86.4% of its budget, two header-stamp drifts (reading map, four scoped primers), unguarded 139,276 B `decisions.json`, stale audit prompt/readme, engine scoped globs on removed `src/engine` / `src/features`, two stale prose claims on the survey page | still open: none

## Verdict
SCORE 93/100 | FLAG (flagged=7 unresolved=7)

No HIGH finding: no gate is bypassed and the four permitted commands pass. Seven WARNs remain, each a one-line fix the gate does not read; five sit outside the owner-call `AGENTS.md` trim.

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 10 | one canonical file; `AGENTS.md` stamp 2026-12-22 = `git log -1 --format=%cs`; reading map stamp 2026-12-22 vs last commit 2026-12-24, four scoped files 2026-12-08 vs 2026-12-20 |
| Cross-file coherence | 15 | 14 | no retired protocol or contradicting opener; audit prompt/readme still describe the pre-user-terms tree; survey page says two pinned bullets, gate pins one |
| Invariant coverage | 15 | 14 | gate: 7 full-rule files carry 15 invariants and the 1 agreed bullet, 4 scoped files name their section and hard stops; engine scoped globs match no file |
| Concurrency safety | 12 | 12 | `PLANS: mine=… claimed=<n> open=<n>` and the wire claim protocol reach every primer through `AGENTS.md` §7 and `WORK_ORDER_PROTOCOL.md` |
| Citation integrity | 12 | 11 | gate resolves 18 cited scripts and 0 cited script paths; survey page's "understates … by 120" does not equal 20,724 − 20,641 = 83 |
| Context cost | 8 | 7 | `AGENTS.md` 20,724 B = 86.4% of 24,000 B (3,276 B headroom); first-read set 40,368 B, +`GEMINI.md` 44,259 B, +`FREEBUFF.md` 49,025 B, all under 54,925 B floor; digest 1,774 B |
| Enforcement & instrument parity | 14 | 13 | budget, skip table, digest, Roo twin, Aider `read:`, scoped canonical line/hard stops, 11 renders all fail the gate; stamps, globs, prompt counts and the missing `decisions.json` row are unread |
| Site agent surface | 6 | 6 | `llms.txt`, robots AI-crawler policy + Sitemap, canonical/sitemap, JSON-LD and one runtime `h1` unchanged from run 12, gate exit 0 |
| Evidence discipline | 6 | 6 | every figure below is a `wc -c`, `git log`, or gate line from this run; the one absence quotes its search |

**TOTAL 93/100** (run 12 97, run 11 86, run 10 88, run 9 91, run 8 100, run 7 93, run 6 89).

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

Surface, `wc -c` this run: `AGENTS.md` 20,724 · `prompts/master_system_prompt.md` 12,938 · `FREEBUFF.md` 8,657 · `GEMINI.md` 3,891 · `.github/copilot-instructions.md` 2,745 · `CLAUDE.md` 2,510 · `.roorules` and `.roo/rules/project.md` 2,429 each · `.windsurfrules` 2,391 · `.clinerules` 2,304 · `.cursor/rules/engine-and-features.mdc` 1,650 · `.github/instructions/engine-and-features.instructions.md` 1,512 · `.cursor/rules/android-wrapper.mdc` 1,434 · `.github/instructions/android-wrapper.instructions.md` 1,246 · `.cursor/rules/project.mdc` 932 · `.aider.conf.yml` 109. Sources and route pages: `docs/agent/rules/ENGINE_DIGEST.md` 1,774 · `docs/agent/rules/AGENT_READING_MAP.md` 3,859 · `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` 29,690 · `docs/agent/README.md` 199,619 · `docs/FULL_SWEEP_SKILL.md` 10,541 · `.github/structure.txt` 12,048. User-terms: `USER_TERMS.md` 663 · `HOUSEKEEPING.md` 6,043 · `WORK_ORDER_PROTOCOL.md` 17,207 · `LANDING.md` 37,059 · `FULL_SWEEP_RUNBOOK.md` 14,800. Measured, not opened: `docs/decisions/decisions.json` 139,276 · `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md` (skip-table rows measured by the gate).

| Surface | Bytes | Per-request load | Platform | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 20,724 | 20,724 | every platform that auto-loads it | canonical, hand-written |
| `prompts/master_system_prompt.md` + `USER_TERMS.md` + `HOUSEKEEPING.md` | 19,644 | +19,644 on the `rules:load` route = 40,368 | all | canonical, protected |
| `GEMINI.md` | 3,891 | 40,368 + 3,891 = 44,259 | Gemini / AI Studio / Antigravity | generated delta |
| `FREEBUFF.md` | 8,657 | 40,368 + 8,657 = 49,025 | Freebuff | generated delta, pointer-loaded |
| Aider `read:` set | 24,615 | 24,615 | Aider | two canonical files |
| `CLAUDE.md` / `.github/copilot-instructions.md` | 2,510 / 2,745 | 2,510 / 2,745 | Claude Code / Copilot | generated digest + delta |
| `.windsurfrules` / `.clinerules` | 2,391 / 2,304 | 2,391 / 2,304 | Windsurf / Cline | generated digest + delta |
| `.roorules` + `.roo/rules/project.md` | 2,429 each | 2,429 | Roo Code, old and current | generated, byte-identical |
| `.cursor/rules/project.mdc` | 932 | 932 | Cursor | generated delta |
| four scoped rule files | 1,246–1,650 | 1,246–1,650, only while matching files are open | Cursor / Copilot | hand-written scoped |
| `docs/agent/rules/ENGINE_DIGEST.md` | 1,774 | embedded in 9 primers | — | generation source |
| `scripts/verify-agent-config.ts` | — | — | — | the instrument |

Ceilings from `scripts/regen-agent-config.ts` / `scripts/verify-agent-config.ts`: `AGENTS_BUDGET_BYTES` 24,000, `AGENTS_HEADROOM_BYTES` 1,000, aggregate demotion floor 54,925 B, `DIGEST_CAP_BYTES` 2,500 with 200 B reserve. Gate says 11 generated files match (9 primers + reading map + survey page). `npm run rules:load`, `verify:agent-config`, `regen:agent-config -- --check` and `preflight:lint` all exit 0; `verify:agent-doc-links` exits 1 only on the three `packages/engine/...` links without the engine submodule checked out.

Findings, ordered by severity:

HIGH: none.

[WARN] `AGENTS.md` — 20,724 B is 86.4% of the 24,000 B budget (above the 85% line, 3,276 B headroom; the next policy paragraph spends it) → trim at least 324 B behind a pointer · gate: none (gate fails only over 23,000 B)
[WARN] `docs/agent/rules/AGENT_READING_MAP.md` — stamp says `Last-Edited: 2026-12-22` but `git log -1 --format=%cs` is 2026-12-24 → set the stamp to 2026-12-24 · gate: none (rule 31 unread)
[WARN] `.cursor/rules/android-wrapper.mdc`, `.cursor/rules/engine-and-features.mdc`, `.github/instructions/android-wrapper.instructions.md`, `.github/instructions/engine-and-features.instructions.md` — all four say `Last-Edited: 2026-12-08`, last commit 2026-12-20 (they are hand-written; `regen-agent-config` only measures them in the survey table) → stamp the four files 2026-12-24 · gate: none
[WARN] `docs/decisions/decisions.json` — 139,276 B generated ledger (over the 64 KB read-risk line) named by `AGENTS.md` §1 and the map §3 as the place to look up a decision with no "measure, do not open whole" guard; opening it costs ≈34.8k tokens → add a measured skip-table row (or one guard line) and keep the gate's 3 rows in step · gate: none (skip table checks rows present, not missing ledgers unless in `SKIP_TABLE_LEDGERS`)
[WARN] `prompts/preflight/uni/run/agent-optimization-audit.md` + `prompts/preflight/uni/run/read/agent-optimization-audit-readme.md` — dated 2026-12-08; say nine generated primers while the gate counts 11 generated files; scope/reads lists predate `docs/user-terms/` moves and the `rules:load` set (`master_system_prompt.md`, `USER_TERMS.md`, `HOUSEKEEPING.md`); §3 still says "Never read `IMPROVEMENTS.md`" → refresh both files' paths, lists, counts and dates · gate: none
[WARN] `.cursor/rules/engine-and-features.mdc` + `.github/instructions/engine-and-features.instructions.md` — frontmatter `globs`/`applyTo` name `src/engine/**` and `src/features/**`, directories that no longer exist (engine lives in `packages/engine`; only `src/utils/**` resolves), so the scoped rules never load for engine/features edits → point globs at the live paths · gate: none (gate checks needles, not glob resolution)
[WARN] `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` — says the repo pins "two bullets word-for-word (`claim`, `injection`)" while the gate's `AGREED_BULLETS` carries one (`injection`), and says a character count understates by 120 while 20,724 − 20,641 = 83 → correct both sentences · gate: none

[INFO] `docs/agent/README.md` — 199,619 B route index (338 table rows) grown by state pages; not auto-loaded, but opening it whole is a 50k-token read, so read it by section
[INFO] `.cursor/rules/project.mdc`, `GEMINI.md`, `FREEBUFF.md` — "." cells are delta-only by owner decision; the gate enforces pointer + `rules:load` (`DELTA_ONLY_INVARIANTS`); `GEMINI.md` C/S are `Y` through its `WORK_ORDER_PROTOCOL.md` pointer
[INFO] four scoped files — remaining "." cells are out of glob, not omissions: `android-wrapper/**` and `src/utils/**` cannot reach deploy workflows, boot-locked entries or a live release; each cites `AGENTS.md` §5.3/§7/§8 for the verify command and close-out
[INFO] `.aider.conf.yml` — 109 B carries `read: AGENTS.md, GEMINI.md`, `auto-lint: true`, `auto-test: false`; measured cost stays `npm run lint` (`tsc --noEmit`) per edit, not the test suite
[INFO] `src/components/PromptsDirectoryScreen.tsx` eagerly globs `/prompts/**/*.md`, but `src/domain/promptsCatalog.ts` excludes `reports/`, so this report adds 0 B to the bundle

SCOPE: 38 files read | 17 matrix rows (10 root, 4 scoped, 1 config, 1 digest, 1 gate) | 18 cited commands resolved | 4 route docs re-measured | 4 generated ledgers measured not opened | gate exit 0

## Unresolved
- `AGENTS.md` 20,724 B = 86.4% of budget — owner call; trim 324+ B behind a pointer.
- `AGENT_READING_MAP.md` stamp 2026-12-22 vs 2026-12-24 — set stamp.
- Four scoped primers stamp 2026-12-08 vs 2026-12-20 — set stamps.
- `decisions.json` 139,276 B with no measure guard — add measured skip row/line.
- Audit prompt + readme dated 2026-12-08 and stale paths/lists/counts — refresh to the tree.
- Engine scoped globs (`src/engine/**`, `src/features/**`) match no directory — repoint to `packages/engine` paths.
- Survey page says two pinned bullets and "by 120" — correct prose to one bullet and 83.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`
`prompts/preflight/uni/reports/_triage.md`

SEVERITY: crit=0 high=0 med=7 low=0 info=5
