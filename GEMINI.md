# Project & Handoff Rules

> Applies to **all** coding assistants, models, and platforms (Gemini, Claude, Codex, Copilot, Cursor, Windsurf, Cline, Roo, Aider, etc.) when working in this repository.

## Stack & Layer Boundaries
- The web app (`src/`, `index.html`, `vite.config.ts`, `package.json`) stays **React + Vite + TypeScript**; `android-wrapper/` is a thin Kotlin WebView shell, never a second implementation.
- **Three-Layer Boundaries:** `@engine/*` (`src/engine/` — zero livestock/pedigree terms, zero DOM outside `bridge/` & `storage/`), `@features/*` (`src/features/` — zero cross-feature sibling imports), `@domain/*` (`src/domain/` — pure TS, zero DOM), `@app/*` (`src/app/` — composition root). Never import from `/import/` or `/old/`.
- Never silence type errors with `as any`, `@ts-ignore` or `@ts-expect-error`; fix the root type. `BOOT_ENTRY_LOCK_CHECKSUMS` protects `src/main.tsx`, `src/App.tsx` and `index.html`.

## Token Discipline (Required)
Edit existing files with targeted diffs (`str_replace` / patch), never whole-file rewrites. Report `git diff`, not full file contents. Read only the line window you need, batch independent tool calls, keep scratch files in `/tmp`, and never re-save an account skill just to test read-back. Full rules: `AGENTS.md` §6.

## Canonical Repository Home
- `https://github.com/AskKim/Pedigree` is the permanent home of this codebase. A branch of it is the only expected variant; a copy running anywhere else (another repo, a fork, an AI Studio import, an agent sandbox) is a **development copy** — its branch, workflow failures and missing Pages site say nothing about the home repo.
- This weakens only in part once the shared framework (`@engine/*`, `@features/*`) is split into its own repository; this app's home stays `AskKim/Pedigree`.

## Live Hosting: Never Without A Request
- `release` — and any other branch a live Pages site, app-store build or installer actually serves — is live infrastructure in active use, possibly in a different repo or dev copy. Never push to it, rebase it, force-push it, port fixes into it, or delete it.
- The Pages/release deploy workflows (`deploy-pages.yml`, `release.yml`), the Pages source setting, the custom domain and the `404.html` / site-identity wiring are equally live: never delete, disable, rename, retarget or "tidy up" them to make a local check pass. Report a live-side problem instead of repairing it by editing the workflow.
- **Pages publication is production and runs on Bun.** In the home repo this code builds and publishes the live site from the `release` branch. Publishing is **manual only** (`workflow_dispatch`): AI Studio can only code on `main`, so an automatic trigger could publish half-finished work, and `release` is deliberately kept a version and a half behind while testing — never add a push trigger (not `main`, not `release`) without a request that names it. `deploy-pages.yml` is Bun-only on purpose (`oven-sh/setup-bun@v2`, `bun install`, `bun run …`, `bun scripts/verify-site-identity.ts`) because a switch to npm/Node broke Pages builds — never remove, replace, downgrade or "modernise" Bun in that path, and never delete or retarget its Pages actions. A dev copy whose guard skips the deploy is not evidence the workflow is unused.
- **Releases and tags are the owner's, never an agent's.** Do not create a release tag (`git tag`), push one (`git push --tags`), or press **Release PWA & Android Bundle → Run workflow**; the owner tags and releases through personal procedures of their own. An agent's last step is the gate row on the tip, then the handoff line.
- Change any of this only when the current request names it ("update release", "change the Pages source", "edit deploy-pages.yml"). Working in a dev copy is not permission to clean up the live path. Development branches stay unrestricted, and a commit there is not live until the owner republishes the live branch.

## Startup Check: Incomplete Plan / Work Notice
Whenever project rules (`GEMINI.md`, `AGENTS.md`, or `prompts/master_system_prompt.md`) are loaded for a coding task (omit on standalone make-handoff-only requests, read-only Q&A/inline completions, or import-only fast-boot checks) — emit this status **at most once per response** right after `ALIGNED` (never repeat it at the end):
- Check `docs/plans/` (excluding `suggestions-backlog.md`) for `handoff-*.yaml`, `plan-*.yaml`, `handoff.yaml`, or an active `*.md` plan with `[WIP]`/`[TODO]` or uncompleted steps.
- Emit **one** line right after `ALIGNED` (never at the end), copied from `npm run verify:plans -- --mine <label>`:
  `PLANS: mine=<topic|none> held=<n> open=<n>` — 45 characters or fewer, no paths, no extensions, no goal text.
- **Pass the hold label.** Run it with `--mine <label>` when this chat holds a plan (the same label its claim names), so `mine=` names the working plan; omit `--mine` when it holds nothing and `mine=none` is the honest answer. Strip the `[verify:plans] ` prefix when copying the line.
  It answers the owner's two questions at once: which handoff this chat is on (`mine`), and how many are claimed and current by other chats (`held`).
