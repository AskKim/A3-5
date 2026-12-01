# Agent Instructions: The Free Pedigree Project

**Last-Edited Timestamp:** 2026-12-01

<SYSTEM_RULES_DIRECTIVE>
Before reading code, answering questions, or proposing edits, load all three binding rule sets — this file, `GEMINI.md` and `prompts/master_system_prompt.md` — with `npm run rules:load`, then follow every rule, token-spend limit and coding invariant in them.
</SYSTEM_RULES_DIRECTIVE>

---

## 0. AI Studio GitHub Import Fast-Boot & Compact Output

When initializing or importing this repository into AI Studio (boot-to-ready with no requested app feature edits):
- **Keep Master Prompt Mandatory:** Always read `prompts/master_system_prompt.md` first (required).
- **Pre-Configured Runtime Facts (Skip Discovery Scans):**
  - Runtime/Stack: Web (`Node.js` + `npm` via `.npmrc` `legacy-peer-deps=true`, `audit=false`, `fund=false`). The web app is a React + Vite + TypeScript PWA (`src/main.tsx`); `android-wrapper/` is strictly a thin hybrid WebView shell.
  - Server/Env: `vite.config.ts` is already configured for `0.0.0.0:3000`, `base: '/'`, `hmr: false`, and `watch: null`. Storage uses client-side `sql.js`/IndexedDB with zero backend database and zero required env vars—do **not** scan `src/` for `process.env` or `import.meta.env` (create `.env.example` with `# No required environment variables.` only if missing).
- **Fast-Boot Skip List (Faster Working State):**
  - Do **not** read `ARCHITECTURE.md`, `ROADMAP.md`, `IMPROVEMENTS.md`, `EXTRACTION_INVENTORY.md`, `android-wrapper/`, `docs/`, `export/`, or `import/` on initial import.
  - Run **only** dependency install and app boot/compile (`install_applet_dependencies` + `compile_applet` in AI Studio, or `npm install` + `npm run build` / `npm run dev` in CLI/IDE agents) to bring up port `3000`. Do **not** run `npm test`, `npm run lint` (`tsc --noEmit`), or `npm run verify:improvements` on import-only boot unless `compile_applet` or dev startup fails (reserve full test/lint/invariant suites for turns that modify code).
