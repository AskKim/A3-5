# Agent Optimization Audit | 2026-12-03T02:46:25Z | freebuff | prompt v5 (run 9)

DELTA: was 100 → now 91 | resolved none | new: AGENTS.md at 96.9% of its budget, the route sum over 60 KB, a stale AGENTS stamp, GEMINI.md with no stamp at all, Aider's `auto-test`, and the scoped carriers' blank matrix columns | still open none from run 8

## Verdict
SCORE 91/100 | FLAG (flagged=6 unresolved=4)

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 10 | AGENTS.md header says 2026-12-02 but `git log -1 -- AGENTS.md` is 2026-12-03; GEMINI.md carries no date line (`grep -in "last.edited" GEMINI.md` empty) — rule 31/10 |
| Cross-file coherence | 15 | 15 | claim bullet and sync bullet present in every full carrier (claim=2, sync=1 each) — no retired protocol found |
| Invariant coverage | 15 | 13 | 8/8 platform files pass 17 invariants; the three scoped carriers leave type-escape, PLANS, turn-end, boot and claim columns blank while naming a canonical section |
| Concurrency safety | 12 | 12 | `plans:claim` in AGENTS/CLAUDE/GEMINI/.clinerules/.roorules/.windsurfrules/copilot/project.mdc; gate pins the refusal clause |
| Citation integrity | 12 | 12 | `verify:agent-config`: 29 cited scripts and 3 cited script paths resolve; reading map matches 10 files |
| Context cost | 8 | 4 | AGENTS.md 39,705 B = 96.9% of 40,960 B; reading-map route sum 67,790 B > 60 KB; Aider reads AGENTS+GEMINI = 54,912 B |
| Enforcement & instrument parity | 14 | 13 | gate checks the 8 root carriers and the reading map, not the scoped columns or the stamps |
| Site agent surface | 6 | 6 | gate reports llms.txt/robots/sitemap present and consistent |
| Evidence discipline | 6 | 6 | every byte figure re-measured this run with `wc -c`; two evidence commands quoted with exit 0 |

**TOTAL 91/100** (run 8 100, run 7 93, run 6 89, run 5 72 on the v3 ruler).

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

Surface: `AGENTS.md` 39,705 B · `GEMINI.md` 15,207 B · `CLAUDE.md` 6,151 B · `copilot-instructions` 5,745 B · `.roorules` 5,276 B · `.clinerules` 5,198 B · `.cursor/rules/project.mdc` 4,753 B · `.windsurfrules` 4,602 B · `docs/agent/AGENT_READING_MAP.md` 5,043 B (route sum 67,790 B) · `.aider.conf.yml` 108 B.

[HIGH] `.cursor/rules/engine-and-features.mdc`, `.github/instructions/engine-and-features.instructions.md` — a Cursor/Copilot agent editing `src/engine` or `src/features` loads only these; they carry the layer rule and the verify command but not the no-type-escape rule, the PLANS/turn-end protocol or the claim protocol, so it can edit and log without either → add the four missing bullets or a pointer resolved by the gate · gate: none
[WARN] `AGENTS.md` — 39,705 B of a 40,960 B budget (96.9%, ~9,926 tokens); ~1.2 KB left for the next policy → move one block behind a pointer · gate: budget
[WARN] reading-map route — AGENTS 39,705 + master 12,589 + GEMINI 15,207 = 67,790 B per request (>60 KB), up from 62,052 B in run 8 → stop obliging the full ledger read · gate: reading-map
[WARN] `AGENTS.md` — header stamp 2026-12-02, last commit 2026-12-03 (rule 31) → refresh the stamp with the edit · gate: none
[WARN] `GEMINI.md` — no `Last-Edited` line at all, so drift is undetectable after the fact (rule 10) → add a stamp · gate: none
[WARN] `.aider.conf.yml` — `auto-test: true` with `test-cmd: npm test` runs the whole 3,746-test suite after every Aider edit, beside `auto-lint` (tsc); measured cost, not a preference (rule 12) → set `auto-test: false` and keep `npm run verify` at block boundaries · gate: none

SCOPE: 14 files read | 13 matrix rows (8 root, 4 scoped, 1 config) | 32 cited commands resolved | 1 route doc re-measured | 0 generated files measured not opened | gate exit 0

## Unresolved
- Scoped carriers' missing hard stops — owner action: add the four bullets or a gate-resolved pointer.
- AGENTS budget headroom (1,255 B) — owner action: move a block behind a pointer.
- Route sum 67,790 B — owner action: shrink the obliged read.
- AGENTS stamp, GEMINI stamp, Aider auto-test — owner action: one-line edits each.

## Files Changed
`prompts/preflight/uni/reports/agent-optimization-audit.md`

SEVERITY: crit=0 high=1 med=5 low=0 info=0
