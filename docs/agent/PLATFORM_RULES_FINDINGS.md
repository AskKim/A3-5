SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Agent rule carriers — what each platform loads, and what Freebuff needs to know

## PART 1 — FOR HUMANS

This repository states the same rules in ten full copies, because ten different assistant tools each
look for their own file, plus four path-scoped rule files that carry one directory's subset. This page
is the survey of all fourteen: what each tool actually loads, the size limit it enforces, and what
happens when a rule file is too big — which is "nothing visible". No platform
rejects an oversized file. It truncates it or drops the tail, the assistant reads a shorter rule set,
and the only symptom is an assistant that did not follow a rule.

The survey was done to explain one bad session on Freebuff: a reply came back stripped of part of its
required opening. The cause was not size. A runner-specific page, `FREEBUFF.md`, had drifted from the
rules it points at — it kept a bullet that `main` had since contradicted and its startup check had lost
a line — and nothing failed, because on every platform here a contradiction between rule files is
resolved silently by the model. That page is now fixed and recorded as IMP-618; this page is the rest
of what the session learned, so the next reader does not have to research it again.

**The four facts worth remembering.**

1. `AGENTS.md` is the cross-platform file. Codex, Freebuff, Devin/Windsurf, Cursor, Cline, Roo,
   Antigravity and most Copilot surfaces all read it natively; the per-tool copies exist for the
   surfaces that still do not.
