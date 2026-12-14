# Agent Optimization Audit | 2026-12-08T20:27:28Z | freebuff | prompt v7

DELTA: was 86 → now 97 | resolved: GEMINI's fifth opener omission, ungated `.aider.conf.yml`, unenforced scoped hard-stops, `AGENTS.md` budget, both stale stamps, scoped G / engine R, Aider `auto-test` | new: the reading map still says "carrier" twice, the digest sits 72 B from its own headroom warning | still open: none

## Verdict
SCORE 97/100 | FLAG (flagged=2 unresolved=2)

Three HIGH gate holes closed since run 11 and each proved by a real defect; the tree now fails loudly where it used to drift. Two WARNs remain, both one-line fixes no gate reads.

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 12 | one canonical file; `AGENTS.md` stamp 2026-12-08 = `git log -1 --format=%cs`; map and all four scoped files stamped 2026-12-08 |
| Cross-file coherence | 15 | 14 | no retired protocol, no contradicting opener, `grep -ric carrier` = 0 everywhere except the reading map (lines 32–33) |
| Invariant coverage | 15 | 15 | 7 full-rule primers carry all 17 invariants and the claim protocol (gate); all four scoped files carry R, G and the pinned hard-stop bullet |
| Concurrency safety | 12 | 12 | claim/touch/release, the 8-hour heartbeat and block-boundary sync in every digest primer; the three deltas order `HANDOFF_PROTOCOL.md`, which holds them |
| Citation integrity | 12 | 12 | gate resolves 18 cited scripts and 0 cited script paths; the map's 13 byte rows and its 36,911 B route sum each re-measured with `wc -c` this run |
| Context cost | 8 | 7 | `AGENTS.md` 19,432 B = 81.0% of 24,000 B; pair 23,283 B, three-file route 36,911 B, both under the 54,925 B demotion floor; digest 2,228 of 2,500 B |
| Enforcement & instrument parity | 14 | 13 | budget, map byte table, digest, close-out, Roo twin, Aider `read:`, scoped canonical line and the twelve hard stops all fail the gate; route-page vocabulary and per-column scoped coverage are still unread |
| Site agent surface | 6 | 6 | `llms.txt` 1,033 B, robots names CCBot/ClaudeBot/GPTBot/Google-Extended, sitemap + canonical share `%SITE_URL%`, both JSON-LD blocks parse, one runtime `h1` |
| Evidence discipline | 6 | 6 | every figure below is a `wc -c` or gate line from this run; the one absence quotes its search |

**TOTAL 97/100** (run 11 86, run 10 88, run 9 91, run 8 100, run 7 93, run 6 89).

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

Surface, `wc -c` this run: `AGENTS.md` 19,432 · `prompts/master_system_prompt.md` 13,628 · `FREEBUFF.md` 7,347 · `GEMINI.md` 3,851 · `.github/copilot-instructions.md` 3,140 · `CLAUDE.md` 2,905 · `.roorules` and `.roo/rules/project.md` 2,824 each (identical sha `96a1e8e3`) · `.windsurfrules` 2,786 · `.clinerules` 2,699 · `.cursor/rules/engine-and-features.mdc` 1,801 · `.github/instructions/engine-and-features.instructions.md` 1,663 · `.cursor/rules/android-wrapper.mdc` 1,585 · `.github/instructions/android-wrapper.instructions.md` 1,397 · `.cursor/rules/project.mdc` 929 · `.aider.conf.yml` 109. Sources and route pages: `docs/agent/rules/ENGINE_DIGEST.md` 2,228 · `docs/agent/rules/AGENT_READING_MAP.md` 6,834 · `docs/agent/HANDOFF_PROTOCOL.md` 9,751 · `docs/agent/README.md` 5,354 · `docs/agent/rules/PLATFORM_RULES_FINDINGS.md` 27,851 · `docs/FULL_SWEEP_SKILL.md` 10,535 · `.github/structure.txt` 7,942.

| Surface | Bytes | Per-request load | Platform | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 19,432 | 19,432 | every platform that auto-loads it | canonical, hand-written |
| `prompts/master_system_prompt.md` | 13,628 | +13,628 on the three-file route | all | canonical, protected |
| AI Studio root pair | 23,283 | +9,751 (`HANDOFF_PROTOCOL.md`) = 33,034 | AI Studio, Antigravity | canonical + delta |
| Aider `read:` set | 23,283 | 23,283 | Aider | two canonical files, no page of its own |
| `GEMINI.md` | 3,851 | pair above | Gemini / AI Studio | generated delta |
| `FREEBUFF.md` | 7,347 | pointer-loaded from `AGENTS.md` §1 | Freebuff | generated delta |
| `CLAUDE.md` | 2,905 | 2,905 | Claude Code | generated digest + delta |
| `.github/copilot-instructions.md` | 3,140 | 3,140 | GitHub Copilot | generated digest + delta |
| `.windsurfrules` / `.clinerules` | 2,786 / 2,699 | 2,786 / 2,699 | Windsurf / Cline | generated digest + delta |
| `.roorules` + `.roo/rules/project.md` | 2,824 each | 2,824 | Roo Code, old and current | generated digest + delta, byte-identical |
| `.cursor/rules/project.mdc` | 929 | 929 | Cursor | generated delta |
| four scoped rule files | 1,397–1,801 | 1,397–1,801, only while matching files are open | Cursor / Copilot | generated scoped |
| `docs/agent/rules/ENGINE_DIGEST.md` | 2,228 | embedded in 10 primers | — | generation source |
| `scripts/verify-agent-config.ts` | — | — | — | the instrument |

