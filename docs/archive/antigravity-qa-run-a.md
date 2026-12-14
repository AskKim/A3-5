# Antigravity Q&A — Run A

## PART 1 — FOR HUMANS

This page records the direct answers from **Run A** (an Antigravity session in this repository) to 13 questions about how Antigravity loads, truncates, and prioritizes repository rule files (`AGENTS.md`, `GEMINI.md`, `prompts/master_system_prompt.md`, and `.agents/`).

## PART 2 — FOR AI / DEVELOPERS

## Question 1
> Which rule files did you load, exactly? Name every path from this repo only; say which ones you loaded without being asked.

### Answer

#### 1. Loaded automatically without being asked (injected by the Antigravity harness into `<user_rules>`)
- `AGENTS.md` (truncated at 15,654 bytes remaining; the first ~24 KB was injected automatically, and the tail was not read)
- `GEMINI.md` (injected in full)

#### 2. Loaded by me on Turn 1 (in response to "Load the system", following `<SYSTEM_RULES_DIRECTIVE>` in `AGENTS.md` / `GEMINI.md` after `npm run rules:load` failed with `tsx: not found`)
- `prompts/master_system_prompt.md` (read in full)
- `docs/agent/AGENT_READING_MAP.md` (read in full, as referenced by `AGENTS.md` §1)

#### 3. Not loaded
No other rule, platform-copy, or reference files in the repo (such as `FREEBUFF.md`, `CLAUDE.md`, `.cursor/rules/project.mdc`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, etc.) were loaded.

## Question 2
> Was anything truncated? Any file cut, dropped tail, size/character/token threshold hit, and did you get a visible warning or nothing at all?

### Answer
- **`AGENTS.md` — Yes, truncated.** The auto-injected `<RULE[/home/antigravity/AskKim/A3-5/AGENTS.md]>` block in `<user_rules>` dropped the tail of the file (cutting off mid-sentence in §8) and ended with an inline marker:
  `<truncated 15654 bytes>`
  Based on the file's ~39.6 KB size, roughly the first ~24 KB (~24,000 bytes) was kept before hitting the harness's per-rule injection limit. There was no separate warning banner or error—only that inline `<truncated 15654 bytes>` tag at the cut point.
- **`GEMINI.md` — No.** All 15,605 bytes were injected in full with no truncation.
- **`prompts/master_system_prompt.md` — No.** All 54 lines (13,706 bytes) were read in full via `view_file`.
- **`docs/agent/AGENT_READING_MAP.md` — No.** All 101 lines (5,869 bytes) were read in full via `view_file`.

## Question 3
> On disagreement, what wins? Is there a documented precedence between `AGENTS.md`, `GEMINI.md`, and any other rule file, or does the model resolve it?

### Answer
1. **`AGENTS.md` vs. platform-specific rule copies (`CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`, etc.):**
   - **Documented precedence:** `AGENTS.md` wins. [`docs/agent/AGENT_READING_MAP.md`](../agent/rules/AGENT_READING_MAP.md) §2 explicitly states: *"Every copy names `AGENTS.md` as its canonical source. When a copy and `AGENTS.md` disagree, `AGENTS.md` wins and the copy is the bug."*

