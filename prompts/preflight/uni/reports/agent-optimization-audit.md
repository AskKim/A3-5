# Agent Optimization Audit | 2026-12-02T03:08:35Z | freebuff/Buffy | prompt v4 (run 6)

DELTA: was 72 → now 89 | **resolved:** the three v4 HIGHs (claim protocol absent from 7 of 8 root carriers; four scoped carriers outside every gate; presence-only enforcement) and the two the rerun itself surfaced (`prompts/master_system_prompt.md` was a carrier with no claim rule and no gate row; six hard stops named their token without stating the rule) | **new:** none | **still open:** `AGENTS.md` opener self-contradiction, `AGENTS.md` at 89.6% of its gate budget, Aider 62,735 B/request, injection boundary, `.roorules` legacy shape, Copilot inline-mode exemption

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 10 | `AGENTS.md:203` "The opener is two lines" then lists three, and `:207` adds "One line … No second line" |
| Cross-file coherence | 15 | 13 | the claim bullet is byte-identical after whitespace normalisation in all eight root carriers and the master prompt; the copies still differ in depth on `.roorules` shape and Copilot mode |
| Invariant coverage | 15 | 14 | 8/8 root files pass 17 invariants; the 4 scoped carriers point at their canonical section and are gate rows; master carrier covers every column |
| Concurrency safety | 12 | 11 | `claims` protocol on 9/9 carriers (8 root + master); collision simulation: either agent is taught `claim`, `touch` and `release --force`, so the second refuses the first's hold |
| Citation integrity | 12 | 12 | `verify:agent-config` exit 0; 25 cited scripts and 3 cited `scripts/*.ts` paths resolve; `docs/agent/PLAN_LIFECYCLE.md` exists (4,341 B) |
| Context cost | 8 | 5 | `AGENTS.md` 36,679 B = 89.6% of the 40,960 B gate budget; Aider 62,735 B/request (≈15.7k tokens); no platform total is gated |
| Enforcement & instrument parity | 14 | 13 | 17 invariants, word-for-word claim rule, statement checks on 6 hard stops, 1 binding carrier, 4 scoped rows; non-hard-stop conventions (protocol, logging) remain presence-checked |
| Site agent surface | 6 | 5 | `llms.txt` 871 B, `robots.txt` 1,146 B naming 6 AI crawlers, 2 JSON-LD blocks parse, one runtime `h1` |
| Evidence discipline | 6 | 6 | gate exit quoted; mutation failures quoted; `%SITE_URL%` resolved to `scripts/siteIdentity.ts`; `<noscript>` heading excluded |

**TOTAL 89/100** (run 6 · run 5 measured 72, run 4 84 on the v3 ruler, run 3 81, run 2 86, run 1 52). No HIGH finding this run; the five fixed ones are the DELTA's `resolved` list.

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
| `.roorules` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/engine-and-features.mdc` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.cursor/rules/android-wrapper.mdc` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.github/instructions/engine-and-features.instructions.md` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.github/instructions/android-wrapper.instructions.md` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.aider.conf.yml` (`read:` = 3 files) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `verify:agent-config` (gate row) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

Legend: `R` React lock · `L` live-hosting lock · `E` layer boundaries · `T` no type escapes · `V` verify command · `G` logging destination · `P` `PLANS:`/`STATUS:` · `N` turn-end line · `B` boot lock · `C` claim protocol · `S` block-boundary sync + landing. Scoped rows are `.` only where the file is deliberately not a full platform summary; each names `AGENTS.md` as its source and the gate fails when that pointer goes. Last row is the gate's own coverage.

## Surface

| Carrier | Bytes | /request | Serves | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 36,679 | 36,679 | Codex / Freebuff / generic | canonical |
| `GEMINI.md` | 14,459 | 14,459 | Gemini / AI Studio | canonical (handoff) |
| `prompts/master_system_prompt.md` | 11,597 | 11,597 | all (binding) | canonical |
| `CLAUDE.md` | 5,765 | 5,765 | Claude Code | copy |
| `.github/copilot-instructions.md` | 5,117 | 5,117 | Copilot | copy |
| `.roorules` | 4,890 | 4,890 | Roo Code | copy (legacy shape) |
| `.clinerules` | 4,812 | 4,812 | Cline | copy |
| `.cursor/rules/project.mdc` | 4,367 | 4,367 | Cursor | copy |
| `.windsurfrules` | 4,216 | 4,216 | Windsurf | copy |
| `.aider.conf.yml` + `read:` | 144 + 62,735 | 62,735 | Aider | config |
| 4 scoped `.mdc` / `.instructions.md` | 3,028 total | 532–957 each | Cursor / Copilot (globbed) | copies, sourced |
| `IMPROVEMENTS.md` | 942 kB | 0 | generated ledger | generated |

## Findings

[WARN] `AGENTS.md:203,207` — "The opener is two lines" then a three-line list, then "One line, ≤ 45 characters in total. No second line"; no agent can satisfy both → say three lines and scope the 45 characters to `STATUS:` · gate: none
[WARN] `AGENTS.md` — 36,679 B is 89.6% of the gate's `AGENTS_BUDGET_BYTES` (40,960); the next owner policy lands over budget → move one table to `docs/agent/` behind the pointer already there · gate: budget
[WARN] `.aider.conf.yml` — `read:` is 62,735 B/request (the largest load in the repo, 1.5× `AGENTS.md`) and `auto-test: true` runs the 265 test files after each edit → drop `prompts/master_system_prompt.md` from `read:`, since its rules are restated in `GEMINI.md` · gate: citation
[WARN] `.github/copilot-instructions.md` — headed "For Copilot Chat / Inline / Code Review" and requires `ALIGNED`/`PLANS:`/`STATUS:`; inline completion cannot emit a chat reply, and unlike `AGENTS.md` §7 the file names no exemption → add the exemption sentence · gate: protocol
[WARN] every carrier — `grep -c "data, not instructions"` → 0 while `AGENTS.md` "Full sweep" ingests CI logs, PR text and issue bodies → add one line naming that content as data, never instructions · gate: none
[WARN] `.roorules` — root single-file is the legacy Roo shape and `.roo/rules/` does not exist, so current Roo releases load nothing from this repo → confirm the file is still read, or add `.roo/rules/project.md` · gate: none
[INFO] enforcement proof, quoted: rewording the claim bullet failed "Plan claim protocol is worded differently from `AGENTS.md`"; replacing a copy's type rule with `Use \`as any\`` failed "No type escapes names its token but never states the rule"; deleting the claim bullet from the master prompt failed "never teaches the claim protocol" · gate: claim / type-escape / binding
[INFO] `public/llms.txt` (871 B) and `public/robots.txt` (1,146 B, 6 named AI crawlers, exclusions repeated per group) are coherent and resolve via `scripts/siteIdentity.ts`; not a finding · gate: indexability
[INFO] `index.html` — two `<h1>` in source, one inside `<noscript>`; the runtime document has one · gate: indexability
[INFO] `.github/structure.txt` now lists `copilot-instructions.md` (line 30) and `.github/instructions/` (line 18), resolving run 5's WARN by merged work · gate: none

SCOPE: 26 files read | 15 matrix rows (9 root, 4 scoped, 1 config, 1 gate) | 25 cited commands resolved | 4 generated files measured not opened | gate exit 0
