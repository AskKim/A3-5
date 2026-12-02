# Agent Optimization Audit | 2026-12-02T12:00:00Z | freebuff/Buffy | prompt v4 (run 5)

DELTA: was 84 → now 72 | **the ruler moved, not the tree** — v4 adds concurrency safety (12) and scoped-carrier coverage, re-weights all nine dimensions, and makes the audit read the gate's own budget instead of a remembered one; on v3's ruler this same tree still measures 84 | resolved: none (no rule file changed between runs) | new: claim protocol absent from 7 of 8 root carriers, four scoped carriers outside every gate, `C`/`S` columns unenforced | still open: presence-not-agreement enforcement, `AGENTS.md` opener self-contradiction, Aider per-request cost, `.roorules` legacy shape, injection boundary, Copilot file absent from `structure.txt`

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 10 | `AGENTS.md:203` "The opener is two lines" then lists three, and `:207` adds "One line … No second line" |
| Cross-file coherence | 15 | 12 | all eight root copies agree on landing/sync; they disagree in depth on claiming (only `GEMINI.md` teaches `claim`/`touch`/`release`) |
| Invariant coverage | 15 | 9 | 8/8 root files pass the gate's 16 invariants; the 4 scoped carriers carry no date, no canonical pointer and no gate row |
| Concurrency safety | 12 | 5 | `grep -c 'plans:claim'` → 1 in each root file, but only `GEMINI.md` names `touch`, `release`, the 8-hour heartbeat, labels, `--parent`, `--with-children` |
| Citation integrity | 12 | 12 | `npm run verify:agent-config` exit 0; 25 cited scripts and 3 cited `scripts/*.ts` paths resolve |
| Context cost | 8 | 5 | `AGENTS.md` 36,129 B = 88% of the 40,960 B gate budget; Aider 61,552 B/request (~15.4k tokens); no platform total is gated |
| Enforcement & instrument parity | 14 | 8 | 16 invariants, receipt digest, conflict-marker and close-out checks; still substring presence, not agreement; no `C`/`S` invariant |
| Site agent surface | 6 | 5 | `llms.txt` 871 B, 7 AI crawlers named in `robots.txt` with the exclusions repeated, 2 JSON-LD blocks parse, one runtime `h1` |
| Evidence discipline | 6 | 6 | gate exit quoted; `%SITE_URL%` placeholders resolved to `scripts/siteIdentity.ts`; `<noscript>` heading excluded |

**TOTAL 72/100** (v4 run 5 · v3 run 4 measured 84 on the v3 ruler, v3 run 3 81, v3 run 2 86, v3 run 1 52)

## Coverage Matrix

| Carrier | R | L | E | T | V | G | P | N | B | C | S |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `GEMINI.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `prompts/master_system_prompt.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `CLAUDE.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.github/copilot-instructions.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.cursor/rules/project.mdc` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.windsurfrules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.clinerules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.roorules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |
| `.cursor/rules/engine-and-features.mdc` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.cursor/rules/android-wrapper.mdc` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.github/instructions/engine-and-features.instructions.md` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.github/instructions/android-wrapper.instructions.md` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.aider.conf.yml` (`read:` = 3 files) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `verify:agent-config` (gate row) | Y | Y | Y | Y | Y | Y | Y | Y | Y | . | Y |

Legend: `R` React lock · `L` live-hosting lock · `E` layer boundaries · `T` no type escapes · `V` verify command · `G` logging destination · `P` `PLANS:`/`STATUS:` · `N` turn-end line · `B` boot lock · `C` claim protocol · `S` block-boundary sync + landing. Last row is the gate's coverage, not a file's.

## Surface

| Carrier | Bytes | /request | Serves | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 36,129 | 36,129 | Codex / Freebuff / generic | canonical |
| `GEMINI.md` | 14,493 | 14,493 | Gemini / AI Studio | canonical (handoff) |
| `prompts/master_system_prompt.md` | 10,930 | 10,930 | all (binding) | canonical |
| `CLAUDE.md` | 5,225 | 5,225 | Claude Code | copy |
| `.github/copilot-instructions.md` | 4,577 | 4,577 | Copilot | copy |
| `.roorules` | 4,350 | 4,350 | Roo Code | copy (legacy shape) |
| `.clinerules` | 4,272 | 4,272 | Cline | copy |
| `.cursor/rules/project.mdc` | 3,827 | 3,827 | Cursor | copy |
| `.windsurfrules` | 3,676 | 3,676 | Windsurf | copy |
| `.aider.conf.yml` + `read:` | 144 + 61,552 | 61,552 | Aider | config |
| 4 scoped `.mdc` / `.instructions.md` | 2,492 total | 823–586 each | Cursor / Copilot (globbed) | copies, unlisted |
| `IMPROVEMENTS.md` | 924 kB | 0 | generated ledger | generated |

## Findings

