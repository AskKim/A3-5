# Agent Optimization Audit | 2026-12-02T17:04:15Z | freebuff (sweep) | prompt v5 (run 9)

## Verdict

SCORE 98/100 | FLAG (flagged=1 unresolved=1)

DELTA: was 100 → now 98 | **resolved:** none | **new:** the route total crossed the 60 KiB per-request guide (62,828 B) | **still open:** that route total, and the gate has no ceiling on it.

## Inventory

### Score

| Dimension | Weight | Score | Evidence |
| --- | --- | --- | --- |
| Canonical clarity | 12 | 12 | `AGENTS.md` and `prompts/master_system_prompt.md` both stamp 2026-12-02 and that is their last commit date; no binding file contradicts the three-line opener or the 45-character `STATUS:` limit |
| Cross-file coherence | 15 | 15 | the claim and injection bullets stay byte-identical across the 9 full carriers; `.roorules` and `.roo/rules/project.md` are both 5,276 B and the gate reports the pair agreeing |
| Invariant coverage | 15 | 15 | `verify:agent-config` exit 0: 8 platform files carry 17 invariants, 4 scoped files name their canonical section |
| Concurrency safety | 12 | 12 | the claim bullet is present in every full carrier, including the refusal clause, and the gate pins that clause word-for-word |
| Citation integrity | 12 | 12 | the gate resolves 27 cited scripts and 3 cited script paths; `AGENT_READING_MAP.md` matches 10 files and its route sum |
| Context cost | 8 | 6 | route 62,828 B = 1,388 B over the 60 KiB (61,440 B) per-request guide; `AGENTS.md` 34,743 B = 84.8% of its 40,960 B gate budget |
| Enforcement & instrument parity | 14 | 14 | 17 invariants, 2 word-for-word rules, the Roo pair, the reading map's figures and the site surface all read by the gate; exit 0 on this tree |
| Site agent surface | 6 | 6 | `llms.txt`, `robots.txt` and `sitemap.xml` present and opened by the gate |
| Evidence discipline | 6 | 6 | every byte below re-measured with `wc -c` at write time; the one finding carries the command that proves it |

**TOTAL 98/100** (run 8 100, run 7 93, run 6 89, run 5 72). The tree did not regress; the route grew by 776 B since run 8 while the 60 KiB guide stayed fixed, and the ruler is unchanged.

### Coverage Matrix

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
| Roo (`.roorules` + `.roo/rules/project.md`) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `.cursor/rules/engine-and-features.mdc` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.cursor/rules/android-wrapper.mdc` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.github/instructions/engine-and-features.instructions.md` | . | . | Y | . | Y | . | . | . | . | . | . |
| `.github/instructions/android-wrapper.instructions.md` | Y | . | Y | . | . | . | . | . | . | . | . |
| `.aider.conf.yml` (`read:` = `AGENTS.md`, `GEMINI.md`) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `verify:agent-config` (gate row) | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |

Legend: `R` React lock · `L` live-hosting lock · `E` layer boundaries · `T` no type escapes · `V` verify command · `G` logging destination · `P` `PLANS:`/`STATUS:` · `N` turn-end line · `B` boot lock · `C` claim protocol · `S` block-boundary sync + landing. Scoped rows are `.` where the file is deliberately a subset; each names `AGENTS.md` as its source.

### Surface

| Carrier | Bytes | /request | Serves | Role |
| --- | --- | --- | --- | --- |
| `AGENTS.md` | 34,743 | 34,743 | Codebuff, generic agents | canonical |
| `prompts/master_system_prompt.md` | 12,878 | +12,878 via the reading map | every agent that follows the map | canonical |
| `GEMINI.md` | 15,207 | +15,207 via the reading map | Gemini / AI Studio | canonical copy |
| `CLAUDE.md` | 6,151 | 6,151 | Claude Code | copy |
| `.github/copilot-instructions.md` | 5,745 | 5,745 | Copilot | copy |
| `.cursor/rules/project.mdc` | 4,753 | 4,753 | Cursor | copy |
| `.roorules` + `.roo/rules/project.md` | 5,276 each | 5,276 | Roo | copy (pair identical) |
| `.clinerules` | 5,198 | 5,198 | Cline | copy |
| `.windsurfrules` | 4,602 | 4,602 | Windsurf | copy |
| `.aider.conf.yml` | 108 | 34,743 + 15,207 = 49,950 | Aider | config + read list |
| `docs/agent/AGENT_READING_MAP.md` | 4,939 | orders the 3-file route | every new agent | route |

[HIGH]
- None.

[WARN]
- `AGENTS.md` + `prompts/master_system_prompt.md` + `GEMINI.md` — the reading map's ordered route totals 62,828 B (34,743 + 12,878 + 15,207), 1,388 B / 2.3% over the 60 KiB per-request guide, and `AGENTS.md` alone is 84.8% of the 40,960 B gate budget, so the next policy edit trips `verify:agent-config` (consequence: the cursor doc that every new agent follows now costs more than the guide allows, and the single file the gate loads has 6,217 B of headroom left) → move one section behind a pointer in `docs/` and keep the map's figures current · gate: budget (it enforces the 40,960 B single-file cap and checks the map's arithmetic, but caps no route sum — that is the instrument gap).

[INFO]
- `docs/agent/AGENT_READING_MAP.md` is now gate-checked (it "matches 10 file(s) and its route sum"), so the figures above are asserted by the same command that passed, not by this audit alone.
- Aider's `read:` list is 49,950 B, inside the 60 KiB guide; no finding.

## Unresolved

| # | Finding | Owner action that closes it |
| --- | --- | --- |
| 1 | Route total 62,828 B vs the 60 KiB guide; `AGENTS.md` at 84.8% of its budget | Move a section to `docs/` behind a pointer; optionally add a route-sum ceiling to `verify:agent-config` |

## Files Changed

None — report-only sweep (this report only).

SCOPE: 16 rule/route files read (8 root/platform, 4 scoped, Aider config + its 2 reads, the gate) | 15 matrix rows (8 root, 4 scoped, 2 config, 1 gate) | 27 cited scripts + 3 cited paths resolved by `verify:agent-config` exit 0 | 1 route doc re-measured (`AGENT_READING_MAP.md` 4,939 B) | 3 generated ledgers measured, not opened | `rules:load` exit 0, `verify:agent-config` exit 0

SEVERITY: crit=0 high=0 med=1 low=0 info=0