- **`quiet=<n>` is the third answer.** A hold whose claim heartbeat is older than 8 hours is reported on its own `QUIET …` line and counted out of `held=`, because a marker left behind by a chat that stopped answering must not hide a free plan. `held=` therefore means somebody is on it now; `open=` counts every plan with a step left, held or not.
- The `PLANS:` line replaces the old `PENDING:` / `HELD:` / `EXISTING INCOMPLETE:` name lists. Names are on demand only — `--verbose` prints them — because five filenames on every turn cost more tokens than they save.
- A file with no open steps is finished work sitting in the tree: delete it in the same run (report `Cleared: <file>`). `verify:plans` fails on it, so it cannot be forgotten silently.
- `mine` is a held file whose label matches this chat; with no hold it reads `none`, which is also the honest answer while only measuring.
- Only when `docs/plans/` holds no `handoff-*`/`plan-*` file at all, output ONE compact line right after `ALIGNED`:
  `NO PENDING WORK`
- Claiming rules: when you begin work in a plan another chat could pick up, claim it in one command — `npm run plans:claim -- claim --plan handoff-<topic> --mine <label>` writes `held_by: <label>` **and** `docs/plans/claims/handoff-<topic>.json`, checking the claim on `origin/main` first. Run `npm run plans:claim -- touch --plan handoff-<topic> --mine <label>` on later runs so the heartbeat stays inside the 8-hour window, and `release --mine <label>` in the run that finishes, abandons or hands off the plan. `touch` and `release` refuse another chat's hold unless `--force` says so out loud. One label per file; unrelated files may share one.
- **Quiet holds are adoptable, live ones are not.** A claim past the 8-hour window is scored free by the gate, so `claim` adopts it: it names the hold it replaced and starts a new `claimedAt`. A live hold is refused with the holder and its age. A live hold within two hours of going quiet is reported on an `EXPIRING …` line — touch it rather than lose it mid-run.
- **Landing comes before the next claim.** A run that changed the repo ends with its commits on `main`, and the closing `Need from you:` line names that landing step — push or merge, through whatever process this repo needs — rather than the next handoff. Before claiming or starting a new handoff, fetch `main` and confirm the previous run's work is in it (a merge commit counts). When it is not — a rejected push, an unpushed branch, a pending merge — no new plan is claimed until it is landed. Splitting into a secondary handoff does not change this: land the parent and the child, then release them.
- **A large project that splits out a secondary handoff keeps both claims.** Splitting is not handing the parent off: the chat is still doing that work, just in a second file. Claim the child with `--parent handoff-<parent>` (which claims or re-affirms the parent for the same label), `touch` the child on later runs — that refreshes the parent too — and `release` the parent only through `--with-children`, which releases the pair. `verify:plans` fails a child whose parent is unclaimed, held by another label, finished, quiet or in a parent cycle, so the parent cannot drop back to free while its child is open.
- Label convention: `c` plus the first six hex characters of the chat id (`c76027a`), so two chats are distinguishable without prose; a project-level holder may use a plain kebab slug (`platform-capabilities`). The label is 2–24 chars of `a-z`, `0-9`, `-`.
- `verify:plans` owns the pair: it fails on a malformed label, on a `held_by:` with no claim file, on a claim and marker naming different chats, on a claim whose plan is finished or gone, on a hold left on a file with no open steps, and on a secondary claim whose parent is not live under the same label. A claim is a heartbeat, not a transcript: it shows the hold is current, never what another chat is doing.
- Example: `ALIGNED` / `PLANS: mine=none held=0 open=0` / `STATUS: agent config gate green` / … / `Need from you: push 08b1fa2 to main`.