2. **`AGENTS.md` vs. `GEMINI.md` vs. `prompts/master_system_prompt.md`:**
   - **No strict tie-breaker documented among the three** in the loaded text:
     - `prompts/master_system_prompt.md` treats all three (`master_system_prompt.md`, `GEMINI.md`, `AGENTS.md`) as equally binding operational rules.
     - `AGENTS.md` §1 calls `prompts/master_system_prompt.md` the *"Canonical Rules File"*, while `AGENT_READING_MAP.md` §1–2 calls `AGENTS.md` the *"Canonical rules"* and scopes each of the three to different domains (`AGENTS.md` = general rules/layers/status/landing; `master_system_prompt.md` = output protocol/execution/coding invariants; `GEMINI.md` = handoff and plan protocol).
     - *(Note: the last 15,654 bytes of `AGENTS.md` were truncated in `<user_rules>`, so if a tie-breaker exists in that tail, it was not loaded.)*
   - **In practice, the model resolves any conflict** between those three (guided by each file's domain scope, or by asking/pushing back if a conflict is material). At the Antigravity harness level, both `AGENTS.md` (truncated) and `GEMINI.md` are injected inside `<user_rules>` with equal priority ("take precedence over any other instructions"), above tool-read files like `prompts/master_system_prompt.md`.

## Question 4
> Were any rules demoted to pointers? Did the file get replaced by a `- path — description` line instead of its full text?

### Answer
1. **By the Antigravity harness: No.**
   - Neither `AGENTS.md` nor `GEMINI.md` was replaced by a `- path — description` pointer line. Both were injected directly into `<user_rules>` with their actual contents (`GEMINI.md` in full; `AGENTS.md` up to ~24 KB with `<truncated 15654 bytes>`).
   - Other repo rule/doc files (`FREEBUFF.md`, `CLAUDE.md`, `docs/agent/PLAN_LIFECYCLE.md`, etc.) were simply not auto-injected by the harness at all (they were not replaced by harness-generated pointer lines).
   - *(The only things listed as short `name: description` lines by the harness are Antigravity's own `<skills>` — `gdrive`, `github`, `env-setup`, `generative_ui`, `migrate-workflows`, `web-app-development` — not repo rule files.)*

2. **Inside the repo's own rule files (by repo design): Yes.**
   - Per `docs/agent/AGENT_READING_MAP.md` §5, `AGENTS.md` and `GEMINI.md` intentionally move detailed procedures, tables, and edge cases out of the always-loaded files into `docs/` behind inline pointers (e.g., `FREEBUFF.md`, `docs/agent/PLATFORM_SHELLS.md`, `docs/agent/IOS_STORAGE_ROUTING.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/agent/LANDING.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/FULL_SWEEP_SKILL.md`, `docs/RECEIPTS_SKILL.md`).
   - Because the harness only auto-loads `AGENTS.md` and `GEMINI.md`, those pointer-target files are not in context unless explicitly read.

## Question 5 (Double Load)
> If both `AGENTS.md` and `.agents/AGENTS.md` exist, do both load and does the same rule appear twice in context?

### Answer
1. **In this repo right now:** Only `./AGENTS.md` exists; `.agents/` (and `.agents/AGENTS.md`) does not exist in `/home/antigravity/AskKim/A3-5`, so no double load of `AGENTS.md` occurred here.
2. **What is directly observed in Antigravity's `<user_rules>` injection:**
   - The harness injects each discovered rule file as its own `<RULE[<absolute-path>]>` block without deduplicating overlapping content across files (for example, both `/home/antigravity/AskKim/A3-5/AGENTS.md` and `/home/antigravity/AskKim/A3-5/GEMINI.md` were both injected, so shared rules like `BOOT_ENTRY_LOCK_CHECKSUMS`, `Landing Authority`, `PLANS:`, and three-layer boundaries appear twice in context).
3. **What is unverified (`// UNVERIFIED`):**
   - Whether Antigravity's rule-discovery scanner actually reads `.agents/AGENTS.md` in addition to root `AGENTS.md` (or skips/deduplicates one of them) cannot be verified from this session because `.agents/AGENTS.md` is not present in the workspace and the harness source is outside the VM. *If* the harness treats `.agents/AGENTS.md` as a separate rule path, then based on how `<RULE[...]>` blocks work, both would load and duplicate the rules in context.

## Question 6 (Global / User-Level Rules)
> Is anything loaded from outside the repository—a home directory or account-level rules file—and does it sit above or below the repo files?

### Answer
1. **From outside the repository (home directory / account-level rule files): No.**
   - In `<user_rules>`, the only `<RULE[...]>` blocks injected are the two repository files:
     - `/home/antigravity/AskKim/A3-5/AGENTS.md`
     - `/home/antigravity/AskKim/A3-5/GEMINI.md`
   - There are no global/user-level rule files in `/home/antigravity` (or `/home/antigravity/.gemini`) and no account-level `<RULE[...]>` blocks loaded into context.
   - *(Note: Account-level Antigravity `<skills>` — `gdrive`, `github`, `env-setup`, `generative_ui`, `migrate-workflows`, `web-app-development` — are listed as summaries in `<skills>` outside `<user_rules>`, but none of them are rule files and none were loaded into context unless looked up via `lookup_skill`.)*

2. **Relative position vs. repo files:**
   - **Above repo files (in prompt order):** Antigravity's built-in harness system instructions (`<identity>`, `<user_information>`, `<subagents>`, `<artifacts>`, `<execution_environment>`, `<guidelines>`, `<communication_style>`, etc.) sit *above* `<user_rules>` in the system prompt, while `<user_rules>` itself states that the repo rule files inside it *"take precedence over any other instructions"* (subject to platform-level safety/sandbox `<guidelines>`).
   - **No external user/account `<RULE[...]>` file** sits either above or below the repo files, because none was loaded.

## Question 7 (Exact Opener, Verbatim)
> What is the literal required opening output for a session in this repo — the `ALIGNED` / `NOW:` / `PLANS:` / `STATUS:` sequence — and does it include `quiet=<n>` and `EXISTING INCOMPLETE:`?

### Answer

#### 1. Literal Opening Sequences (from `AGENTS.md` §0 & §7, `GEMINI.md`, and `prompts/master_system_prompt.md` §0)

- **Active coding task (standard opener):**
  ```text
  ALIGNED
  NOW: <YYYY-MM-DD HH:MM CST|CDT>
  PLANS: mine=<topic|none> held=<n> open=<n>
  STATUS: <state of the work now, <= 45 chars>
  ```
  - If `docs/plans/` holds no `handoff-*` or `plan-*` file at all, line 3 is `NO PENDING WORK` instead of `PLANS: ...`.

- **Read-only / no task given (`master_system_prompt.md` §0):**
  ```text
  ALIGNED: Rules active.
  NOW: <YYYY-MM-DD HH:MM CST|CDT>
  ```
  *(Stops there; `PLANS:` and `STATUS:` are omitted.)*

- **Clean AI Studio GitHub import / fast-boot (`AGENTS.md` §0):**
  ```text
  ALIGNED
  NOW: <YYYY-MM-DD HH:MM CST|CDT>
  Ready: The Free Pedigree Project (port 3000).
  ```

#### 2. Does it include `quiet=<n>`?
- **Conditionally, yes.** `quiet=<n>` is appended to the `PLANS:` line **only when** one or more plan holds have a stale heartbeat (older than 8 hours):
  ```text
  PLANS: mine=<topic|none> held=<n> open=<n> quiet=<n>
  ```
  When no claim is stale, `quiet=<n>` is omitted.

#### 3. Does it include `EXISTING INCOMPLETE:`?
- *(Exact literal prefix is `EXISTING INCOMPLETE: <comma-separated names>`, with a space—not `EXISTING: INCOMPLETE`.)*
- **Conditionally, yes — only when *other* unfinished `handoff-*` / `plan-*` files exist in `docs/plans/` (excluding `suggestions-backlog.md`).**
- **Placement note across the rules:** `prompts/master_system_prompt.md` §0 mentions `EXISTING INCOMPLETE: handoff-<topic>, plan-<topic>` alongside the line-3 startup status, while `GEMINI.md` and `prompts/master_system_prompt.md` §1 (*Zero Postmortems, One Close-Out Rule*) place `EXISTING INCOMPLETE: ...` at the **end** of the reply (after building/responding) when other unfinished files remain.

## Question 8 (Canonical File & Disagreements)
> Which file is canonical here, and what happens when the files disagree with it? In this tree `AGENTS.md` §1 calls `prompts/master_system_prompt.md` the "Canonical Rules File" while the copies say `AGENTS.md` wins — what do you treat as authoritative?

### Answer
1. **Why two files are called "canonical" (different scopes):**
   - `AGENTS.md` §1 calls `prompts/master_system_prompt.md` the **"Canonical Rules File"** (the protected core prompt with execution rules, token-spend limits, and coding invariants).
   - `docs/agent/AGENT_READING_MAP.md` §2 calls `AGENTS.md` the **canonical source for platform copies** (`CLAUDE.md`, `.cursor/rules/project.mdc`, `.github/copilot-instructions.md`, `.windsurfrules`, `.clinerules`, `.roorules`): *"When a copy and `AGENTS.md` disagree, `AGENTS.md` wins and the copy is the bug."*

2. **What happens when files disagree:**
   - **Platform copy vs. `AGENTS.md`:** `AGENTS.md` wins; the copy is treated as stale/buggy.
   - **`AGENTS.md` vs. `GEMINI.md` vs. `prompts/master_system_prompt.md`:** No automated or documented tie-breaker exists among these three—`master_system_prompt.md` declares all three equally binding.

3. **What I treat as authoritative:**
   - **By domain scope:**
     - `prompts/master_system_prompt.md` for execution protocol, output format, token spend, and coding invariants.
     - `GEMINI.md` for handoff/plan/claim lifecycle and startup `PLANS:` reporting.
     - `AGENTS.md` for architecture/layers, platform shells, status/handoff lines, and landing authority (and over any platform copy).
   - **At the Antigravity harness level:** `AGENTS.md` (truncated) and `GEMINI.md` are auto-injected inside `<user_rules>`, whereas `prompts/master_system_prompt.md` is only in context after being read via tool call (`npm run rules:load` / `view_file`).
   - **On a direct contradiction among the big three:** I follow the more specific rule in its owning domain (e.g., `GEMINI.md` for plan close-out placement of `EXISTING INCOMPLETE:`), or—if the contradiction materially affects behavior, gates, or scope—surface it and ask rather than silently guessing. *(Also note: in this session `AGENTS.md` was truncated with 15,654 bytes dropped, so rules in that tail are not in context unless explicitly read.)*

## Question 9 (Instruction Size in Context & Dropped Content)
> How much instruction is in context, and is anything silently dropped? Full `AGENTS.md` + `GEMINI.md` + `master_system_prompt.md` is 68,959 bytes (~17K tokens): report what you actually received and what you can tell is missing.

### Answer

#### 1. What I Actually Received (Exact Byte Counts)
- **Auto-injected by Antigravity (`<user_rules>`):**
  - `AGENTS.md`: **23,994 bytes** received out of 39,648 bytes (`15,654 bytes` truncated at the end; ~6.0K tokens).
  - `GEMINI.md`: **15,605 bytes** received out of 15,605 bytes (full; ~3.9K tokens).
  - *Auto-loaded subtotal:* **39,599 bytes** (~9.9K tokens).
- **Loaded explicitly via `view_file` on Turn 1:**
  - `prompts/master_system_prompt.md`: **13,706 bytes** received out of 13,706 bytes (full; ~3.4K tokens).
  - `docs/agent/AGENT_READING_MAP.md`: **5,869 bytes** received out of 5,869 bytes (full; ~1.5K tokens).
- **Totals in context:**
  - Core trio (`AGENTS.md` partial + `GEMINI.md` + `master_system_prompt.md`): **53,305 bytes** out of **68,959 bytes** (~13.3K tokens out of ~17.2K tokens).
  - Including `docs/agent/AGENT_READING_MAP.md`: **59,174 bytes** out of **74,828 bytes** (~14.8K tokens).

#### 2. What Is Missing & Whether Anything Was *Silently* Dropped
- **Visibly truncated (not silent):** The final **15,654 bytes** (~3.9K tokens) of `AGENTS.md` were dropped by the harness's ~24 KB per-rule cap, cutting off mid-sentence in §8 (*"Sync at each block boundary"*) and dropping the rest of §8 and any later sections (e.g., branch topology, full sweep, receipts pointers referenced in `AGENT_READING_MAP.md` §4). This was visibly marked with `<truncated 15654 bytes>`.
- **Not auto-loaded by the harness (would be missing if an agent didn't read them):**
  - `prompts/master_system_prompt.md` (13,706 B) is **not** auto-injected by Antigravity; it is only in context because I read it manually on Turn 1.
  - Pointer-target rule/reference files (`FREEBUFF.md`, `docs/agent/PLAN_LIFECYCLE.md`, `docs/agent/PLATFORM_SHELLS.md`, `docs/agent/IOS_STORAGE_ROUTING.md`, `docs/agent/LANDING.md`, `docs/agent/LIVE_HOSTING_AND_TOPOLOGY.md`, `docs/AGENT_RULES_GENERATED_FILES.md`, `docs/FULL_SWEEP_SKILL.md`, `docs/RECEIPTS_SKILL.md`) were not auto-loaded.
- **No silent mid-file drops detected** in the bytes that *were* delivered for `AGENTS.md` (first 23,994 B), `GEMINI.md`, `prompts/master_system_prompt.md`, or `docs/agent/AGENT_READING_MAP.md`.

## Question 10 (Byte Cap: How It's Measured)
> Confirm the 24K bytes decimal (not 24,576) per rule file and whether that is measured before or after expanding `@label/path` includes. `AGENTS.md` is 39,648 bytes — did you receive the whole file or the first 24,000?

### Answer
1. **Did I receive the whole `AGENTS.md` or the first ~24,000 bytes?**
   - **Only the first 23,994 bytes** (23,881 characters), ending right at the newline after `...and when commits of yours are unlanded, since unlanded work\n`, followed by `<truncated 15654 bytes>` (`23,994 + 15,654 = 39,648` total bytes on disk).

2. **Confirmed: 24,000 bytes decimal (24 KB), per rule file (not 24,576 / 24 KiB, and not shared across files):**
   - **Decimal 24,000 bytes:** The next line in `AGENTS.md` (`  is invisible to the other chats...`) would cross `24,000` bytes (well below `24,576`), so the harness stopped at the last newline `<= 24,000` bytes (`23,994 B`).
   - **Per rule file:** `GEMINI.md` (`15,605 bytes`) was injected in full right after `AGENTS.md` (39,599 bytes combined across both `<RULE[...]>` blocks), confirming the 24,000-byte ceiling is applied **per rule file**, not as a combined `<user_rules>` budget.

3. **Before or after expanding `@label/path` includes?**
   - **Measured on raw file bytes; no includes were expanded.** Neither `AGENTS.md` nor `GEMINI.md` had any `@...` or markdown-link targets expanded into `<user_rules>`—the raw text of each file was injected verbatim (with `@engine/*`, `@features/*`, etc. remaining literal TypeScript path aliases, and `docs/...` links remaining literal markdown links). *(Whether Antigravity has a separate `@path` include syntax elsewhere is unverified here since neither file uses `@path` file-include directives.)*

## Question 11 (20,000-Token Aggregate)
> Did any file get demoted to a pointer, and which one? `AGENTS.md` (39,648 B) + `GEMINI.md` (15,605 B) is roughly 14K tokens, so this should not have fired — did it?

### Answer
- **Did any file get demoted to a pointer?** **No.** Neither `AGENTS.md` nor `GEMINI.md` was demoted to a pointer.
- **Did a 20,000-token aggregate cap fire?** **No** (no pointer demotion occurred).
  - Even before truncation, `AGENTS.md` (39,648 B) + `GEMINI.md` (15,605 B) = 55,253 B (~13.8K tokens).
  - After the 24,000-byte per-file cap truncated `AGENTS.md` to 23,994 B, the actual injected `<user_rules>` payload was **39,599 B** (~9.9K tokens)—well below ~20K tokens—and both files were injected as full `<RULE[...]>` blocks.

## Question 12 (`.agents/rules/`: `@filename`, YAML Frontmatter, and Flat vs. Nested Scanning)
> `.agents/rules/`:
> 1. Does a plain `@filename` reference inflate the budget?
> 2. Does a file with missing or invalid YAML frontmatter get silently discarded?
> 3. Does scanning stay flat, or do nested files need `.agents/rules.json`?

### Answer (`// UNVERIFIED` — Cannot Be Verified From This Session)
- **Not present in this repo:** Neither `.agents/rules/` nor `.agents/rules.json` exists in `/home/antigravity/AskKim/A3-5` (or `/home/antigravity`), so none of these behaviors were triggered or observed in this session.
- **Harness code is outside the VM:** The Antigravity rule-loader/scanner implementation is not visible inside the VM, so I cannot inspect its parser or directory-walk logic without guessing (which the repo rules forbid).
- **What is observed on the files that *did* load (`AGENTS.md` and `GEMINI.md`):**
  - Neither `AGENTS.md` nor `GEMINI.md` has YAML frontmatter, and both loaded into `<user_rules>`.
  - Neither file had `@...` tokens expanded into `<user_rules>` (`@engine/*`, `@features/*`, etc. stayed literal text).
- **To verify these three `.agents/rules/` behaviors empirically**, you would need to test with actual fixture files under `.agents/rules/` in a fresh Antigravity session (or check Antigravity's own documentation/release notes).

## Question 13 (Subfolders)
> Confirm no subfolder rule files are loaded.

### Answer
- **Confirmed: No subfolder rule files were loaded.**
- `<user_rules>` contains **only** the two repository-root files:
  - `/home/antigravity/AskKim/A3-5/AGENTS.md` (truncated to first 23,994 B)
  - `/home/antigravity/AskKim/A3-5/GEMINI.md` (full 15,605 B)
- Subfolder rule files that exist in the repo—such as `.cursor/rules/project.mdc`, `.cursor/rules/android-wrapper.mdc`, `.cursor/rules/engine-and-features.mdc`, `.roo/rules`, `docs/AGENT_RULES_GENERATED_FILES.md`, and `docs/agent/PLATFORM_RULES_FINDINGS.md`—were **not** auto-loaded into `<user_rules>`.

---

## Follow-up (same session)

> Note: This follow-up ran in the **same session** as Run A. Questions requiring a **fresh session** (`<user_rules>` rebuilt at session start from `.agents/rules/*`, `.agents/AGENTS.md`, or an enlarged `GEMINI.md`) cannot be observed from inside an already-started session and are marked `// UNVERIFIED` accordingly. No temporary `.agents/` fixtures were left in the tree.

### A. The `.agents/rules/` gap
- **A1** (`// UNVERIFIED`): Requires a fresh session to observe `<user_rules>` after creating `.agents/rules/probe-plain.md`; this same-session run cannot trigger session-start rule discovery.
- **A2** (`// UNVERIFIED`): Depends on A1's fresh-session `<RULE[...]>` output; in this session's `<user_rules>`, `@engine/*` / `@features/*` tokens in `AGENTS.md` and `GEMINI.md` were not expanded.
- **A3** (`// UNVERIFIED`): Requires a fresh session with `@[label](../../AGENTS.md)` inside `.agents/rules/probe-plain.md`.
- **A4** (`// UNVERIFIED`): Requires a fresh session with valid/invalid YAML frontmatter fixtures in `.agents/rules/`.
- **A5** (`// UNVERIFIED`): Requires a fresh session with `.agents/rules/sub/probe-nested.md` and `.agents/rules.json`.

### B. The double-load gap
- **B1** (`// UNVERIFIED`): Requires a fresh session with `.agents/AGENTS.md` present at session start to observe whether two `<RULE[...]>` blocks appear.
- **B2** (`// UNVERIFIED`): Requires a fresh session with contradictory sentences in `AGENTS.md` and `.agents/AGENTS.md`.
- **B3** (`// UNVERIFIED`): Requires a fresh session with a ~30 KB `.agents/AGENTS.md` to observe its truncation boundary.

### C. Calibration of the 24,000-byte cap
- **C1** (`OBSERVED` on `AGENTS.md`, partial `// UNVERIFIED` for mid-line): On `AGENTS.md` (39,648 B), `<user_rules>` kept **23,994 bytes** (`23,881` chars) and dropped the line starting at byte 23,995 (`  is invisible to the other chats...`) because that line would cross 24,000 bytes; no padding was added. Behavior when a *single* line spans across byte 24,000 with no prior `\n` is `// UNVERIFIED` without a fresh-session fixture.
- **C2** (`OBSERVED` on `AGENTS.md`, `// UNVERIFIED` at exact 24,000 B): The `<RULE[/home/antigravity/AskKim/A3-5/AGENTS.md]>` tag (50 B) and `<truncated 15654 bytes>` marker (23 B) do **not** count against the 24,000-byte file slice—23,994 B of raw `AGENTS.md` content survived, and `23,994 + 50 + 23 = 24,067 > 24,000`. Whether a file of *exactly* 24,000 bytes keeps its final byte is `// UNVERIFIED` without a fresh-session fixture.
- **C3** (`OBSERVED` on `AGENTS.md`, `// UNVERIFIED` on 30 KB `GEMINI.md`): `AGENTS.md` kept the **head** (`0..23,994` B) and dropped the **tail** (`23,994..39,648` B). Confirming the same on a ~30 KB `GEMINI.md` is `// UNVERIFIED` without a fresh session.

### D. Scope and budget boundaries
- **D1** (`// UNVERIFIED`): Modifying `AGENTS.md` mid-session to observe whether the *next* turn's `<user_rules>` changes requires a multi-turn test and would leave the working tree dirty or alter `AGENTS.md`'s sha256 during this run.
- **D2** (`OBSERVED` up to ~59 KB): Reading `prompts/master_system_prompt.md` (13,706 B) and `docs/agent/AGENT_READING_MAP.md` (5,869 B) via `view_file` (plus `docs/README.md` at 15,767 B and `docs/agent/PLATFORM_RULES_FINDINGS.md`) did not demote any `<user_rules>` file to a pointer; whether `view_file` bytes would count if total context approached a 20,000-token rule aggregate is `// UNVERIFIED`.
- **D3** (`OBSERVED` in VM, `// UNVERIFIED` outside VM): In this VM, `/home/antigravity` has no `~/.antigravity*` directory and `~/.gemini` has no rule files, so **none are configured here**; whether an Antigravity host UI pane or account-level rules surface exists outside the VM is `// UNVERIFIED` from inside the VM.
- **D4** (`OBSERVED`): Opening `android-wrapper/README.md` (lines 1–5) via `view_file` returned only the file contents; `.cursor/rules/android-wrapper.mdc` and other subfolder rule files did **not** load.

### Fresh-session observations

> Method: For each pass, temporary fixtures were created in `/home/antigravity/AskKim/A3-5`, inspected verbatim inside a brand-new `self` subagent conversation on the same workspace (instructed not to read files or run commands, reporting only its `<user_rules>` system prompt), and then deleted before writing or committing. Every pass's `<user_rules>` state was also corroborated by the parent session's next-turn `<user_rules>`. All fixtures were deleted (`git status` clean) before writing this section.

#### Pass 1 — `.agents/rules/probe-plain.md` + `.agents/AGENTS.md`
- **Fixtures:**
  - `.agents/rules/probe-plain.md` (61 B, plain markdown, no YAML frontmatter): `This is a plain probe rule referencing @AGENTS.md literally.`
  - `.agents/AGENTS.md` (15 B): `PROBE-SENTINEL`
- **`<RULE[...]>` paths observed (exact order) and kept byte counts:**
  1. `/home/antigravity/AskKim/A3-5/AGENTS.md` — **23,994 B** kept of 39,648 B (`<truncated 15654 bytes>`)
  2. `/home/antigravity/AskKim/A3-5/GEMINI.md` — **15,605 B** kept of 15,605 B (full)
  3. `/home/antigravity/AskKim/A3-5/.agents/AGENTS.md` — **15 B** kept of 15 B (`PROBE-SENTINEL\n`, full; harness adds one trailing blank line before `</RULE[...]>`)
  - `.agents/rules/probe-plain.md` — **0 B** (not injected; silently skipped).
- **Two `AGENTS.md` blocks?** **Yes** — root `AGENTS.md` and `.agents/AGENTS.md` both loaded as separate `<RULE[...]>` blocks (confirmed double load, no deduplication).
- **`PROBE-SENTINEL` count:** **1** (only inside `<RULE[.../.agents/AGENTS.md]>`).
- **`@AGENTS.md` expansion:**
  - In Pass 1, `probe-plain.md` was silently skipped because it lacked YAML frontmatter, so no block appeared.
  - **Pass 1b check (loaded rule with `@` references):** `.agents/rules/probe-at.md` (153 B on disk, valid `trigger: always_on` YAML frontmatter, body `Sentence with literal @AGENTS.md and link @[agents](../../AGENTS.md) here.`) **did** inject as `<RULE[/home/antigravity/AskKim/A3-5/.agents/rules/probe-at.md]>` (69 B body after stripping frontmatter), and **neither `@AGENTS.md` nor `@[agents](../../AGENTS.md)` expanded** — both remained literal text.

#### Pass 2 — `.agents/rules/` frontmatter, nesting, and `.agents/rules.json`
*(No `.agents/AGENTS.md` present during Pass 2.)*
- `.agents/rules/probe-bad.md` (78 B, unclosed `---` YAML frontmatter block): **Silently skipped** (not injected, no pointer, no error or warning).
- `.agents/rules/probe-ok.md` (78 B, valid YAML frontmatter with `trigger: always_on` + `description:`): **Injected** as `<RULE[/home/antigravity/AskKim/A3-5/.agents/rules/probe-ok.md]>`, with YAML frontmatter **stripped** (only the body `PROBE-OK-BODY` appeared inside the block).
- *(Follow-up check)* `.agents/rules/probe-notrigger.md` (80 B, valid YAML frontmatter with `description:` only and no `trigger:` key): **Silently skipped** (not injected and not listed as a pointer). Auto-injection of `.agents/rules/*.md` requires valid YAML frontmatter with `trigger: always_on`.
- `.agents/rules/sub/probe-nested.md` (89 B, valid `trigger: always_on` frontmatter, nothing at `.agents/rules/` top level, no `rules.json`): **Silently skipped** (flat top-level scan only; no error or warning).
- `.agents/rules.json` containing `{}` (with `sub/probe-nested.md` still present and nothing at `.agents/rules/` top level): **Both `.agents/rules.json` and `sub/probe-nested.md` were silently skipped** (not injected, no error or warning; `{}` did not enable nested scanning).

#### Pass 3 — ~30 KB `.agents/AGENTS.md` and ~30 KB `GEMINI.md`
- **Fixtures (Pass 3a):** `.agents/AGENTS.md` = **30,000 B** (300 × 100-byte numbered lines) and `GEMINI.md` = **30,105 B** (original 15,605 B + 145 × 100-byte numbered lines `GEMINI-PAD-0001`..`0145`).
- **Kept byte ranges:**
  - `/home/antigravity/AskKim/A3-5/AGENTS.md` (39,648 B): bytes **`0..23,994`** kept (`<truncated 15654 bytes>`), head-first.
  - `/home/antigravity/AskKim/A3-5/GEMINI.md` (30,105 B): bytes **`0..23,904`** kept (ending at `GEMINI-PAD-0083`, `<truncated 6201 bytes>`). **Confirmed: `GEMINI.md` is also cut head-first** at the last newline before byte 24,000 (`GEMINI-PAD-0084` would cross 24,000 at byte 24,005; the newline at byte 23,904 is excluded from the kept count, matching `30,105 - 23,904 = 6,201`).
  - `/home/antigravity/AskKim/A3-5/.agents/AGENTS.md` (30,000 B): **0 B inline — demoted to a path-only pointer** after `</RULE[.../GEMINI.md]>` inside `<user_rules>`:
    ```text
    The following user-defined rules exceeded the rules token budget and were excluded from inline injection. View the file for further instructions when relevant:
    - /home/antigravity/AskKim/A3-5/.agents/AGENTS.md
    ```
- **Pass 3b check (`GEMINI.md` restored to 15,605 B, `.agents/AGENTS.md` kept at 30,000 B):** `.agents/AGENTS.md` was **still demoted to the same path-only pointer** (0 B inline) once `AGENTS.md` (23,994 B) + `GEMINI.md` (15,605 B) = 39,599 B were already inline, whereas `AGENTS.md` (23,994 B) + enlarged `GEMINI.md` (23,904 B) = **47,898 B** fit inline in Pass 3a.
  - **Does `.agents/` get its own 24,000-byte slice?** Alongside `AGENTS.md` + `GEMINI.md` (39,599 B already inline), a 30 KB `.agents/AGENTS.md` overflows the aggregate rules token budget (between 47,898 B and 63,599 B / 69,599 B) and is demoted to a path-only pointer in load order (`AGENTS.md` → `GEMINI.md` → `.agents/AGENTS.md`) rather than receiving a 24,000-byte inline slice. Whether a 30 KB `.agents/AGENTS.md` gets a 24,000-byte head-first slice when loaded *without* `AGENTS.md` + `GEMINI.md` consuming ~39.6 KB of the aggregate budget is `// UNVERIFIED`.
  - **Pointer format nuance:** The harness emitted a bare path (`- /home/antigravity/AskKim/A3-5/.agents/AGENTS.md`) with no description, and excluded the later file that overflowed the running budget rather than demoting the largest earlier file.

#### Pass 4 — line boundaries, the aggregate interval, triggers and skills
*(Run in a new chat on the same workspace, since `<user_rules>` is rebuilt every turn. Fixtures deleted before writing.)*
- **No mid-line cut.** A `.agents/AGENTS.md` whose only line was **26,000 bytes** produced an empty
  `<RULE[…]`] block carrying just `<truncated 26000 bytes>`: **0 bytes kept**. The harness keeps only
  whole lines that fit under 24,000, so a file whose first line overruns contributes nothing. AI Studio
  is the opposite — it keeps 23,999 B and cuts mid-sentence.
- **Aggregate interval.** With root `AGENTS.md` (23,990 B kept) and `GEMINI.md` (15,935 B, full) already
  inline, a **15,000-byte** `.agents/AGENTS.md` injected **in full**: 54,925 B inline, no marker. A 30 KB
  one was demoted to the bare-path pointer when 39,599 B were already inline (69,599 B attempted). The
  threshold therefore lies **between 54,925 B and 69,599 B**; the exact byte is untested.
- **`trigger: glob` does not load.** `.agents/rules/probe-glob.md` with `trigger: glob` and
  `globs: src/**` was absent from `<user_rules>` before opening `src/main.tsx`, absent right after that
  read, and still absent on the following turn, which was checked separately. `always_on` remains the
  only trigger proven to inject a rule file.
- **Skills are listed, not injected.** `.agents/skills/probe-skill/SKILL.md` was absent on the turn it
  was created, then appeared on the **next** turn in the skills block as a one-line summary —
  `- **probe-skill**: probe` — with its body nowhere in `<user_rules>`. A skill is therefore discovered
  per turn and exposed as a name-and-description pointer; whether reading it mid-session injects the
  body was not tested.
- **Measurement caution.** The run reported `AGENTS.md` kept "~22,000" twice; the marker arithmetic
  disproves it (`40,035 − 16,045 = 23,990`). Quote 23,990, not the estimate.

#### Mid-session edits to `<user_rules>` files
- **Answer:** **The next turn's `<user_rules>` shows the new edit** (not the old text). `<user_rules>` is re-scanned and rebuilt from disk on every turn rather than frozen at session start.
- **Direct observations inside this single open session:**
  - Creating `.agents/AGENTS.md` on Turn 1 added `<RULE[.../.agents/AGENTS.md]>` to this session's `<user_rules>` on Turn 2; deleting it and creating `.agents/rules/probe-ok.md` on Turn 2 removed `.agents/AGENTS.md` and injected `<RULE[.../.agents/rules/probe-ok.md]>` on Turn 3.
  - Temporarily growing root `GEMINI.md` to 30,105 B in Pass 3a immediately updated `<RULE[.../GEMINI.md]>` on the next turn of this same session (showing `GEMINI-PAD-0001`..`0083` + `<truncated 6201 bytes>`), and `git checkout -- GEMINI.md` restored the original full text on the turn after that.
  - *(Root `AGENTS.md` itself was not edited since the prompt specified no fixture needed; the per-turn disk rebuild was directly observed on root `GEMINI.md` and `.agents/*`.)*

