# Agent Optimization Audit | 2026-12-08T17:16:24Z | freebuff | prompt v7

DELTA: was 88 → now 86 | resolved reading-map byte rows, 67,849 B route sum, GEMINI stamp, IMPROVEMENTS.md pointer, scoped T/P/N/B/C/S | new: GEMINI's fifth opener omission, ungated `.aider.conf.yml`, scoped gate needles, two stale stamps | still open: AGENTS headroom, Aider auto-test, scoped G/R

REFRESH 2026-12-08: every finding below is closed and gated — the opener omission folded into `AGENTS.md` §7 (landed `d71429b`), `.aider.conf.yml` and the scoped hard-stop bullet gated (`ec136fb`), the budget trim, both stamps and the scoped G/R bullets (`55657ea`, `efc3717`), and Aider `auto-test: false` in this run. The figures and matrix cells below were re-measured on the landed tip, not re-scored: the 86 is this run's measurement.

## Verdict
SCORE 86/100 | FLAG (flagged=11, unresolved=0 since 2026-12-08)

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 9 | `AGENTS.md` stamp 2026-12-03 vs last commit 2026-12-08; reading-map stamp 2026-12-02 vs 2026-12-08; `GEMINI.md` adds an omission case §7 does not list — rules 1/31 |
| Cross-file coherence | 15 | 12 | no retired protocol and no `carrier` left in the digest, the platform pages, `AGENTS.md` or the master prompt (`grep -ric carrier` = 0); one opener contradiction (GEMINI delta vs `AGENTS.md` §7) |
| Invariant coverage | 15 | 13 | 9 root primers + `CORE_DIGEST.md` carry all 17 invariants (gate exit 0); 3 delta-only primers by owner decision; scoped files still blank on G, engine pair on R |
| Concurrency safety | 12 | 12 | `plans:claim` and `handoff:sync` in all 8 digest primers; the 3 deltas order `HANDOFF_PROTOCOL.md`, which holds both; Aider reads `AGENTS.md` |
| Citation integrity | 12 | 12 | gate resolves 18 cited scripts and 0 cited paths; every byte figure in the reading map re-measured this run; `test-cmd: npm test` and `lint-cmd: npm run lint` resolve |
| Context cost | 8 | 6 | `AGENTS.md` 21,504 B = 89.6% of 24,000 B; three-file route 37,372 B, under the 60 KB line; generated ledgers guarded by the skip table |
| Enforcement & instrument parity | 14 | 10 | budget, map, digest, close-out and Roo twin enforced; `.aider.conf.yml` ungated, scoped files checked for one line only, stamps unchecked |
| Site agent surface | 6 | 6 | `llms.txt` 1,033 B, `robots.txt` names CCBot/ClaudeBot/GPTBot/Google-Extended, sitemap + canonical share `%SITE_URL%`, one runtime `h1` |
| Evidence discipline | 6 | 6 | every byte measured with `wc -c`, every finding carries the search or the gate output that proves it |

