# Agent Optimization Audit | 2026-12-03T05:20:00Z | freebuff | prompt v5 (run 10)

DELTA: was 91 → now 88 | resolved none | new: AGENT_READING_MAP's stale byte rows (six figures), the unguarded 388 KB ledger pointer, and a 59 B budget drift | still open: scoped-carrier hard stops, AGENTS budget, route sum, AGENTS stamp, GEMINI stamp, Aider auto-test

## Verdict
SCORE 88/100 | FLAG (flagged=8 unresolved=5)

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 10 | `AGENTS.md` stamp 2026-12-02 vs last commit 2026-12-03; `docs/agent/AGENT_READING_MAP.md` stamp 2026-12-02 vs 2026-12-03; `GEMINI.md` carries no stamp — rules 31/10 |
| Cross-file coherence | 15 | 15 | no `PENDING:`/`HELD:` retired protocol in any carrier (`grep` empty); claim/touch/release/sync counts agree across the 8 root carriers |
| Invariant coverage | 15 | 13 | 8/8 root carriers pass the gate's 17 invariants; the 4 scoped carriers leave T/P/N/B/C/S blank (matrix below) |
| Concurrency safety | 12 | 12 | `plans:claim` present in all 8 root carriers (2 bullets each, 1 in GEMINI.md which owns the protocol) and one shared sync bullet |
| Citation integrity | 12 | 10 | 29 cited scripts and 3 cited paths resolve (gate exit 0); `BOOT_ENTRY_LOCK_CHECKSUMS` still lives in `src/domain/improvementRegistry.ts:311`; the reading map's stated bytes are stale in six rows |
| Context cost | 8 | 3 | AGENTS.md 39,764 B = 97.08% of 40,960 B; route sum 67,849 B > 60 KB; an unguarded pointer sends agents to a 388,202 B ledger |
| Enforcement & instrument parity | 14 | 13 | gate checks the 8 root carriers, budget, reading-map paths and route sum, citations, close-out and receipts — not the scoped columns or the stamps |
| Site agent surface | 6 | 6 | `public/llms.txt` 871 B, `robots.txt` names GPTBot/ClaudeBot/CCBot/Google-Extended, sitemap present; gate reports the surface consistent |
| Evidence discipline | 6 | 6 | every byte figure re-measured with `wc -c`; both evidence commands quoted with exit 0 |

**TOTAL 88/100** (run 9 91, run 8 100, run 7 93, run 6 89).

## Coverage Matrix

