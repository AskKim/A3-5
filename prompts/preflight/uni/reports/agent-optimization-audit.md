# Agent Optimization Audit | 2026-12-25T08:50:11Z | freebuff | prompt v7 | scorecard-job4-sweep-2026-12-25 @ 8565af041

DELTA: was 97 → now 97 | resolved: none | new: none | still open: `AGENTS.md` at 88.4% of budget; `AGENTS.md` stamp 2026-12-22 vs last commit 2026-12-24

## Verdict
SCORE 97/100 | FLAG (flagged=2 unresolved=2)

No HIGH finding: no gate is bypassed and the four permitted commands pass (`rules:load`, `verify:agent-config`, `regen:agent-config -- --check`, `gen-preflight --check`, all exit 0). Two WARNs remain: `AGENTS.md` size and stamp.

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 11 | one canonical file; reading map and four scoped files now stamp 2026-12-24 and match their last commit; `AGENTS.md` says 2026-12-22 but `af7e625be` touched it on 2026-12-24 |
| Cross-file coherence | 15 | 15 | no retired protocol or contradicting opener; audit prompt/readme refreshed to the current tree; survey page pinned-bullet count now agrees with the gate's `AGREED_BULLETS` (`injection`) |
| Invariant coverage | 15 | 15 | gate: 7 full-rule files carry 15 invariants and 1 agreed bullet, 4 scoped files name their section and hard stops; engine scoped globs now point at `packages/engine/src/engine/**`, `packages/engine/src/features/**` and `src/utils/**` |
| Concurrency safety | 12 | 12 | `PLANS: mine=… claimed=<n> open=<n>` and the wire claim protocol reach every primer through `AGENTS.md` §7 and `WORK_ORDER_PROTOCOL.md` |
| Citation integrity | 12 | 12 | gate resolves 18 cited scripts and 0 cited script paths; survey page's "understates by 83" matches 21,212 − 21,129; reading map's 4 skip rows match their files (`EXTRACTION_INVENTORY.md` 77,243 B, `MODULES.md` 97,603 B, `KNOWLEDGE_BASE.md` 153,571 B, `docs/decisions/decisions.json` 146,341 B); `decisions.json` is back in the skip table with a grep/measure note after the 2026-12-24 reading-map change |
| Context cost | 8 | 7 | `AGENTS.md` 21,212 B = 88.4% of 24,000 B (2,788 B headroom, above the 85% line); first-read set 40,855 B, +`GEMINI.md` 44,746 B, +`FREEBUFF.md` 49,512 B, all under 54,925 B floor; digest 1,774 B |
| Enforcement & instrument parity | 14 | 13 | budget, skip table, digest, Roo twin, Aider `read:`, scoped canonical line/hard stops, 11 renders all fail the gate; stamps, glob literals and prose counts are still unread |
| Site agent surface | 6 | 6 | `llms.txt`, robots AI-crawler policy + Sitemap, canonical/sitemap, JSON-LD and one runtime `h1` unchanged from run 12, gate exit 0 |
| Evidence discipline | 6 | 6 | every figure below is a `wc -c`, `git log`, or gate line from this run; the one absence quotes its search |

**TOTAL 97/100** (run 14 97, run 13 97, run 12 97, run 11 86, run 10 88, run 9 91, run 8 100, run 7 93, run 6 89).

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

Surface, `wc -c` this run: `AGENTS.md` 21,212 · `prompts/master_system_prompt.md` 12,938 · `FREEBUFF.md` 8,657 · `GEMINI.md` 3,891 · `.github/copilot-instructions.md` 2,745 · `CLAUDE.md` 2,510 · `.roorules` and `.roo/rules/project.md` 2,429 each · `.windsurfrules` 2,391 · `.clinerules` 2,304 · `.cursor/rules/engine-and-features.mdc` 1,746 · `.github/instructions/engine-and-features.instructions.md` 1,608 · `.cursor/rules/android-wrapper.mdc` 1,434 · `.github/instructions/android-wrapper.instructions.md` 1,246 · `.cursor/rules/project.mdc` 932 · `.aider.conf.yml` 109. Sources and route pages: `docs/agent/rules/ENGINE_DIGEST.md` 1,774 · `docs/agent/rules/AGENT_READING_MAP.md` 4,085 · `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` 29,732 · `docs/agent/README.md` 255,822 · `docs/FULL_SWEEP_SKILL.md` 10,541 · `.github/structure.txt` 12,048. User-terms: `USER_TERMS.md` 663 · `HOUSEKEEPING.md` 6,042 · `WORK_ORDER_PROTOCOL.md` 17,207 · `LANDING.md` 37,849 · `FULL_SWEEP_RUNBOOK.md` 14,800. Audit prompt/readme: `agent-optimization-audit.md` 32,853 · `agent-optimization-audit-readme.md` 6,808. Measured, not opened: `docs/decisions/decisions.json` 146,341 B · `MODULES.md`, `EXTRACTION_INVENTORY.md`, `KNOWLEDGE_BASE.md` (4 skip-table rows measured by the gate, including decisions).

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