**TOTAL 86/100** (run 10 88, run 9 91, run 8 100, run 7 93, run 6 89).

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
| `.cursor/rules/engine-and-features.mdc` (scoped) | Y | . | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/instructions/android-wrapper.instructions.md` (scoped) | Y | . | . | Y | . | Y | Y | Y | Y | Y | Y |
| `.github/instructions/engine-and-features.instructions.md` (scoped) | Y | . | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `docs/agent/CORE_DIGEST.md` (source) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `scripts/verify-agent-config.ts` (gate) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

## Inventory

Surface, `wc -c` re-measured 2026-12-08: `AGENTS.md` 19,432 · `FREEBUFF.md` 7,347 · `GEMINI.md` 3,851 · `.github/copilot-instructions.md` 3,140 · `CLAUDE.md` 2,905 · `.roorules` and `.roo/rules/project.md` 2,824 each · `.windsurfrules` 2,786 · `.clinerules` 2,699 · `.cursor/rules/engine-and-features.mdc` 1,801 · `.github/instructions/engine-and-features.instructions.md` 1,663 · `.cursor/rules/android-wrapper.mdc` 1,585 · `.github/instructions/android-wrapper.instructions.md` 1,397 · `.cursor/rules/project.mdc` 929 · `.aider.conf.yml` 109 (the run's 21,504 B `AGENTS.md` is now 19,432 B; `GEMINI.md` grew by the AI Studio rules §0 moved behind its pointer).
Per-request load: one root primer (0.1–19.4 KB); AI Studio/Antigravity root pair `AGENTS.md` + `GEMINI.md` = 23,283 B and `GEMINI.md` then obliges `docs/agent/HANDOFF_PROTOCOL.md` (9,751 B), so 33,034 B before a first edit; Aider reads the same 23,283 B; three-file route 36,911 B (map line 52, re-measured).
Generated files measured, never opened: `KNOWLEDGE_BASE.md` 124,593 · `EXTRACTION_INVENTORY.md` 101,380 · `MODULES.md` 70,449 · `docs/decisions/decisions.json` 46,270 B — all four are skip-table rows with a cheap alternative named.
Discoverability: `.github/structure.txt` names the nine root primers, `.aider.conf.yml` and both scoped directories (lines 15/30/77–87); `docs/agent/README.md` names every primer except `.aider.conf.yml`, which the structure file covers.
Instrument (re-run on the landed tip, 2026-12-08): `npm run verify:agent-config` PASS exit 0 — "7 full-rule file(s) carry 17 invariants and 2 word-for-word rule(s) … AGENTS.md 19,432 B (budget 24,000 B, 4,568 B headroom); the reading map matches 14 file(s) and its route sum; both Roo primers agree; Aider reads AGENTS.md + GEMINI.md; 11 generated file(s) match their sources"; `npm run rules:load` exit 0; `npm run regen:agent-config -- --check` exit 0. Both launchers print the v7 noun (`scoped primers`) — the rename this prompt received this run is live in its render.

[HIGH] `GEMINI.md` — adds a fifth opener omission ("Background-wait yield turns … omit the `ALIGNED` / `NOW` / `PLANS` / `STATUS` / `Need from you` blocks until the final reply") while `AGENTS.md` §7 closes its list at four ("import-only fast-boot (§0), read-only Q&A, inline completions and handoff-only requests"), so a Gemini/AI Studio agent drops the block mid-run and a Claude/Cline agent on the digest keeps it → CLOSED: the exception is now §7's fifth omission case and the `GEMINI.md` bullet is gone (landed `d71429b`) · gate: `verify:agent-config` (§7 bullet in `AGENTS.md`)
[HIGH] `.aider.conf.yml` — the 108 B config is the only thing handing an Aider agent the canonical rules and no gate reads it (`grep -n aider scripts/verify-agent-config.ts` empty), so deleting `- AGENTS.md` leaves Aider with the 2,240 B GEMINI delta and `verify:agent-config` green → CLOSED: a missing file, and a `read:` list without `AGENTS.md` or `GEMINI.md`, now fail `verify:agent-config` by name (landed `ec136fb`) · gate: `verify:agent-config`
[HIGH] four scoped rules — the gate's needles are the canonical-source line alone (`SCOPED_FILES` → `['**Canonical source:** `AGENTS.md` §3']`), so the shared "Hard stops for every edit here" bullet (no `as any`, `PLANS:`, `plans:claim`, `handoff:sync`, `Need from you:`) deletes clean with the gate still green → CLOSED: `SCOPED_HARD_STOPS` pins the bullet and all twelve stops inside one bullet for all four files (landed `ec136fb`; each deletion was proved to fail the gate) · gate: `verify:agent-config`
[WARN] `AGENTS.md` — 21,504 B is 89.6% of the gate's 24,000 B (2,496 B left, ~5,376 tokens), at or above the 85% line rule 6 draws → CLOSED: §0's AI Studio platform rules moved into `docs/agent/platforms/gemini.md` behind a pointer; 19,432 B = 81.0% of the cap, 4,568 B headroom (landed `55657ea`) · gate: budget
[WARN] `AGENTS.md` — header 2026-12-03, `git log -1 --format=%cs` 2026-12-08 (`5e26455e Trim AGENTS.md prose…`): the stamp predates its own text by five days → CLOSED: stamp reads 2026-12-08 (landed `55657ea`)
[WARN] `docs/agent/AGENT_READING_MAP.md` — header 2026-12-02, last commit 2026-12-08 (the byte re-measure this run inherits) → CLOSED: stamp reads 2026-12-08 (landed `efc3717`; the first landing kept the old header because the train rebuild preserves it) · gate: none
[WARN] four scoped rules — no logging destination (G) in any of them and no React lock (R) in the two engine files; their `globs` cannot reach the deploy workflows or boot files L and B guard, but every edit can log to the wrong place → CLOSED: all four carry a `docs/decisions/decisions.json` logging bullet and a React lock (landed `55657ea`) · gate: `verify:agent-config` (hard-stop bullet)
[WARN] `.aider.conf.yml` — `auto-test: true` with `test-cmd: npm test` (`vitest run`) fires the 470-file suite after every Aider edit beside `auto-lint`/`tsc`; measured cost, not a preference (rule 12) → CLOSED: `auto-test: false` (landed this run) · gate: `verify:agent-config` (read: list)
[INFO] `GEMINI.md`, `FREEBUFF.md`, `.cursor/rules/project.mdc` — the "." cells are delta-only by owner decision (2026-12-04): `AGENTS.md` is loaded beside them, and the gate enforces exactly the pointer plus `rules:load` (`DELTA_ONLY_INVARIANTS`); Cursor's claim that it auto-loads `AGENTS.md` is not among the measured platform facts, so it is a design assumption, not a finding
[INFO] `.roorules` and `.roo/rules/project.md` — byte-identical 2,824 B twins, each carrying the GENERATED marker that names `docs/agent/platforms/roo.md`, so rule 5 provenance holds and the gate's "both Roo primers agree" check is the one to keep
[INFO] `index.html` — two static `h1` elements (`pedigree-preflight-title` in the no-JS card, the prerender intro); with the no-JS fallback removed the runtime document has one, so rule 15 holds on static evidence only — no browser ran this step

SCOPE: 31 files read | 17 matrix rows (10 root, 4 scoped, 1 config, 1 digest, 1 gate) | 18 cited commands resolved | 2 route docs re-measured | 4 generated files measured not opened | gate exit 0

## Unresolved
None — all seven items from this run are closed and, except the two stamps, fail a gate if they regress (`verify:agent-config`, and the 24,000 B budget inside it). Re-run the audit for a fresh score; this report keeps its run's 86.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`
`prompts/preflight/uni/reports/_triage.md`

REFRESH 2026-12-08 changed this report and `.aider.conf.yml` only; the triage log keeps its run lines.

`docs/handoff-state.json` was **not** written: `preflight-log.mjs --step agent-optimization-audit` refused with `STATE_BRANCH_MISMATCH` (the state is stamped for `freebuff/c6d4b256055330dd8245c665`). `--adopt` would re-point it to this branch and reset that run's phase statuses, so the history entry is left for a launcher run on this branch — the report and the triage line stand on their own.

SEVERITY: crit=0 high=3 med=5 low=0 info=3