- **Minimal Initial Screen Output:**
  - Suppress multi-line migration checklists, bulleted stack summaries, and postmortems. On clean GitHub import / boot-to-ready, output **only**:
    `ALIGNED`
    `Ready: The Free Pedigree Project (port 3000).`
  - On active coding tasks (non-import turns), follow `GEMINI.md` by emitting its status line right after `ALIGNED`, then the §7 `STATUS:` line: `PLANS: mine=<topic|none> held=<n> open=<n>` from `npm run verify:plans -- --mine <label>` (plus `quiet=<n>` when a claim's heartbeat has gone stale), or `NO PENDING WORK` when `docs/plans/` holds no plan file at all. Plan names are on demand (`--verbose`), not in the line.

---

## 1. System Rules Directive & Canonical References

- **Canonical Rules File:** `prompts/master_system_prompt.md` (do not delete, move, or edit without explicit confirmation from the user).
- **Pushback Is Expected (Required):** Disagree when the work warrants it — a wrong premise, a gate loosened instead of a defect fixed, a hidden failure, an obvious hole. One or two sentences, the evidence, the cheaper alternative, then the owner's decision. Refraining from pushback is how the owner misses things; the directive lives in `prompts/master_system_prompt.md` §1.
- **Release & Branch Context:** Alpha 2 (`0.1.0-alpha.2`) is released; current development is active Alpha 3 (`0.1.0-alpha.3`) modularity on a dedicated development branch inside `ask-kim/pedigree`. Unrelated future apps live in separate repositories, and shared content-agnostic framework code (`@engine/*`, reusable `@features/*`) will be extracted into standalone `engine` (`/engine`) before any future transfer of `/pedigree`. Defer creating standalone `engine` (`/engine`) until full modularity is achieved across the codebase (so `engine` is equally modular, needs no subsequent rewrite, and stays distinct from the app's own release line).
- **Canonical Repository Home:** `https://github.com/AskKim/Pedigree` is the permanent home of this codebase. The only expected variant of it is a branch of that repository; a copy of this app running anywhere else — another repository, a fork, an AI Studio import, an agent sandbox or a downloaded export — is a **development copy**, not the project. Do not treat a dev copy's branch name, workflow failures or missing Pages site as facts about the home repo. This distinction weakens only in part once the shared framework (`@engine/*`, `@features/*`) is split into its own repository: from then on, a framework instance elsewhere may be legitimate, while this app's home stays `AskKim/Pedigree`.
- **Boot-Entry Lock Guardrail:** Boot and entry initialization files (`src/main.tsx`, `src/App.tsx`, `index.html`) are protected by SHA-256 `BOOT_ENTRY_LOCK_CHECKSUMS` in `src/domain/improvementRegistry.ts`. Do NOT alter active boot/entry initialization unless explicitly requested and safe.
- **Architecture & Recovery Reference:** Consult `ARCHITECTURE.md`, `android-wrapper/README.md`, `ROADMAP.md`, and `IMPROVEMENTS.md` only when relevant to code-editing tasks (skip on initial AI Studio boot).
- **Preflight Launch, Reset & Re-arm Runbook:** `prompts/preflight/uni/pf-launcher-uni-readme.md` § *Resetting The Launcher (Agent Runbook)*. Any request to reset, re-arm, reopen a phase or start a repo fresh goes through that section's decision table, never by hand. Launcher step lines are generated from `prompts/preflight/uni/manifest/preflight.manifest.json` (regenerate with `node prompts/preflight/uni/scripts/gen-preflight.mjs --write`); `preflight-reset.mjs --full` deletes `docs/handoff-state.json` after copying it to `/tmp/pf-handoff-state.<ts>.json`; use `--reopen-phase A|B` to arm one phase again without discarding `history[]`.
- **Plan File Deletion:** A finished `handoff-*`/`plan-*` file in `docs/plans/` is deleted in the run that finishes it, and one found already finished at startup is deleted then — never carried forward as a standing notice. Keep a finished file only when the owner explicitly says to.
- **Handoff Slice Sizing:** a handoff/plan holds the fewest steps that still fit a single run on the smallest common agent platform (five-minute shell commands, one context window) — one checkpoint per slice, never sub-checkpoints. When a slice cannot finish in one run, record the remainder in its own row; this repo is worked from Freebuff, AI Studio and other runners, so a plan sized for one runner strands the rest.
- **Token Discipline & Terse Execution:** Prioritize direct tool execution over conversational prose. Do not output verbose preambles, apologies, or speculative commentary.

---

## 2. Critical Rule: The PWA Must Always Stay React

- **Never Convert PWA Away From React (Hybrid Wrapper Boundary):**
  - The web app (`/src/`, `/index.html`, `/vite.config.ts`, `/package.json`) MUST NEVER be converted, rewritten, or migrated away from **React + Vite + TypeScript**—not to Kotlin, Jetpack Compose, vanilla HTML/JS, or any other framework—even during GitHub import triage, bootability recovery, emergency fixes, or refactors.
  - `/android-wrapper/` creates a **hybrid packaging situation**: it is **ONLY a thin native Android WebView shell** (Kotlin + Gradle) that serves the compiled React PWA (`dist/` copied into `assets/www/`) and exposes narrow native bridges (printing, file export, native backup vault, back button).
  - If the app fails to boot or fails to compile after a GitHub import/upgrade, **diagnose and fix the React + Vite + TypeScript PWA directly**—NEVER recode the site in Kotlin.

---

## 3. The Three-Layer Architectural Boundary

To ensure long-term modularity, clean extraction, and test isolation, the codebase adheres to a strict three-layer boundary:

### 3.1 Content-Agnostic Engine Layer
- **Location & Alias:** `src/engine/` (`@engine/*`). The word "core" is intentionally avoided in code and layer names.
- **Domain Independence:** Must contain **zero livestock or pedigree terms** (no references to animals, breeds, litters, pedigrees, herds, ear tags, or barn chores).
- **Responsibilities:** Generic storage adapters, platform bridge contracts, device capability detection, binary encoding/decoding, cryptographic hashing and encryption, P2P/LAN synchronization protocols, and utility helpers.
- **Portability:** Designed to be extracted into standalone libraries without downstream dependencies on `/pedigree`.

### 3.2 Reusable Feature Modules Layer
- **Location & Alias:** `src/features/` (`@features/*`).
- **Feature Isolation:** Feature modules are self-contained business units.
- **Strict Prohibition on Cross-Feature Imports:** Feature modules must **never import directly from sibling feature modules** (`@features/feature-a` must never import from `@features/feature-b`).
- **Communication:** Cross-feature interactions must occur exclusively through `@engine/*` contracts or via composition in the application layer (`@app/*`).

### 3.3 Domain & Application Layers
- **Domain Location & Alias:** `src/domain/` (`@domain/*`) — formerly `src/core/`; houses livestock/pedigree domain logic (genetics, calendars, models, importers/exporters registrations, improvement registry). May import `@engine/*`; never imported by `@engine/*` or `@features/*`.
- **Application Location & Alias:** `src/app/` (`@app/*`).
- **Responsibilities:** Assembles the content-agnostic engine (`@engine/*`) with feature modules (`@features/*`).
- **Domain Logic:** Houses livestock/pedigree domain entities, multi-species configurations, phenotype/genotype definitions, breeding calendar rules, UI routing, branding, and application-level state orchestration.

---

## 4. Platform Capability Checks & Shell Fallback Behavior

### 4.1 Browser, Android WebView, Apple & Desktop Shells
The application must execute reliably across diverse host environments:
1. **Standard Modern Browsers (Chrome, Edge, Firefox, Safari):**
   - Use standard Web APIs with robust capability sniffing (`@engine/bridge/*`).
   - Primary storage: `SQLite WASM` backed by `OPFS` when available; fallback to `IndexedDB` (`IDB`) with transactional safety, quota recovery, and portable export/restore.
   - File exports: Use Web Share API (`navigator.share`) when available, falling back to programmatic `Blob` downloads.
2. **Android WebView Hybrid Shell (APK):**
   - Detect native bridge via `window.AndroidBridge` / `window.pedigreeNative`.
   - Native printing: Forward styled HTML to `PrintBridge.kt` for high-resolution offscreen rendering and system print spooling.
   - Native backup vault: Replicate encrypted/binary snapshots to native app storage (`NativeBackupVault.kt`).
   - Hardware back button: Intercept Android system back navigation via `BackNavigationBridge.kt`.
3. **Apple (iOS / macOS) & Desktop Shells (Electron / Tauri):**
   - Provide standard bridge abstractions (`@engine/bridge/*`) that native containers implement without modifying core application code.
   - Adapt feature detection for desktop windowing, local filesystem permissions, and native menus.

### 4.2 iOS Native Bridge & Native SQLite Storage Routing Guardrail
- **WebKit Eviction Vulnerability:** On iOS (`WebKit` / Safari / PWA / `WKWebView`), browser-managed storage (`IndexedDB`, Web SQL, and `localStorage`) is subject to aggressive automated eviction:
  - Apple `WebKit` automatically purges all client-side storage for sites not visited within 7 days under Intelligent Tracking Prevention (`ITP`).
  - Storage is also aggressively discarded during device memory or disk space pressure.
- **Mandatory iOS Native SQLite Routing:**
  - In any native Apple `WKWebView` wrapper or hybrid shell, persistence **must be routed through a native bridge** (`@engine/bridge/*` -> `IStorageAdapter`) to native iOS `SQLite` / app sandbox storage (`Documents/` or Application Support container) rather than relying on evictable `WebKit` storage.
  - The `@engine/storage/` adapter layer must support bridge-delegated persistence so offline registries and records survive OS eviction policies permanently.

---

## 5. Guardrails to Preserve Working Builds & Prevent Unrequested Rewrites

### 5.1 Protection of Working Alpha 2 Baseline Features
- Alpha 2 represents a tested, production-grade baseline.
- **Strict Prohibition on Unrequested Refactoring:** Agents must never refactor, restructure, or rewrite existing working modules in `src/components/`, `src/domain/`, `src/storage/`, `src/hooks/`, or `android-wrapper/` unless explicitly instructed for a specific task.
- **Additive Scaffolding:** Architectural improvements, stubs, and interfaces must be strictly additive and non-destructive.

### 5.2 Protected Staging and Isolation Policies for /import/
- **Read-Only Staging:** Agents and tooling may read from `/import/`, but MUST NEVER execute, test, serve, bundle, or import files from `/import/` without explicit user confirmation.
- **Isolation:** Contents in `/import/` are excluded from `tsconfig.json`, `vitest.config.ts`, and `vite.config.ts` so they cannot interfere with compilation or runtime execution.

### 5.3 Strict TypeScript Verification and Drift Invariants
- **No Type Escapes:** Never silence TypeScript compiler errors with `as any`, `@ts-ignore`, or `@ts-expect-error`. Resolve root types cleanly.
- **Automated Invariant Verification:** Every file modification must preserve existing invariants verified by `npm run verify:improvements`, `npm run verify:naming` and layer checks (`npm run verify:layers`, `npm run verify:engine`, `npm run verify:extraction`).
- **Verification Reporting (One Verdict Line):** end a finished turn with `Verified: PASS` or `Verified: FAIL — <the check that failed>` — never the gate list, command lines, test counts, timings or run order; a number appears only when it changes a decision, such as a moved bundle budget. The rule lives in `prompts/master_system_prompt.md` §1 and binds every agent.
- **Pre-Completion Build Verification:** Run `npm run verify` (two steps — `verify:gates` runs `tsc --noEmit` and every `verify:*` gate in about twenty seconds, then `verify:coverage` runs the full suite and enforces the coverage floor, so a five-minute shell runs the two separately and never drops a gate; `verify:sweep-parity` fails if CI drops one) plus `npm run build` before declaring tasks complete. Run `npm run verify:build` (`build` + `verify:chunks` + `verify:hidden-omission`) whenever imports changed; the last two are deliberately outside `verify` because they need `dist/`.

---

## 6. Token-Sparing Edit Discipline (Required)

Minimum tokens and minimum round trips are requirements here, not preferences. This extends the
"Diffs First" rule in `prompts/master_system_prompt.md` §1 to file writes and tool usage.

- **Diff-first writes:** Change an existing file with targeted edits (`str_replace` / patch hunks).
  Never whole-file-replace a file that already exists unless the user explicitly asks for a rewrite.
- **Diff-first reporting:** Show `git diff -- <path>` or a minimal unified diff, never full file
  contents. Collapse untouched regions with `// ... existing code ...`.
- **Read the window, not the file:** Locate with `code_search` / `glob`, then read only the lines
  needed (`offset` / `limit`, tens of lines). Never re-read a file you just wrote to confirm an edit
  the tool already acknowledged.
- **Batch:** Put independent tool calls in one response, and run several checks in one command,
  instead of serial round trips.
- **Scope the output:** Summarise tool output and quote only the lines that change a decision. No
  build logs, no unchanged code, no restating the prompt, no postmortems.
- **Verification reporting — one line when it passes:** A green run is reported as one short
  sentence ("All checks pass") and nothing else. Never enumerate the commands, test counts, exit
  codes, timings or files behind a pass, on any agent or platform; that list is output on request
  only. Name a check only when it failed, could not run, or was skipped, and quote just its failing
  output. Full-sweep reports are the deliberate exception: their contract is one status row per
  check, because the report is the deliverable.
- **Scratch space:** Logs, drafts and throwaway scripts live in `/tmp`, never in the repo.
- **Incremental docs:** Insert or replace only the affected section of a Markdown file. Do not
  regenerate whole documents by hand — including `MODULES.md`, the ledgers (`IMPROVEMENTS.md`,
  `PROMPT_CHANGES.md`) and this file — when a targeted edit is enough; where a generator is the
  source of truth, edit the source and regenerate exactly once with its documented command:
  `npx tsx scripts/list-modules.ts --write` for `MODULES.md`, `npm run regen:ledgers` for the ledgers.
- **Append-only ledgers (`IMPROVEMENTS.md`, `PROMPT_CHANGES.md`):** Both ledgers are generated files
  — their whole content is a render of their registry. To log work, add the registry entry —
  `src/domain/improvements/registry-part-*.ts`, or `src/domain/promptRegistry.ts` for prompts — then
  run `npm run regen:ledgers`. Never hand-edit a ledger: `npm run verify` re-renders it from the
  registry and reports every line that drifts.
  - **Improvements:** `decidedOn` opts the entry into the contract shape; `status` defaults to
    `active`, and `rejected`, `supersededBy` and `commitSha` apply where relevant. Ids need not be
    dense: when a concurrent merge already claimed the next number, take the one after it —
    `verify:improvements` fails on a reused or malformed id, and on a run of more than ten unused
    numbers (`IMPROVEMENT_ID_MAX_SKIP`). Reserve before writing: `npm run improvements:id -- claim`
    writes `src/domain/improvements/claims/IMP-NNN.json`; push that file to `main` first so the id is
    taken before the entry exists and no later merge can force a renumber.
  - **Prompts:** opt in with all three of `decidedOn`, `version` and `commitShaOrTag`. `supersedes`
    is optional — omit it for a first kept version, which has nothing to replace — but
    `status: superseded` requires `supersededBy`.
  - **Gates:** `verify:improvements` and `verify:prompts` each check registry invariants, the ledger
    header/entry contract and freshness against a fresh render, and both run in `npm run verify` and
    in every gating workflow (`ci`, `deploy-pages`, `release`, `build-android-apk`). Both also reject
    a half-opted-in entry (some ledger fields without the full opt-in), a `superseded` entry with no
    `supersededBy`, and any entry outside the pinned legacy ID lists (`LEGACY_IMPROVEMENT_ENTRY_IDS`,
    `LEGACY_PROMPT_ENTRY_IDS`) that omits the ledger fields, a `decidedOn` that is not a real
    `YYYY-MM-DD` calendar date, and a `supersededBy` that names no registry entry — so a new entry
    cannot be logged in the old shape.
- **Skill edits:** `cloud_manage_skills` has no patch API — every save rewrites the entire skill and
  needs approval, so each save produces another "replace skill?" prompt for the owner.
  **Therefore: never re-publish the account skill as part of ordinary repo work.** The canonical
  text lives in `docs/FULL_SWEEP_SKILL.md`; edit that file (and this section) instead, and publish
  only when the owner asks for it ("publish/update the skill") or the portable text changes for
  every project. Read back at most once after publishing, never re-save to check.

---

### Generated files, ids and merges

Three files are renders, not sources: `IMPROVEMENTS.md`, `PROMPT_CHANGES.md` and `MODULES.md`.
`.gitattributes` marks all three `merge=ours`, so a merge or rebase keeps the local render instead of
conflicting on it — that file is inert until the driver exists, and `scripts/install-git-hooks.mjs`
(run from `npm run prepare`) defines `merge.ours.driver` and `core.hooksPath=.githooks` in the clone.
`.githooks/post-merge` and `post-rewrite` then call `scripts/post-git-merge.sh`, which re-renders all
three from the merged registry and sources. **Never hand-resolve a rendered file:** regenerate it, and
commit the result (amend the rebased commit). `npm run verify` still fails if that render never ran.

- **A claim is a pair, and it self-repairs.** A plan's `held_by:` with
`docs/plans/claims/<plan>.json`, and an id's `claims/IMP-NNN.json` with its entry's `claimToken`,
merge as separate files, so one side can come from another chat. `scripts/post-git-merge.sh` runs
both reconcilers: `plans:claim reconcile` rewrites the marker from the claim (the claim wins),
`improvements:id reconcile` rewrites the claim from the landed entry (the entry wins). Both gates
name the command on a disagreeing pair.

- **New entries are new files.** Write `src/domain/improvements/entries/imp-<NNN>.ts` exporting
`IMP_<NNN>`, then `npm run regen:entries` (also part of `regen:ledgers`) rewrites `entries/index.ts`
(`NEW_ENTRIES`, spread after the frozen parts) and the folder README. Never edit `entries/index.ts` by
hand and never append to `registry-part-05.ts`.
- **One entry per outcome, not per step.** A slice of a refactor that is already logged (same
  `category`, overlapping `files`, target still `active`) is folded into that newest entry's `files`
  and `invariants` and named in its `summary` rather than taking a new id; a day of small fixes is one
  session entry. `verify:improvements` prints same-series fold-in candidates for the current day as
  advice and never fails on them — fix it in the entry you are about to write, not in the ledger.
- **Ids:** take the next free number above the last part id, from the remote rather than the local
tree. `npm run verify:entries` (inside `npm run verify` and CI) refuses a duplicate or an
out-of-order id; `npx tsx scripts/registry-entries.ts --fix-ids` renumbers the module and renames it,
which replaces the manual renumber a rebase used to require.

## 7. Chat Title Status Line (Required)

The owner reads progress from the chat title on a phone, so every reply opens with one line that fits
there — condensed, current, and paste-ready as the chat name.

- **The opener is two lines:** `ALIGNED`, then `PLANS: mine=<topic|none> held=<n> open=<n>` (`quiet=<n>` appended when a hold has gone stale), then
  `STATUS: <state of the work now>`. The `PLANS:` line answers whether this chat is on a plan and
  how many others are claimed; `STATUS:` is the working title — the owner reads it on a phone, so it
  names the plan or the patch in hand, never a finished step.
- **One line, ≤ 45 characters in total** — about two-thirds of a phone screen width. No second line,
  no paths, no trailing period, no full sentences.
- **Say what is true now:** the plan or handoff being worked, or the patch in hand
  (`STATUS: CI green, adding status protocol`). Rewrite it whenever the work moves — a finished step,
  a closed plan or an old commit must never stay as the line.
- **Condense rather than scramble:** a commit SHA appears only when it is the only useful fact
  (`STATUS: APK fix pushed (b4c6027)`).
- **Omit it only where the other status lines are omitted** — import-only fast-boot (§0), read-only
  Q&A, inline completions, and handoff-only requests.

---

## 8. Turn-End Handoff Line (Required)

Every reply closes with the one thing the owner has to supply, decide or press next — so a finished
answer is never mistaken for a finished job.

- **Last line of every reply:** `Need from you: <one concrete action, decision or answer>`, or
  `Need from you: nothing.` when the work genuinely needs no input. One line, no bullet list of
  chores, no "let me know if…".
- **Make it actionable and specific:** a yes/no on a proposed follow-up, a secret to add under
  Settings → Project settings → Secrets, a button to press in the GitHub UI, a device to test on, or
  the next request to type. Name the single thing that unblocks the work.
- **Several items:** list the blocking one and mark the rest optional in the same line; never make
  the owner read back through the reply to guess what matters.
- **Fill the three jobs separately:** `STATUS:` (§7) names the current step at the top,
  `Need from you:` names the next owner action at the bottom, and the `PLANS:` line reports plan state —
  never merge or duplicate them.
- **An open plan this chat still holds is the next request.** `nothing` answers "no decision
  needed", never "no next turn needed": while this chat's own claim has a row left open, the line
  names the request to type (`continue` starts that row) instead of `nothing`. Reserve `nothing` for
  a run that finished, released or deleted its plan.
- **Landing Authority — any agent may commit, push and merge to `main` itself.** The owner set this
  standing policy on 2026-12-01: no permission is needed to land, on any platform, whenever the agent
  judges it appropriate. The guardrails are what make that safe, and they apply every time: the gates
  pass first (`npm run verify`, plus `npm run build` and `npm run verify:chunks` when imports changed);
  a red tree is never pushed; state is synced by merging `origin/main` in, never by force-push, rebase
  or rewriting another chat's commits; rendered ledgers are regenerated rather than hand-resolved; a
  rejected push is merged and re-checked, not forced; and `release`, `deploy-pages.yml`, `release.yml`
  and the Pages source stay untouched (§11) — the authority covers `main` only. A handoff is finished
  only when its commits are on `main`: a local commit, an unpushed branch or a green local gate run is
  not a landing, so land it instead of asking. Never offer, claim or start another handoff while this
  run's work is unlanded.
- **Sync at each block boundary: start, then every top-level block.** Run `npm run handoff:sync`
  before a handoff's first step (`--strict` fails on unlanded commits) and after each top-level block
  (the numbered groupings in its `status:` list). It fails when `origin/main` moved past the branch:
  merge it in before writing the block, or the block re-solves work another chat already landed. Each
  block ends its own way — commit, gates, merge `origin/main`, land — since unlanded commits are
  invisible to other chats. Never carry more than one block unlanded; `plans:claim` refuses a claim
  from a stale tree; a block with red gates is fixed or reverted, never landed to be fixed later.
- **Check the landing instead of assuming it.** `git fetch origin main` and confirm the run's commit (or
  a merge containing it) is the tip or in `origin/main`'s history, then report that SHA in the closing
  line. A rejected push, a merge left uncommitted, or a "pushed" branch that main does not contain is
  unlanded: merge, re-check and land it, or report the blocker — never call it done.
- **Omit it only where the other status lines are omitted** (§7, §0).

---

## Full sweep

Trigger: full sweep

The portable, project-agnostic copy of this routine is mirrored in
`docs/FULL_SWEEP_SKILL.md`. Repo-specific refinements belong here; changes that apply to

every project belong in the mirror, and only reach the account-level skill when the owner
explicitly asks for it to be published.

Purpose: one request produces the most comprehensive report this environment can
generate about the repo, using three independent evidence sources — the repo's own
gates, the Git/repo environment, and the agent environment (browser, static analysis,
report artifact). Report only: never auto-fix, commit, push, upgrade dependencies, or
weaken a gate to make it pass. Run every step even when an earlier one fails, so one
run reports the whole picture.

### Phase 1 — The repo's own gates

Package manager: **npm** (`.npmrc` + `package.json`). `package-lock.json` is committed:
prefer `npm ci` for a deterministic tree, and fall back to `npm install` only when the
lockfile is stale or a dependency change is intentional.

| # | Step | Command |
| --- | --- | --- |
| 1 | Install | `npm ci` (falls back to `npm install` if the lock is stale); note blocked install scripts |
| 2 | Typecheck (app) | `npm run lint` (`tsc --noEmit`) |
| 3 | Typecheck (engine/features/utils) | `npm run verify:engine` |
| 4 | Invariant gates | every `verify:*` step in the `npm run verify` chain — `verify:sweep-parity` holds CI and this table to the same list, so run step 5 rather than a hand-picked subset |
| 5 | Aggregate shortcut | `npm run verify` — equals steps 2–4, with the full suite running once inside `verify:coverage`; use it **instead of** them, never in addition, and never run a bare `npm test` beside it |
| 6 | Preflight | `npm run preflight:lint`; `node prompts/preflight/uni/scripts/preflight-run-context.mjs --branch "$(git rev-parse --abbrev-ref HEAD)" --version "$(node -p "require('./package.json').version")" --dry-run` |
| 7 | Release metadata | `package.json` version = `public/version.json` `appVersion` = `CURRENT_APP_VERSION` in `src/domain/upgradeGate.ts` = `versionName` in `android-wrapper/app/build.gradle.kts` |
| 8 | Build (root) | `npm run build` |
| 8b | Chunk graph | `npm run verify:chunks` — must run after `npm run build`; fails on any new circular chunk import (ratchet in `scripts/chunk-cycle-allowlist.json`) |
| 8c | Hidden modules | `npm run verify:hidden-omission` — must run after `npm run build`; fails when `dist/hidden-omitted.json` disagrees with `MODULE_STATUS`, an omitted screen's module name survives in an emitted asset, or the service worker still precaches it |
| 9 | Pages subpath build | `npm run build -- --base="/<repo-name>/"` then assert `dist/robots.txt`, `dist/sitemap.xml`, manifest `start_url`/`scope`/`id` of `./`, subpath asset + manifest references in `index.html`; re-run the root build afterwards to leave `dist/` in root form |
| 9b | Site identity | `npm run verify:site-identity -- --base="/<repo-name>/"` — run on step 9's subpath build, before the root rebuild; fails when the canonical link, the `robots.txt` sitemap URL, the `sitemap.xml` `<loc>` or the `404.html` redirect (meta refresh, script redirect or fallback link) disagrees with `--base`. `deploy-pages.yml` runs the same gate under Bun: `bun scripts/verify-site-identity.ts --base="…"` |

Every Phase 1 row reports one status, even when its tool is absent from this environment:
`RAN <exit code>`, `FAILED <first failing line>`, or `BLOCKED <missing tool, permission or SDK> → <what unblocks it>`.
Never omit a row because a tool is missing, never report `RAN` without running the command,
and never report `BLOCKED` for a check whose tool is installed — verify the toolchain first,
then report all statuses together.

Guardrails to assert: `import/`, `export/`, `upload/`, `old/` exist with `.gitkeep`;
`prompts/master_system_prompt.md` exists; no `from 'import/` or `from 'old/` in `src/`
or `index.html`; `scripts/layer-allowlist.json` parses as a JSON array; no tracked
`.env*` (except `.env.example`), `.jks`, `.keystore`, `.pem`, `.p12`; `android-wrapper`
gradle files free of Firebase, Google Play Services, Capacitor, Crashlytics, Amplitude,
Mixpanel; every `.github/workflows/*.yml` declares `name`, `on`, `jobs` (CI uses PyYAML —
if `python3 -c 'import yaml'` is unavailable, say strict YAML validation could not run).

Do **not** run `gen-preflight.mjs` in a sweep: it rewrites tracked docs.

The APK itself cannot be compiled without JDK 17 plus the Android SDK (~3–4 GB). `verify:android`
is the static stand-in (wrapper completeness, version alignment, manifest flags, dependency policy);
when a `GH_TOKEN` with `actions:write` is present, `node scripts/android-build-remote.mjs --ref <branch>`
dispatches the real `.github/workflows/build-android-apk.yml` build and reports its conclusion.

### Phase 2 — Repo & Git environment

| Area | What to collect |
| --- | --- |
| Git state | `git status -sb`, unpushed commits, branch vs remote, recent commits, total commit count |
| Pending work | `docs/plans/handoff-*.yaml` and active plans (exclude `suggestions-backlog.md`) |
| CI parity | Compare `.github/workflows/ci.yml`, `guardrails.yml`, `preflight.yml`, `security-audit.yml`, `release.yml` steps against what the sweep actually ran; list any CI step with no local equivalent |
| Docs drift | `MODULES.md` vs `src/` (`verify:modules`), `EXTRACTION_INVENTORY.md` coverage, version files |
| Dependencies | `npm audit --audit-level=high` (advisory only, never `npm audit fix`), `npm outdated`, `npm ls --depth=0` |
| Code inventory | Source and test file counts, total lines, 8 largest files, test-to-source ratio |
| Hygiene | `TODO`/`FIXME`/`HACK` markers in `src/`, `as any` / `@ts-ignore` / `@ts-expect-error` occurrences (repo rule forbids type escapes) |
| Build output | `dist/` size, asset count, largest chunks, PWA precache entry count and size |

### Phase 3 — Agent environment

1. `npm run dev`, confirm the listener is on `0.0.0.0:3000`, probe `/` over HTTP (status,
   title, page size) and with the preview hostname header.
2. `cloud_show_dev_server` with that port, then `preview_open` in browser mode at the
   returned hostname, and check `preview_snapshot` / `preview_logs` for a real render:
   `#root` populated, visible text length, `<h1>` text, control count.
3. Accessibility baseline from the live DOM: images missing `alt`, buttons with no
   accessible name, unlabelled form controls, heading-level skips, `h1` count, `lang`.
4. Runtime depth: DOMContentLoaded/load timing, resource count and transfer size,
   service-worker state, console errors and failed requests.
5. No screenshots and no click-through unless the user asks for them.
6. Publish the result as a report artifact (Doc) titled `Full Sweep Report — <repo> (<date>)`,
   and keep the chat summary short with a link to it.

### Report contract

One entry per finding: what prompted it (which check), what that check actually does,
the wart concretely, and one plain sentence prefixed "Explain it like I'm 5:".
Then state plainly what could not run and why, and the environment state left behind
(servers, untracked files, `dist/`).

### Branch topology and hosting (read before touching deploy workflows)

The live product and the working copy are **not the same repository**, and the default
branch is **not** the deploy path:

| Location | Role |
| --- | --- |
| `AskKim/Pedigree` → `release` | **Live presentation**: `https://askkim.github.io/Pedigree/` (HTTP 200). Pages is served by branch, not by Actions. |
| `AskKim/Pedigree` → `main` | Original development trunk; AI Studio can only write here. |
| Temporary working copy → any branch | Staging area for overhaul work that is merged into `AskKim/Pedigree` before a release. A working copy may have no Pages site configured, so `deploy-pages.yml` can fail there: that is a hosting setting, not a code defect. |
| Personal/test branch (planned) | A second branch holding a copy for the owner's own setup and hands-on testing. |

Consequences for a sweep:

- Never infer deployment health from the branch you happen to be on. Resolve the live URL
  (`package.json` `homepage`, repo `homepage`, or the site probe) and check which
  repository **and branch** actually serve it.
- A repository with no Pages site, or one whose Pages source is a branch, cannot be deployed by
  `actions/configure-pages` + `deploy-pages`. That is a configuration mismatch, not a code
  bug: report which hosting source is in use and what would change it.
- Compare the live branch with the working branch before claiming a fix is live: `release`
  in `AskKim/Pedigree` was last updated 2026-11-24, so commits on `main` here are **not**
  published.
- A planned personal/test branch inherits the workflow triggers of the branch it is cut
  from; say which workflows it will actually run, and that `deploy-pages.yml` and
  `build-android-apk.yml` are the ones worth excluding for a personal copy.

### Live hosting is off-limits unless the request says otherwise (owner decision)

Some branches and workflows in this project serve **real people right now**, and the live copy may
not be the one you are working in. Treat every live surface as shared production, in any repo,
branch or dev copy you happen to be in:

- **Live branches stay as they are.** `release` — and any other branch that a Pages site, app-store
  build or installer actually serves — keeps serving exactly what it serves today. Do not push to
  it, rebase it, force-push it, port fixes into it, or delete it. Fixes made on a development branch
  are not to be transplanted there.
- **Hosting plumbing is live infrastructure.** `.github/workflows/deploy-pages.yml`, the deploy steps
  in `release.yml`, the Pages source setting, the custom domain, and the site-identity / `404.html`
  wiring are not dev scaffolding. Never delete, disable, rename, retarget, "tidy up" or edit them to
  make a local gate pass. A repo with no Pages site, or whose Pages source is a branch, simply cannot
  be deployed by `actions/configure-pages` + `deploy-pages`: report that setting instead of changing
  the workflow.
- **Pages publication runs on Bun and cannot be removed or damaged.** In the home repo this code is
  what serves the live site: the `deploy-pages.yml` workflow builds and publishes GitHub Pages from
  the `release` branch. Publishing is **manual only** — `workflow_dispatch` — because AI Studio can
  only code on `main`, so an automatic trigger could publish half-finished work, and `release` is
  deliberately kept a version and a half behind `main` while testing. Do not add an automatic push
  trigger (never `main`, not `release` either) without a request that says so. `deploy-pages.yml` is
  deliberately **Bun-only** — `oven-sh/setup-bun@v2`, `bun install`, `bun run test` / `verify:*` /
  `lint` / `build`, `bun scripts/verify-site-identity.ts` — because switching that path to npm/Node
  broke Pages builds before. Never remove, replace, downgrade or "modernise" Bun there, and never
  delete or retarget `configure-pages`, `upload-pages-artifact` or `deploy-pages`, even in a dev copy
  where the workflow's guard skips cleanly.
- **An explicit request is required.** Change any of the above only when the current request names it
  ("update release", "change the Pages source", "edit deploy-pages.yml"). Working in a dev copy is
  never permission to clean up the live path, and a failing live-side check is reported, not fixed
  by weakening or removing it.
- **Releases and tags are the owner's own procedures.** Never create a release tag (`git tag`), push
  one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow** yourself — not
  even when a plan row or handoff describes the tag as the next step. An agent's last step is the
  gate row on the landed tip plus the `Need from you:` line — its commits reach `main` under §8
  Landing Authority before that row runs. The tag and the release workflow are the owner's, run
  personally through procedures of their own.
- **Development branches are unrestricted.** Normal development continues here, the improvement
  registry included — no feature or refactor is off limits merely because a live copy predates it.
- **Nothing here is live.** A commit on this branch reaches users only when the owner republishes the
  live branch, so sweeps report it as **intentionally behind**, not as drift to repair, and no finding
  should propose syncing it.

When the owner says "update release", the usual route is `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`:
promote the development branch to `release`, then let the site republish.

When a check is blocked by something changeable, name the change instead of stopping at
"unavailable":

- **Private repository** — unauthenticated CI reads (run conclusions, check runs, hosting
  settings) return 404, so remote CI cannot be confirmed even though local gates ran. To
  complete those checks the repo must be made **public**, or a `GH_TOKEN` /
  `GITHUB_TOKEN` with `actions:read` (plus `repo` scope for a private repo) must be
  supplied, e.g. `GH_TOKEN=… node scripts/android-build-remote.mjs --ref main`.
- **Job logs** — `/actions/runs/{id}/logs` returns 403 even for public repos; logs always
  need a token, while job names, steps and conclusions do not.
- **Repository settings** — e.g. no Pages site (404) or a disabled workflow: no commit can
  fix it; name the setting and where to change it.
- **Missing SDK/toolchain or local dependency** — name it, its approximate size, and which
  CI job covers that check instead.

Format each as: check — blocker — exact change needed — what it unblocks.

Known blocked check: the Android APK build (needs Gradle + Android SDK; `verify:android` is
its static stand-in). Keep this list short and current — a check whose tool is installed here
is never blocked: coverage, for example, ships `@vitest/coverage-v8` and `verify:coverage`
inside `npm run verify`, so it reports a real exit code instead of a block.