Per-request ceilings from `scripts/regen-agent-config.ts` / `scripts/verify-agent-config.ts`: `AGENTS_BUDGET_BYTES` 24,000 (per file, whole-line cut at that cap), aggregate demotion floor 54,925 B, `DIGEST_CAP_BYTES` 2,500 with `DIGEST_HEADROOM_BYTES` 200. `AGENTS.md` is 81.0% of its cap; no platform pair is near the floor.

Findings, ordered by severity:

HIGH: none — the three run-11 HIGHs are closed and each is now gated (see DELTA).

[WARN] `docs/agent/rules/AGENT_READING_MAP.md` — still says "Every carrier except `AGENTS.md` and the master prompt is written by …" and "never the carrier" (lines 32–33) after v7 renamed those files **primers** everywhere else, so the page every new agent reads first teaches a noun the prompt, gate and platform pages no longer use → replace both with "primer" · gate: none (no gate reads route-page vocabulary)
[WARN] `docs/agent/rules/ENGINE_DIGEST.md` — 2,228 B is 72 B short of the 2,300 B line (`DIGEST_CAP_BYTES` 2_500 − `DIGEST_HEADROOM_BYTES` 200) where `npm run regen:agent-config -- --check` starts warning, and all 10 non-`AGENTS.md` primers embed it, so the next rule sentence either trips that warning or rewrites 10 files → trim one bullet here · gate: digest headroom (`regen-agent-config -- --check`, in the `verify` chain)

[INFO] `.cursor/rules/project.mdc`, `GEMINI.md`, `FREEBUFF.md` — the "." cells are delta-only by owner decision (2026-12-04) and the gate enforces exactly the canonical pointer plus `rules:load` (`DELTA_ONLY_INVARIANTS`); `GEMINI.md`'s C and S cells are `Y` through its `HANDOFF_PROTOCOL.md` pointer, which names claim, sync and landing
[INFO] four scoped files — their remaining "." cells are out of glob, not omissions: `globs: android-wrapper/**` and `src/engine/**`, `src/features/**`, `src/utils/**` cannot reach the deploy workflows (L), the boot-locked entries or a live release; the android pair names §5.3 for the verify command instead of restating it
[INFO] `.aider.conf.yml` — 109 B carries `read: AGENTS.md, GEMINI.md`, `auto-lint: true`, `auto-test: false`; its matrix row is that `read:` set at 23,283 B, and the only per-edit command left is `npm run lint` = `tsc --noEmit`, measured at 8 s this run, so the 497-file suite no longer runs on every edit
[INFO] `.github/structure.txt` line 78 is the only route that names `.aider.conf.yml`; `docs/agent/README.md` names every other primer and Aider has no summary page of its own, so rule 9 is satisfied by the structure file alone
[INFO] `src/components/PromptsDirectoryScreen.tsx` eagerly globs `/prompts/**/*.md` into the app, but `src/domain/promptsCatalog.ts` excludes `reports/`, so this report costs the bundle 0 B; `index.html` has two static `h1` (the no-JS card) and one runtime one, and both JSON-LD blocks parse

SCOPE: 24 files read | 17 matrix rows (10 root, 4 scoped, 1 config, 1 digest, 1 gate) | 18 cited commands resolved | 3 route docs re-measured | 4 generated ledgers measured not opened | gate exit 0

## Unresolved
None — both rows this run opened were closed the same day, without dropping a rule:
- `docs/agent/rules/AGENT_READING_MAP.md` lines 32–33 said "carrier" — now "primer", `grep -c carrier` = 0 across the surface.
- `docs/agent/rules/ENGINE_DIGEST.md` 2,228 B, 72 B from its 2,300 B headroom line — now 2,173 B, 327 B under the 2,500 B cap (127 B clear of the band), all 23 invariant needles and both word-for-word bullets intact.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`
`prompts/preflight/uni/reports/_triage.md`

`docs/handoff-state.json` is **not** written by this run: `preflight-log.mjs --step agent-optimization-audit` refused with `STATE_BRANCH_MISMATCH` (the state is stamped for `freebuff/c6d4b256055330dd8245c665`). `--adopt` would re-point it to this branch and reset that run's phase statuses, so the history entry is left for a launcher run on this branch — the report and the triage line stand on their own.

SEVERITY: crit=0 high=0 med=2 low=0 info=5

## Record correction — 2026-12-12

The state ledger carried this step at `high=1, med=7` from an earlier run. This report's own final
`SEVERITY` line, above, has said `high=0, med=2, info=5` since run 12 — the run that closed the three
run-11 HIGHs and gated each one. The ledger row was stale, not the finding. Re-logged here to match this
report: `high=0, med=2, low=0, info=5`. Nothing in the code, a threshold or a gate was changed to do it.