Re-checked 2026-12-25 at `8565af041`: `rules:load`, `verify:agent-config`, `regen:agent-config -- --check` and `node prompts/preflight/uni/scripts/gen-preflight.mjs --check` all exit 0; `AGENTS.md` remains 21,212 B with stamp 2026-12-22 vs last commit 2026-12-24; the reading map is 4,085 B, `Last-Edited: 2026-12-24`, and carries 4 skip rows (`EXTRACTION_INVENTORY.md` 77,243 B, `MODULES.md` 97,603 B, `KNOWLEDGE_BASE.md` 153,571 B, `docs/decisions/decisions.json` 146,341 B), all matching their files; `docs/agent/README.md` is 255,822 B; the two WARNs below are unchanged. Changes since `10e732051`: the reading map changed (decisions skip row restored with a grep/measure note, MODULES and KNOWLEDGE rows refreshed, `start:here` line added), `package.json` and lockfile only pinned dependency versions, and state/route pages changed; none of the rule primers, prompts or gate changed.

Findings, ordered by severity:

HIGH: none.

[WARN] `AGENTS.md` — 21,212 B is 88.4% of the 24,000 B budget (above the 85% line, 2,788 B headroom; the 2026-12-24 reports-not-screenshots paragraph spent 488 B) → trim at least 812 B behind a pointer to return under 85% · gate: none (gate fails only over 23,000 B)
[WARN] `AGENTS.md` — header says `Last-Edited Timestamp: 2026-12-22` but `git log -1 --format=%cs` is 2026-12-24 (`af7e625be` added the reports-not-screenshots rule) → set the stamp to 2026-12-24 · gate: none (rule 31 unread)

[INFO] `docs/agent/README.md` — 255,822 B route index grown by state pages; not auto-loaded, but opening it whole is a 60k-token read, so read it by section
[INFO] `.cursor/rules/project.mdc`, `GEMINI.md`, `FREEBUFF.md` — "." cells are delta-only by owner decision; the gate enforces pointer + `rules:load` (`DELTA_ONLY_INVARIANTS`); `GEMINI.md` C/S are `Y` through its `WORK_ORDER_PROTOCOL.md` pointer
[INFO] four scoped files — remaining "." cells are out of glob, not omissions: `android-wrapper/**` and `src/utils/**` cannot reach deploy workflows, boot-locked entries or a live release; each cites `AGENTS.md` §5.3/§7/§8 for the verify command and close-out
[INFO] `.aider.conf.yml` — 109 B carries `read: AGENTS.md, GEMINI.md`, `auto-lint: true`, `auto-test: false`; measured cost stays `npm run lint` (`tsc --noEmit`) per edit, not the test suite
[INFO] `src/components/PromptsDirectoryScreen.tsx` eagerly globs `/prompts/**/*.md`, but `src/domain/promptsCatalog.ts` excludes `reports/`, so this report adds 0 B to the bundle

SCOPE: 39 files read | 17 matrix rows (10 root, 4 scoped, 1 config, 1 digest, 1 gate) | 18 cited commands resolved | 4 route docs re-measured | 4 generated ledgers measured not opened | gate exit 0

## Unresolved
- `AGENTS.md` 21,212 B = 88.4% of budget — owner call; trim 812+ B behind a pointer.
- `AGENTS.md` stamp 2026-12-22 vs last commit 2026-12-24 — set the stamp.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`

SEVERITY: crit=0 high=0 med=2 low=0 info=5
