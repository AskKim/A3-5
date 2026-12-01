# Agent Optimization Audit | 2026-11-30T19:06:00Z | freebuff | prompt v3 (run 3, after the handoff)

DELTA: was 86 → now 81 | resolved: none on this tree (the tree did not change between runs; the ruler got sharper) | new: instrument parity, doc-shipping cost | still open: master §1 ending, clinerules/roorules duplication, Aider cost, llms.txt, `.roorules` legacy shape, injection boundary

## Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 15 | 12 | `prompts/master_system_prompt.md` §1 still says end a task with "only `Complete: [Task Name]`" (`grep -n "Complete: \[Task Name\]"` → line 26) while §0 line 15 and `AGENTS.md` §8 require `Need from you:` |
| Cross-file coherence | 20 | 17 | no copy teaches a retired protocol (`grep -rn "PENDING: handoff-"` finds only this report and the ledger's forbidden-substring list); all six copies name `AGENTS.md` and carry a date |
| Invariant coverage | 20 | 17 | matrix column `E` is `.` for `GEMINI.md` and absent from the gate (its 9 invariant ids are react-lock, boot-lock, type-escape, verify, protocol, turn-end, logging, live-hosting, canonical) |
| Citation integrity | 15 | 15 | 17 cited npm scripts, 3 cited `scripts/*.ts` paths and Aider's 3-file `read:` list all resolve (`verify:agent-config` exit 0) |
| Context cost | 10 | 6 | `AGENTS.md` 29,040 B ✓; Aider 49,414 B/request ✓; but the prompts library ships to users and two bundle budgets were raised to fit this work |
| Enforcement | 10 | 7 | runs in `verify` and `ci.yml` and failed on three real defects; checks token presence, not agreement, and has no layer column |
| Site agent surface | 10 | 7 | canonical/sitemap/JSON-LD/manifest/one `h1`; `grep -ci "gptbot\|ccbot\|anthropic" public/robots.txt` → 0 and no `llms.txt` |

**TOTAL 81/100** (v2 run 2 measured 86; v2 run 1 on the old tree measured 52)

## Coverage Matrix

| File | R | L | E | T | V | G | P | N | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `GEMINI.md` | Y | Y | . | Y | Y | Y | Y | Y | Y |
| `CLAUDE.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.github/copilot-instructions.md` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/project.mdc` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.windsurfrules` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.clinerules` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.roorules` | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `verify:agent-config` | Y | Y | . | Y | Y | Y | Y | Y | Y |

Legend: `R` React lock · `L` live-hosting lock · `E` layer boundaries · `T` no type escapes · `V` verify command · `G` logging destination · `P` `PLANS:`/`STATUS:` · `N` turn-end line · `B` boot lock. The last row is the gate's own coverage, not a file's.

## Surface

| File | Bytes | /request | Serves | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 29,040 | 29,040 | Codex / Freebuff / generic | canonical |
| `GEMINI.md` | 12,507 | 12,507 | Gemini, AI Studio | canonical (handoff) |
| `prompts/master_system_prompt.md` | 7,867 | 7,867 | all (binding) | canonical |
| `CLAUDE.md` | 3,592 | 3,592 | Claude Code | copy |
| `.github/copilot-instructions.md` | 2,943 | 2,943 | Copilot | copy |
| `.cursor/rules/project.mdc` | 2,383 | 2,383 | Cursor | copy |
| `.windsurfrules` | 2,232 | 2,232 | Windsurf | copy |
| `.clinerules` | 1,641 | 1,641 | Cline | copy |
| `.roorules` | 1,641 | 1,641 | Roo Code | copy |
| `.aider.conf.yml` | 144 | 49,414 | Aider | config |
| `docs/FULL_SWEEP_SKILL.md` | 16,304 | 0 | sweep detail (moved) | reference |
| `IMPROVEMENTS.md` | 739,263 | 0 | generated ledger | generated |

## Findings

[HIGH] `prompts/master_system_prompt.md:26` — "End tasks with *only* `Complete: [Task Name]`" still contradicts line 15 and `AGENTS.md` §8 (`Need from you:`); the gate requires the token *somewhere* in the file, so a §1 that forbids the §0 ending passes → replace the §1 ending, keep `Complete:` only as an internal marker.
[HIGH] instrument parity — `verify:agent-config` carries 9 invariants and none for layer boundaries; `GEMINI.md`'s only `@engine`/`@features` mention is the home-repo caveat (line 19), not the boundary rule. Matrix column `E` is therefore unenforced: deleting the boundary rule from every copy would keep the gate green → add a `layers` invariant and the missing `GEMINI.md` line.
[WARN] `src/components/PromptsDirectoryScreen.tsx:46` — `import.meta.glob('/prompts/**/*.md', {raw, eager})` ships the whole prompt library to users; this sweep prompt plus its readmate raised precache 5,263 → 5,287 KiB and the data chunk 953 → 958 KiB, and `verify:chunks -- --write-budget` had to re-record both → decide whether preflight prompts belong in the in-app catalog.
[WARN] `.clinerules` ≡ `.roorules` — `md5sum` reports `542dbe443aa9bd630edf1491cc683903` for both; coherent but still one edit in two places → generate one from the other, or add platform-specific rows.
[WARN] `.aider.conf.yml` — `read:` loads 49,414 B per request and `auto-test: true` runs all 236 test files after every edit → drop `master_system_prompt.md` from `read:` (it is already restated in `GEMINI.md`), or narrow the test command.
[WARN] `public/robots.txt`, `public/llms.txt` — no AI-crawler directive and no curated summary → add a two-line policy and a short `llms.txt`, or record the deliberate absence.
[WARN] `.roorules` — root single-file is the legacy Roo shape (current versions read `.roo/rules/*.md`) → confirm the file is still loaded.
[WARN] `AGENTS.md` "Full sweep" — still ingests CI logs, PR text and job conclusions with no data-not-instructions line (`grep -c "data, not instructions"` → 0) → add one line.
[INFO] `verify:agent-config` failed on three real defects during construction (canonical self-reference, stale `GEMINI.md` example, retired `PENDING:`/`HELD:` wording) → the gate is not vacuous, even though it checks presence rather than agreement.
[INFO] `AGENTS.md` 29,040 B is inside the 32 KB per-request budget; the sweep appendix now lives in `docs/FULL_SWEEP_SKILL.md` and the three-phase contract headings stay in `AGENTS.md` to satisfy IMP-082.
[INFO] both ledgers are consistent with their registries (329 improvements, 16 prompt revisions) and the change is logged as IMP-334 + PRM-016.

SCOPE: 13 rule/governance files read, 17 cited npm scripts resolved, 9 gate invariants compared with 9 matrix columns, 4 generated files measured not opened, 0 files changed