| Carrier | R | L | E | T | V | G | P | N | B | C | S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `CLAUDE.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `GEMINI.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.clinerules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.roorules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.windsurfrules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/copilot-instructions.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/project.mdc` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/engine-and-features.mdc` | . | Y | Y | . | Y | . | . | . | . | . | . |
| `.cursor/rules/android-wrapper.mdc` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.github/instructions/engine-and-features.instructions.md` | . | Y | Y | . | Y | . | . | . | . | . | . |
| `.github/instructions/android-wrapper.instructions.md` | Y | . | . | . | . | . | . | . | . | . | . |
| `.aider.conf.yml` (read: AGENTS.md, GEMINI.md) | . | . | . | . | . | . | . | . | . | . | . |

## Inventory

Surface (measured `wc -c` this run): `AGENTS.md` 39,764 · `GEMINI.md` 15,207 · `CLAUDE.md` 6,151 · `.github/copilot-instructions.md` 5,745 · `.roorules` 5,276 · `.clinerules` 5,198 · `.cursor/rules/project.mdc` 4,753 · `.windsurfrules` 4,602 · `.cursor/rules/engine-and-features.mdc` 957 · `.github/instructions/engine-and-features.instructions.md` 819 · `.cursor/rules/android-wrapper.mdc` 720 · `.github/instructions/android-wrapper.instructions.md` 532 · `.aider.conf.yml` 108 · route doc `docs/agent/AGENT_READING_MAP.md` 5,043 (route sum 67,849 B).
Per-request load: one root file (4.6–39.8 KB); Aider reads AGENTS.md + GEMINI.md = 54,971 B; the reading map obliges AGENTS + master + GEMINI = 67,849 B (~16.9k tokens).
Generated files measured, never opened: `IMPROVEMENTS.md` 388,202 · `MODULES.md` 186,062 · `EXTRACTION_INVENTORY.md` 100,480 · `PROMPT_CHANGES.md` 56,168 B.
Discoverability: `.github/structure.txt` lists all 8 root carriers plus `.cursor/rules/` and `.github/instructions/` (`grep` hit per carrier); README names `AGENTS.md`; the reading map resolves its 10 paths (gate checks this).
Instrument: `npm run verify:agent-config` PASS, exit 0 — "8 platform files carry 17 invariants and 2 word-for-word rule(s) … AGENTS.md 39,764 B (budget 40,960 B); the reading map matches 10 file(s) and its route sum; rules receipt current." `npm run rules:load` exit 0.

[HIGH] `.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`, `.github/instructions/engine-and-features.instructions.md`, `.github/instructions/android-wrapper.instructions.md` — a Cursor/Copilot agent editing `src/engine`, `src/features`, `src/utils` or `android-wrapper/` auto-loads only these; each names its canonical section but carries no no-type-escape rule, no `PLANS:`/turn-end protocol, no boot lock and no claim/sync bullet (`grep -c 'plans:claim'` = 0 on all four), so it can edit, skip a claim and log nowhere → add the missing bullets or one gate-resolved pointer line · gate: none
[WARN] `AGENTS.md` — 39,764 B of 40,960 B (97.08%, ~9,941 tokens), 1,196 B left for the next policy; run 9 measured 39,705 B, so the file grew 59 B → move one block behind a pointer · gate: budget
[WARN] reading-map route — AGENTS 39,764 + master 12,878 + GEMINI 15,207 = 67,849 B per request (>60 KB, 165.6% of the gate budget) → stop obliging the full ledger read · gate: reading-map
[WARN] `docs/agent/AGENT_READING_MAP.md` — six stated byte figures are stale against `wc -c`: §2 AGENTS 37,201 vs 39,764 and Aider 52,408 vs 54,971; §3 `IMPROVEMENTS.md` 344,206 vs 388,202, `EXTRACTION_INVENTORY.md` 50,159 vs 100,480, `MODULES.md` 165,079 vs 186,062, `PROMPT_CHANGES.md` 56,172 vs 56,168; §5 39,705 vs 39,764 → re-measure the tables in the edit that changes them · gate: none
[WARN] `AGENTS.md` — header stamp 2026-12-02, `git log -1 --format=%cs` 2026-12-03 (rule 31); `docs/agent/AGENT_READING_MAP.md` has the same 1-day gap → refresh both stamps with the edit · gate: none
[WARN] `GEMINI.md` — no `Last-Edited` line at all (`grep -in 'last.edited' GEMINI.md` empty while every other carrier has one), so drift is undetectable after the fact (rule 10) → add a stamp · gate: none
[WARN] `.aider.conf.yml` — `auto-test: true` with `test-cmd: npm test` runs the whole 398-file suite after every Aider edit, beside `auto-lint` (`tsc`); measured cost, not a preference (rule 12) → set `auto-test: false` and keep `npm run verify` at block boundaries · gate: none
[WARN] `AGENTS.md:37` — "Consult `ARCHITECTURE.md`, … and `IMPROVEMENTS.md`" sends an agent into a 388,202 B generated ledger with no measure-not-open instruction (rule 7) → point at `npm run verify:improvements` / `grep src/domain/improvements/` instead · gate: none

SCOPE: 16 files read | 13 matrix rows (8 root, 4 scoped, 1 config) | 32 cited commands resolved | 1 route doc re-measured | 4 generated files measured not opened | gate exit 0

## Unresolved
- Scoped carriers' missing hard stops (T/P/N/B/C/S) — owner action: add four bullets or a gate-resolved pointer.
- AGENTS budget headroom 1,196 B and route sum 67,849 B — owner action: move detail behind a pointer.
- Six stale byte rows in the reading map — owner action: re-measure the tables.
- AGENTS + reading-map stamps, GEMINI stamp — owner action: one-line edits each.
- Aider `auto-test` and the unguarded `IMPROVEMENTS.md` pointer — owner action: one-line edits each.

## Re-check 2026-12-03T16:12Z — the scoped-carrier HIGH is closed

The four scoped carriers the HIGH row names each gained one hard-stops bullet covering the columns
they left blank (T/P/N/B/C/S): no `as any`, `@ts-ignore` or `@ts-expect-error`; the boot-locked files
untouched; the `PLANS:` opener; `plans:claim` before starting; `handoff:sync` at each block boundary;
and the `Verified:` + `Need from you:` close-out, each citing `AGENTS.md` §5.3, §7, §8. Files:
`.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`,
`.github/instructions/engine-and-features.instructions.md`,
`.github/instructions/android-wrapper.instructions.md`.

Measured after the edit, not assumed: `grep -c 'plans:claim'` is 1 on each of the four (was 0), and
`npm run verify:agent-config` PASSes with "4 scoped rule files name their canonical section" — the
same gate output quoted in the Inventory above. The score itself was not re-run; the 7 WARN rows
(AGENTS budget 1,196 B of headroom, 67,849 B route sum, six stale byte rows, two stamps, Aider
`auto-test`, the unguarded ledger pointer) are untouched and still open.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`

SEVERITY: crit=0 high=1 med=7 low=0 info=0