## Auto-Handoff for Complex Features & "Write and Build a Handoff"
Trigger when filesystem write tools are available and asked to build/change a non-trivial feature spanning `>= 3 files` or `>= 3 steps`, OR asked to "write and build a handoff to do X" / "create and build a handoff for X" (skip in read-only/ask/PR-review modes, and skip for trivial single-feature + unit-test pairs unless requested):
- Do NOT write a verbose prose plan, do NOT output the handoff YAML to screen, and do NOT stop after saving the handoff.
- Save/update `docs/plans/handoff-<topic>.yaml` (kebab-case topic slug) internally using the compact YAML schema below, then immediately begin implementing the requested feature.
- **Same-topic collision:** If `docs/plans/handoff-<topic>.yaml` already exists, merge and preserve `[DONE]` items if it shares the same goal; if the goal is distinct, save as `handoff-<topic>-2.yaml` (incrementing as needed).
- **Progress notes, not stops:** Update `docs/plans/handoff-<topic>.yaml` after each step finishes (`[WIP]` -> `[DONE]`, plus `next_action` and `verified`) so a token cut-off loses no progress. That is a note edit, never a checkpoint that pauses the run.
- **Execution policy:** a milestone is not a stopping point, and nothing between milestones halts the run. Do not halt to run the full `npm run verify`, log a registry entry, commit or push after each milestone — keep working, and batch the gates, the ledger entry and the commit once at the end of the run (sooner only when a later step genuinely depends on a gate passing). Do not ask whether to continue and do not hand back a summary between milestones. Only an empty remaining list or an exhausted budget ends the run, and a budget stop is reported as budget with what landed and what remains. A handoff may restate this in an `execution_policy:` block, but the rule lives here because the finished handoff is deleted.
- **Registry milestone:** Log the change as a registry entry (`IMP-XXX`) in `src/domain/improvements/registry-part-*.ts` with the ledger fields (`decidedOn`, and where they apply `status`/`rejected`/`supersededBy`/`commitSha`), then run `npm run regen:ledgers` to rewrite `IMPROVEMENTS.md` — never hand-edit its generated region — and `npm run verify:improvements` as the final `[TODO]` item on significant feature changes. A prompt revision goes in `src/domain/promptRegistry.ts` instead, opting in with `decidedOn` + `version` + `commitShaOrTag` (`supersedes` is optional; `supersededBy` is required when `status` is `superseded`), regenerated the same way and gated by `npm run verify:prompts` (both ledger gates run in CI), which rejects half-opted-in entries, a `superseded` entry with no `supersededBy`, and any new entry outside the pinned `LEGACY_*_ENTRY_IDS` lists that omits the ledger fields; they also reject a `decidedOn` that is not a real calendar date and a `supersededBy` that names no registry entry. Include a `constraints:` warning if a task touches boot-locked files (`src/App.tsx`, `src/main.tsx`, `index.html` in `BOOT_ENTRY_LOCK_CHECKSUMS`).
- Delete `docs/plans/handoff-<topic>.yaml` (or `plan-<topic>.yaml`) as soon as all tasks and verification checks pass: deletion is the default, the finished file is never left behind for a later report, and a finished file found at startup is deleted then. Keep one only when the owner explicitly says to.
- After building/responding, if any OTHER incomplete plan or handoff exists in `docs/plans/` (excluding `suggestions-backlog.md`), append one compact notice line per existing item:
  `EXISTING INCOMPLETE: handoff-<topic>, plan-<topic>` (names only, comma-separated)

## Internal-Only Handoff Protocol
When asked ONLY to "write a handoff" (or "handoff for X") with no build instruction:
- Save/update `docs/plans/handoff-<topic>.yaml` (kebab-case topic slug; apply the same-topic collision rule above) internally and NEVER print the YAML block to screen.
- Reply with `Saved: docs/plans/handoff-<topic>.yaml`, and if any OTHER incomplete plan or handoff exists in `docs/plans/` (excluding `suggestions-backlog.md`), append one compact notice line per existing item:
  `EXISTING INCOMPLETE: handoff-<topic>, plan-<topic>` (names only, comma-separated)
- Use this exact schema inside `docs/plans/handoff-<topic>.yaml` (keep `status` to `<= 8` concise milestones):
  goal: <1-line objective>
  status:
    - [DONE] <file_path> | <symbol/change>
    - [WIP]  <file_path> | <symbol/change>
    - [TODO] <file_path> | <symbol/change>
  constraints:
    - <critical rule or architectural constraint>
  decisions: <optional 1-line settled design choices; omit if none>
  verified: tsc=<pass|pending|fail> | test=<pass|pending|fail> | build=<pass|pending|fail>
  blocker: <optional 1-line failing error/test; omit if unblocked>
  next_action: <exact starting point to resume>

## Resume & Cleanup Protocols
- **Resume** ("resume handoff" or "resume <filename>"): Read the matching `docs/plans/handoff-*.yaml` (or the sole existing handoff if unspecified; if multiple exist and none is named, ask which topic to resume). Closing one handoff is not a wrap-up: re-scan `docs/plans/handoff-*.yaml` before claiming there is nothing pending, because another open file is still open work. To conserve tokens, read only the files named in `status:` / `next_action:` (skip `ARCHITECTURE.md`, `ROADMAP.md`, and `docs/archive/` unless needed). Run `git status -s` (when git is available) and inspect any `[WIP]` file to catch mid-file token cutoffs, then execute from the first `[WIP]` or `[TODO]` item, checkpoint `docs/plans/handoff-*.yaml` after each step, and delete it once all tasks and verification checks pass.
- **Drop / Clear** ("drop handoff <topic>" or "clear handoffs"): Delete the specified `docs/plans/handoff-<topic>.yaml` or `plan-<topic>.yaml` (or all `handoff-*`/`plan-*` files when clearing all), never deleting `docs/plans/suggestions-backlog.md`, and reply with `Cleared: <deleted files>`. The same single-file deletion happens automatically for any finished file found at startup.