2. The tightest documented cap that may apply to `AGENTS.md` is **24,000 bytes** (Antigravity), and
   possibly **12,000 characters** (Devin's per-rule-file cap, applicability unverified). `AGENTS.md` is
   **39,648 bytes** today.
3. The repo pins only **two sentences** word-for-word across all carriers (`claim`, `injection`). The
   startup-check sentence — the one that lost a line — is unpinned, which is why the drift was
   invisible.
4. Deleting a carrier is expensive (five append-only registry entries cite the unused ones); stubbing
   each to under 1,000 characters is the cheap direction, provided every pinned fragment survives.

**What is left**, in dependency order — the canonical chain is landed, the rest is not started: pin the
startup-check sentence in the gate so all carriers must agree; trim `AGENTS.md` to about 21,800 bytes and
lower the gate budget to 24,000; then stub the unused carriers.

## PART 2 — FOR AI / DEVELOPERS

**Provenance.** Measured on `45b81b2c` (2026-12-03) and re-measured on `8fd56121` (2026-12-04) with
`wc -c` on the tracked rule files — the full copies have not moved since — and from vendor documentation
read without logging into any product. Anything not stated on a vendor page is
marked *unverified*. Sizes and caps move; re-measure before quoting a number from this page.

Two runs measured the platforms themselves rather than their docs, and both pages are in the tree:
[`docs/antigravity-qa-run-a.md`](../antigravity-qa-run-a.md) — Run A, its same-session follow-up, and
the fresh-session observations — and [`docs/ai-studio-qa-run-a.md`](../ai-studio-qa-run-a.md) — Run A and
its next-turn observation. Where a row below says *measured*, that page is the evidence.

### The carriers, measured

Ten full copies, **103,532 bytes** in total:

| Carrier | Bytes | Read by |
| --- | --- | --- |
| `AGENTS.md` | 39,648 | Codex CLI, Freebuff, Devin/Windsurf, Cursor, Cline, Roo (setting), Copilot (cloud agent, CLI, VS Code Chat), Antigravity, Gemini CLI with `context.fileName` |
| `GEMINI.md` | 15,605 | Gemini CLI, Antigravity, Copilot (cloud agent, CLI, VS Code Chat) |
| `FREEBUFF.md` | 9,923 | Freebuff, when `AGENTS.md` §1's pointer is followed |
| `CLAUDE.md` | 6,446 | Copilot surfaces that read agent files, Cursor, Devin CLI, Cline (version-dependent) |
| `.github/copilot-instructions.md` | 6,040 | every Copilot surface |
| `.roorules` | 5,429 | Roo Code, when `.roo/rules/` is empty |
| `.roo/rules/project.md` | 5,429 | Roo Code (byte-identical twin of `.roorules`) |
| `.clinerules` | 5,351 | Cline |
| `.cursor/rules/project.mdc` | 4,906 | Cursor |
| `.windsurfrules` | 4,755 | Devin Desktop (ex-Windsurf), Cline auto-detect |

Four more files are path-scoped: each carries one directory's rules rather than the whole set, so they
are not copies and are counted apart. **4,826 bytes**, which makes **108,358 bytes across fourteen
instruction files** in the tree:

| Path-scoped rule file | Bytes | Read by |
| --- | --- | --- |
| `.cursor/rules/engine-and-features.mdc` | 1,396 | Cursor, scoped to the engine / features / utils paths |
| `.github/instructions/engine-and-features.instructions.md` | 1,258 | Copilot, `applyTo` the same directories |
| `.cursor/rules/android-wrapper.mdc` | 1,180 | Cursor, scoped to `android-wrapper/` |
| `.github/instructions/android-wrapper.instructions.md` | 992 | Copilot, `applyTo` `android-wrapper/` |

They are not carriers in the pinned-sentence sense: `verify-agent-config` lists them in `SCOPED_FILES`
and checks each one names the `AGENTS.md` section that binds it (`§2` or `§3`), not the `claim` and
`injection` bullets. A count of "ten carriers" means the full copies above; a count of instruction files
means fourteen.

`prompts/master_system_prompt.md` (13,706 bytes) is binding but is not a carrier: no platform loads it
by itself. The standard three-file route is `AGENTS.md` + `GEMINI.md` + that prompt = **68,959 bytes**
(≈17k tokens); a Freebuff session that also opens `FREEBUFF.md` spends **78,882 bytes**. There is no
`.agents/` directory in the repository and never has been, so neither platform's `.agents/` route finds
anything here today — and the two would treat one very differently if it were added, because Antigravity
reads it and AI Studio does not (measured, below). `.aider.conf.yml` already reads `AGENTS.md` and
`GEMINI.md` explicitly, and Aider reads nothing else.

### What the two runs measured

Both platforms were asked the same questions with the same fixtures, and they answered differently in
almost every row. All of this is measured in-session, not read from vendor documentation.

| Question | Antigravity | AI Studio |
| --- | --- | --- |
| Files injected at start | `AGENTS.md`, `GEMINI.md`, and `.agents/AGENTS.md` when present | `AGENTS.md` and `GEMINI.md` only |
| `AGENTS.md` kept | 23,994 B of 39,648, head-first, cut at the last newline below 24,000 | 23,999 B of 39,648, cut mid-line just before 24,000 |
| Truncation visible? | Yes — `<truncated 15654 bytes>` inside the block | Yes — a 78-byte `[TRUNCATED: This file exceeded the 24KB rule limit…]` marker |
| Cap shape | **24,000 bytes decimal, per file, on raw bytes**; the wrapper tag and marker are outside the budget. **Whole lines only** — a 26,000-byte single line is dropped entirely rather than cut mid-line | 24 KB per file; cuts mid-line, keeping 23,999 B of a 39,648-byte file |
| Aggregate budget | **Real** — 54,925 B inline held in full; a 30 KB `.agents/AGENTS.md` behind the two root files was demoted to a bare-path pointer at 69,599 B attempted. Threshold between those two | Not observed; nothing exceeded it |
| Re-read between turns? | **Yes** — `<user_rules>` is rebuilt from disk every turn, so a mid-session edit lands on the next turn | **No** — a fixture added mid-session never appeared, and a fresh chat did not see it either |
| `.agents/rules/*.md` | Read, but only with YAML frontmatter carrying `trigger: always_on`; body injected, frontmatter stripped. No frontmatter, no `trigger:`, or an unclosed block → silently skipped; `trigger: glob` with `globs: src/**` did not load even after the matching file was opened. Flat scan only; `.agents/rules.json` containing `{}` enables nothing | Not read — no such block ever appears |
| `.agents/skills/*/SKILL.md` | **Listed, not injected**: appears on the next turn as a one-line name-and-description item in the skills block, never in `<user_rules>`; reading it mid-session was not tested | Not loaded |
| `@`-form includes | Neither `@AGENTS.md` nor `@[agents](AGENTS.md)` expands; both stay literal | Unobservable — nothing carrying either form is loaded |
| Global or account rules | None found in the VM; a host-level surface stays unverified | None; the platform `<System>` sits above `<user_rules>` and wins |
| Precedence | Load order `AGENTS.md` → `GEMINI.md` → `.agents/AGENTS.md`, no tie-breaker language | Platform `<System>` overrides repo rules; no repo-vs-repo tie-breaker |

Two consequences for this repo. **A cap measured after expansion is a myth on both platforms** — nothing
expands, so 24,000 counts raw file bytes and a trim needs no include arithmetic. And **`.agents/` is live
on one platform and dead on the other**: adding it would help Antigravity alone, behind a frontmatter
gate (`trigger: always_on`) that this repo's plain Markdown would fail.

### Per-platform limits

| Platform | Rules location | Cap | Precedence |
| --- | --- | --- | --- |
| Codex CLI / Freebuff | `AGENTS.md` | **32 KiB combined** (`project_doc_max_bytes`), truncates deepest-first, warning only | one file, n/a |
| Antigravity | `AGENTS.md` + `GEMINI.md` + `.agents/AGENTS.md` + `.agents/rules/*.md` (`trigger: always_on`) | **24,000 bytes decimal per file, counted on raw bytes** (measured); head-first, cut at the last newline below 24,000; a real aggregate budget past which later files become bare-path pointers | none documented; load order is what decides — "rules are cumulative … rules don't replace each other" |
| Gemini CLI | one filename, `GEMINI.md` by default (`context.fileName`) | none documented | concatenated; "more specific typically overrides" |
| Devin Desktop (ex-Windsurf) | `.devin/rules/*.md` (preferred), `.windsurf/rules/*.md`, legacy `.windsurfrules`; global `~/.codeium/windsurf/memories/global_rules.md` | **12,000 characters per rule file**, **6,000** for the global file | frontmatter trigger: `always_on`, `model_decision`, `glob`, `manual` |
| Devin CLI | `AGENTS.md`, `AGENTS.local.md`, `AGENT.md`, `.windsurfrules`, `CLAUDE.md` | not documented | all alike, always on |
| Cursor | `.cursor/rules/*.mdc` only (a plain `.md` there is ignored); also reads `AGENTS.md` and `CLAUDE.md` | none; docs advise under 500 lines | four rule types: always, globs, description-decided, `@rule` |
| GitHub Copilot | `.github/copilot-instructions.md` + `.github/instructions/**/*.instructions.md` (`applyTo`) | none documented; ~1,000 lines advised | depends on surface: Visual Studio, JetBrains and Xcode read no `AGENTS.md` |
| Cline | `.clinerules/` or `.cline/rules/`; global `~/.cline/rules/`; reads root `AGENTS.md` and `~/.agents/AGENTS.md` | none documented | workspace beats global |
| Roo Code | `.roo/rules/`, `.roo/rules-{mode}/` recursive and alphabetical; `.roorules` fallback; global `~/.roo/` | none documented | global first, workspace wins, mode rules stack |
| Aider | none discovered; `read:` in `.aider.conf.yml` or `--read` | none, but every byte is a token every turn | n/a |
| AI Studio (Build) | root `AGENTS.md` + `GEMINI.md` only; `.agents/` is not read (measured) | **24 KB per file**, one cut per file at session start, visible marker; no aggregate observed | platform `<System>` above repo rules; no repo-vs-repo tie-breaker |

Four consequences that matter more than the table:

1. **`AGENTS.md` is the file to keep authoritative and small**, because it is the only one most tools
   read. A rule that lives only in `CLAUDE.md`, `.cursor/rules/` or the Copilot file is invisible to
   Freebuff, Codex and Antigravity.
2. **The tightest cap may be Devin's 12,000 characters**, not Antigravity's 24,000 bytes, if that cap
   applies to a root `AGENTS.md` fed through the Rules engine. *Unverified*; it is not a design driver
   while Devin stays stubbed.
3. **Nothing fails on oversize anywhere.** There is no rejection and no "I dropped something" message,
   so a size gate in this repo is the only warning anyone gets.
4. **Byte counts, not character counts.** These files are dense with em dashes and typographic quotes
   (3 bytes each): `AGENTS.md` is 39,648 bytes but 39,454 characters, so a character count understates
   the platform's number by 194.

### Freebuff, for a reader who has never run it

- **What loads automatically:** the repository `AGENTS.md` at the root, and nothing else. `GEMINI.md`,
  the per-tool copies and any parent-directory or global rules file are never injected. The repo asks
  each session to run `npm run rules:load`, which prints `AGENTS.md`, `GEMINI.md` and
  `prompts/master_system_prompt.md` into the conversation and writes a receipt **outside the tree** — a
  restored or fresh sandbox must re-run it, and a missing receipt is not evidence the rules were never
  read.
- **A second rule source is not a file:** the harness's own system prompt carries a large amount of
  behaviour (batching, sandbox rules, one-sentence reporting) that no repository file can see or edit.
- **No `@` include syntax.** A pointer is a plain path the agent must decide to open, so a pointer has
  to read as an instruction ("read X before Y"), never as a bare path. Antigravity's `@filename`
  reference and `@[label](path)` inline have no equivalent here.
- **Truncation is not observable from inside a session.** What is observable: `read_files` returns the
  whole file, so a session can quote sections that the startup injection may have cut. Treat the 32 KiB
  Codex default as an open question, not a finding.
- **Session mechanics:** shell commands are SYNC with a five-minute cap (background by hand, redirect to
  a log, poll); the filesystem is a per-chat worktree on a VM shared with other chats, and a sibling
  chat's folder is unreadable by design; checkpoints exclude `node_modules`, build output, caches and
  downloaded toolchains, and `/tmp` does not survive at all; no interactive sign-in is possible (so
  `npx convex login`, for example, cannot run here); `gh` is absent and `GH_TOKEN` plus `curl` covers
  the check-run and ref APIs; this runner reported Node 24.22.1 against a repo that requires 26, so a
  green local run is not the runtime that ships.
- **Landing:** the remote ruleset refuses a direct push of an unseen sha, so the recipe is push a
  branch, let `preflight` and `Validate Workflows…` go green on that sha, fast-forward `main`, delete
  the branch. The pre-push hook simulates the merge in the worktree and pins the tip it fetched, so a
  concurrent landing refuses the push by name instead of landing a stale tree; the simulation can leave
  residue staged, recovered with targeted `git restore --source=HEAD --staged --worktree -- <paths>`.
  Several chats land to the same `main`, so registry ids and plan claims get consumed between
  reservation and landing — this session's improvement id moved from IMP-613 to IMP-618 for exactly
  that reason.
- **The failure mode this page exists for:** a session lost its `EXISTING INCOMPLETE:` line. The cause
  was a page that contradicted the pages beside it — a stale bullet calling `main` "deliberately
  unprotected", and a startup check missing `EXISTING INCOMPLETE` and `quiet=` — on a platform with no
  precedence rule to settle the disagreement. The lesson: a runner-specific page is a **copy**, so it
  drifts unless a gate holds it to the canonical text.
- **If a Freebuff session looks stripped,** check in order: (1) was `npm run rules:load` run in this
  sandbox; (2) is `AGENTS.md` over 32 KiB; (3) does every carrier agree on the startup-check sentence;
  (4) is the reply missing a line that another carrier has. The first three are mechanical; the fourth
  is the drift detector.

### The same questions asked of other platforms, answered here

Probe lists for Antigravity and AI Studio ask which files load, whether truncation applies, whether
rules are demoted to pointers, what wins on disagreement, and what the exact opener is. Freebuff's
answers, with the unobservable ones named:

| Question | Answer |
| --- | --- |
| Which rule files load? | `AGENTS.md` automatically; `GEMINI.md` and the master prompt only when `npm run rules:load` runs; `FREEBUFF.md` only when its pointer is followed. |
| Truncation? | Not observable from inside. A full read returns all 39,648 bytes, so a session can quote the last 14 KB — whether the injection carried it cannot be seen. |
| Rules demoted to pointers? | No such mechanism observed. |
| Double load with `.agents/AGENTS.md`? | Not applicable to Freebuff — no such directory, and it auto-loads only `AGENTS.md`. Measured elsewhere: Antigravity double-loads it as a third block, AI Studio never reads it. |
| Global rules? | None documented and nothing outside the worktree is readable; the invisible layer is the harness prompt. |
| What wins on disagreement? | Nothing mechanical — the model resolves it, which is how the dropped line happened. |
| Canonical file? | `AGENTS.md` in practice (the only auto-loaded file), yet `AGENTS.md` §1 calls `prompts/master_system_prompt.md` the "Canonical Rules File" while the copies say `AGENTS.md` wins. That contradiction is still open. |
| Exact opener? | `ALIGNED`, `NOW:`, `PLANS:` (with `quiet=<n>`), `STATUS:` ≤ 45 characters, the `RECEIPTS:` block when triggered, and `Need from you:` last. |
| Platform rules for the app, from where? | The React/Vite/TypeScript lock and the `android-wrapper/` boundary: `AGENTS.md` §2 and the master prompt, enforced mechanically by `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/improvementRegistry.ts`. |
| If the app would not boot? | Repair the React app; never recode it in Kotlin. The boot-lock checksums fail the gates if the entry files change. |
| How much instruction is in context? | 68,959 bytes on the three-file route, 78,882 with `FREEBUFF.md` — roughly 17k tokens before any file is opened twice. |

### Decisions recorded (2026-12-03)

- **The `AGENTS.md` cap is 24,000 bytes decimal** (Antigravity's), with a working target of **~21,800
  bytes** — 367 bytes of slack from the trim arithmetic is too tight to live with. Enforce bytes, never
  `String.length`. Both runs settle the include question: nothing expands — not `@AGENTS.md`, not
  `@[label](path)` — so the cap counts raw file bytes and a trim needs no include arithmetic. Both forms
  stay forbidden in always-on files anyway, because a harness that did expand them would inflate the
  budget silently.
- **The constant cannot move alone.** Lowering `AGENTS_BUDGET_BYTES` in `scripts/verify-agent-config.ts`
  to 24,000 with 39,648 bytes of text turns `verify:agent-config` red at once, so the cap change and the
  trim are one job. The reminder belongs in the failure message first, then as a comment on the
  constant, then as one line in the reading map.
- **Devin/Windsurf stays a stub.** Its 12,000-character and 6,000-character caps are recorded as
  informational; the product is unlikely to be used. `.windsurfrules` is 4,726 characters today and
  already fits both, so a short stub can never be truncated there.
- **Platform balance, and what it decides (owner, 2026-12-03):** AI Studio drops to occasional use. This
  repository has crossed its 1,000-file import limit, so a full import needs patching before it boots,
  and the owner works on Antigravity and Freebuff by default, reaching for AI Studio only to spend spare
  Pro tokens. Three consequences. No carrier should exist for an AI Studio-only route, since `.agents/`
  is dead there anyway. Any `.agents/` work is worth doing only where Antigravity benefits, and it
  already reads `AGENTS.md`, so a duplicate `AGENTS.md` copy there earns nothing. And Antigravity's
  24,000-byte cap stays the binding size limit for `AGENTS.md` and `GEMINI.md`, because it is the cap
  that a platform actually in use will enforce on them.
- **Unused carriers are stubbed, not deleted.** Deletion costs five append-only registry entries
  (`imp-165`, `imp-372`, `imp-428`, `imp-447`) plus the docs that cite them; a stub of ≤ 1,000
  characters that keeps every pinned fragment is cheaper and cannot be truncated.

### Still unverified

- Antigravity, two leftovers: the exact aggregate byte, known only to lie between 54,925 B inline and
  69,599 B demoted; and whether reading a listed skill mid-session injects its body or only its
  name-and-description line. The cut rule is settled (whole lines only, never mid-line), the trigger
  question is settled (`always_on` is the only one; `trigger: glob` stayed absent across three turns),
  and nothing expands.
- AI Studio's UI-side surfaces: whether the Agents tab reads anything, and whether the import turn itself
  injects `<user_rules>` before the first chat turn. Its model can observe neither from inside a chat.
- Whether Codex's 32 KiB default applies to this Freebuff harness, and whether Devin's 12,000-character
  cap applies to a root `AGENTS.md`.

### What is left, in dependency order

1. **Canonical chain — landed.** `GEMINI.md` names `AGENTS.md` canonical, `AGENTS.md` §1 says the same
   in place of the "Canonical Rules File" bullet, and §7's `PLANS:` line carries `EXISTING INCOMPLETE:`.
   Run B re-asks question 8 against that wording.
2. **Pin the startup-check sentence** in `AGREED_BULLETS` (`scripts/verify-agent-config.ts`), which
   currently pins only `claim` and `injection`, so all ten full copies must agree.
3. **Trim `AGENTS.md`** to ~21,800 bytes — move Full sweep, Receipts and §0's fast-boot detail behind
   pointers, which lands at 23,633 bytes before the pointers themselves — then set
   `AGENTS_BUDGET_BYTES = 24_000`.
4. **Stub the unused carriers** to ≤ 1,000 characters, each keeping its pinned substrings.

### Re-measure

```bash
wc -c AGENTS.md GEMINI.md FREEBUFF.md CLAUDE.md .github/copilot-instructions.md \
  .roorules .roo/rules/project.md .clinerules .cursor/rules/project.mdc .windsurfrules
wc -c .cursor/rules/engine-and-features.mdc .cursor/rules/android-wrapper.mdc \
  .github/instructions/engine-and-features.instructions.md \
  .github/instructions/android-wrapper.instructions.md
npm run verify:agent-config
```

A page here that a later tip contradicts is the bug: fix or delete it in the same landing.