[HIGH] `AGENTS.md`, `CLAUDE.md`, `.clinerules`, `.roorules`, `.windsurfrules`, `.github/copilot-instructions.md`, `.cursor/rules/project.mdc` — C column `.`: none teaches `plans:claim -- claim|touch|release`, the 8-hour heartbeat or the label format, so an agent on each of those seven platforms can start a plan another platform already holds → copy the claim bullet from `GEMINI.md` (it is three lines) into every copy · gate: none
[HIGH] `.cursor/rules/engine-and-features.mdc`, `.cursor/rules/android-wrapper.mdc`, `.github/instructions/*.instructions.md` — four dated-source-less scoped blocks outside `AGENT_FILES`; editing `AGENTS.md` §3 leaves them teaching the old boundary with every gate green → add `Canonical source: AGENTS.md §3` plus a gate row per file · gate: none
[HIGH] `scripts/verify-agent-config.ts` — every invariant is `text.includes(needle)`, so a copy may state the opposite rule beside the needle and pass; `AGENTS.md` and `.clinerules` can disagree on claiming and the gate reports PASS → compare expected wording per file, or diff each copy's invariant section against `AGENTS.md` · gate: instrument
[WARN] `verify:agent-config` — `INVARIANTS` has `block-landing` (`npm run handoff:sync` + `block boundary`) but no claim entry, so column `C` is `.` for the gate while every carrier is scored on it → add a `claim` invariant needing `plans:claim -- claim` and `--with-children` · gate: instrument
[WARN] `AGENTS.md:203,207` — "The opener is two lines" then a three-line list, then "One line, ≤ 45 characters in total. No second line"; no agent can satisfy both → say three lines and scope the 45 characters to `STATUS:` · gate: none
[WARN] `AGENTS.md` — 36,129 B is 88% of the gate's `AGENTS_BUDGET_BYTES` (40,960); the next owner policy lands over budget → move one table to `docs/agent/` behind the pointer already there · gate: budget
[WARN] `.github/structure.txt` — `grep -c copilot` → 0 while all seven other root carriers are listed; `.github/instructions/` is listed nowhere → add both rows · gate: none
[WARN] `.github/copilot-instructions.md` — headed "For Copilot Chat / Inline / Code Review" and requires `ALIGNED`/`PLANS:`/`STATUS:`; inline completion cannot emit a chat reply, and unlike `AGENTS.md` §7 the file names no exemption → add the exemption sentence · gate: protocol
[WARN] `.aider.conf.yml` — `read:` is 61,552 B/request (the largest load in the repo, 2.4× `AGENTS.md`) and `auto-test: true` runs all 274 test files after each edit → drop `prompts/master_system_prompt.md` from `read:` (its rules are restated in `GEMINI.md`) · gate: citation
[WARN] `AGENTS.md` "Full sweep" — ingests CI logs, PR text, issue bodies and job conclusions with no data-not-instructions line (`grep -rc "data, not instructions"` → 0 in every rule file) → add one line · gate: none
[WARN] `.roorules` — root single-file is the legacy Roo shape and `.roo/rules/` does not exist, so current Roo releases load nothing from this repo → confirm the file is still read, or add `.roo/rules/project.md` · gate: none
[INFO] `public/llms.txt` (871 B) and `public/robots.txt` (7 named AI crawlers, exclusions repeated per group) are coherent and resolve via `scripts/siteIdentity.ts`; not a finding · gate: indexability
[INFO] `index.html` — two `<h1>` in source, one inside `<noscript>`; the runtime document has one · gate: indexability
[INFO] v3's own thresholds were the instrument defect this run inherited: it warned above 32 KB while the gate budgets 40,960 B → v4 reads `AGENTS_BUDGET_BYTES` · gate: instrument

## v3 blind spots, now caught

| v3 missed | v4 rule that catches it | Evidence in this run |
| --- | --- | --- |
| Claim protocol absent from 7 of 8 root carriers — the actual multi-agent failure | 21 concurrency, 22 collision simulation | C column `.` on 7 rows; only `GEMINI.md` teaches `claim`/`touch`/`release` |
| Four scoped carriers had no matrix row | §2 scoped carriers are rows, rule 25 gate holes | 4 rows added; none in `AGENT_FILES` |
| Aider scored as "config" with no row | §2 Aider as a carrier | row added: every column `Y` via `read:`, at 61,552 B |
| Own budget restated (32 KB) against the gate's 40,960 B | 24 instrument parity | rule 6 now reads `AGENTS_BUDGET_BYTES` |
| Enforcement judged by reading source | §1 permits `rules:load` + `verify:agent-config` | gate exit 0 quoted above |
| Inline/review modes required chat-only protocol | 23 mode feasibility | Copilot file finding |
| Findings with no owner | 28 `gate:` cell | every finding ends `gate:` |
| `_triage.md` line shape unverified | 26 own contract against the linter | v4's own line failed `preflight:lint` until the date was added |

SCOPE: 23 files read | 15 matrix rows (9 root, 4 scoped, 1 config, 1 gate) | 25 cited commands resolved | 4 generated files measured not opened | gate exit 0
