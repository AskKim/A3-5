SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Remaining work — every open plan item, its next action and its acceptance

## PART 1 — FOR HUMANS

This page is the queue. `docs/plans/*.yaml` is the ledger — one file per plan, claimed by whichever
chat is working it — and until now no single page answered "what is actually left, who claims it, and
what does done mean". This is that page: every open plan item on `main`, grouped by claim state, each
with the work it names, why it is still open, the next concrete action, the files and commands it
touches, the acceptance criteria that make it done, and any blocker.

It is a standing index, not a plan: it is never claimed, it holds no `[TODO]` row of its own, and
the work it describes lives in the plan files. A plan is the unit of work; this page is the index of
units, so a reader can choose one without opening seven YAML files.

The counts and the table in §2 are generated from `docs/plans/*.yaml` and the claim files by
`npm run plans:index -- --write`; `npm run verify:remaining-work` fails when the page and the folder
disagree. Do not hand-edit the generated regions — change the plan file, then regenerate.

**How to take work.** Read the group you are allowed to take (a *claimed* plan belongs to the chat named
on it), open the plan file, claim it with the command in its `constraints:` block, then work one row
per landing. A finished plan is deleted in the run that finishes it, with its claim, and its line is
removed from this page in the same landing. If a row here disagrees with its plan file, the plan file
wins for the work and this page is the bug — fix the page.

**The three states** (they are the repo's own vocabulary, from [`PLAN_LIFECYCLE.md`](./PLAN_LIFECYCLE.md)):

- **claimed** — a claim file exists and its heartbeat is inside the 8-hour window. Another chat is on it;
  do not take it, do not edit its rows, do not "just fix" a stale number in it.
- **open** (free) — no claim, or a claim whose heartbeat has lapsed. `verify:plans` scores it free and
  `plans:claim -- claim` will adopt it; `WORKED-UNCLAIMED` means it was edited inside the window with
  no claim, so read that plan's recent commits before you re-solve its rows.
- **quiet** — a claim whose heartbeat is older than 8 hours. It appears on its own `QUIET` line, is
  scored free, and is adopted by the next `claim`.

**What only the owner can do** is not a plan item at all: it lives in
`src/domain/humanAttentionRegister.ts`, the single owner queue with an explicit `hard`/`soft` tier.
§5 is now a pointer to that file. Do not decide an owner row inside a coding run.

## PART 2 — FOR AI / DEVELOPERS

<!-- generated:remaining-work:counts:start -->

**Provenance.** This block and the table in §2 are generated from `docs/plans/*.yaml` and `docs/plans/claims/*.json` by `npm run plans:index -- --write`; `npm run verify:remaining-work` fails when the page and the folder disagree, so neither is hand-built. On this tip: **36 open plan files, 113 open rows (1 `[DONE]`, 3 `[OWNER]`), 1 claimed, 0 quiet** of 36 plan files in the folder, with an 8h claim window.

<!-- generated:remaining-work:counts:end -->

**Re-derive this page's own ledger** (one command each, all cheap):

```bash
npm run verify:plans                      # claimed/open/quiet counts, WORKED-UNCLAIMED, legacy labels
npm run plans:claim -- list               # per-plan state plus heartbeat age
npm run verify:plan-freshness -- --verbose # which open rows quote numbers the tree no longer has
```

**Reading a row.** Each item below is `plan → row`. The plan's `constraints:` block still binds: the
no-gate-weakening rules, the boot-lock files (`src/main.tsx`, `src/App.tsx`, `index.html` in
`src/domain/bootEntryLocks.ts`), and the live-hosting surfaces (`release`, `release.yml`,
`deploy-pages.yml`, the Pages source) are unchanged by anything here. Every landing row in every plan
runs `npm run plans:sync` at block boundaries, passes `npm run verify:gates`, `npm run verify:coverage`,
`npm run build`, `npm run verify:chunks`, and `npm run verify:hidden-omission`, and lands via
`npm run land` (GitHub App Merge Train `queue-* -> main`; direct pushes to `main` are blocked). Log a
`soft`/`rule`/`gated` row in `docs/decisions/decisions.json` (checked by `npm run verify:decisions`)
only when a landing settles a cross-cutting gate or rule — never for routine refactors or feature
slices; prompt text is hand-authored under `prompts/**`, and the launcher's step lists render from
`preflight.manifest.json` via `npm run preflight:gen`.

---

<!-- generated:remaining-work:queue:start -->

## 1. Holds

1 plan file is held by a live claim: `workorder-coverage-importer-and-tail-1` by `c38f980`. No claim is quiet, so every other open plan is free to claim.

## 2. Open plans

**36 plan files are open: 30 are run-sized `workorder-*` slices, the rest are `handoff-*` campaigns. 35 are free to claim and 1 holds a live claim.** Row-level detail lives in the plan file, never here: a plan file wins over a row on this page.

| Plan | Rows open | What it covers | State |
| --- | --- | --- | --- |
| `workorder-admin-breadcrumbs` | 2 | Make the Prompts Directory and Suggestion Backlog read Admin, not Development, in their breadcrumbs and back buttons, and return both to… | free |
| `workorder-admin-cluster-release-hiding` | 2 | Make the release-hiding cascade from `admin` to `hider-helper`, `workflows`, `prompts` and `suggestions` complete in the changelog gate,… | free |
| `workorder-backup-reminder-grace` | 1 | Stop the "New changes since your last backup" banner from appearing straight after a successful export, without hiding a real edit made… | free |
| `workorder-breeding-calendar` | 4 | Make the Breeding Calendar's Month Events count reconcile with its category pills including show entry deadlines, hide show events and… | free |
| `workorder-breeding-certificate-and-pdf` | 4 | Give the breeding certificate a correct Record ID, a real workspace name, single Reg/GC labels and a direct offline .PDF download, and make… | free |
| `workorder-breeding-desktop-columns` | 1 | Stop the Breeding screen from leaving the right half of a desktop window empty when the genetics module is off. | free |
| `workorder-breeding-logger-panel` | 4 | Fix the four logger-panel defects the breeding evaluation found — stale coat-colour subtitle copy, the "0 chores" line and clipped chore… | free |
| `workorder-breeding-parents-and-kindling` | 4 | Stop the breeding form from silently pairing the first alphabetical animals, default the actual kindling date to blank and fill it with… | free |
| `workorder-coverage-importer-and-tail-1` | 5 | Cut the remaining dark statements in the external-importer binding hook and the largest long-tail clusters the repo-wide sweep named as… | claimed by `c38f980` |
| `workorder-dev-robots-override` | 2 | Let a dev preview build emit `noindex, nofollow` and a disallowing robots.txt from an explicit build opt-in, while the production GitHub… | free |
| `workorder-growth-lab-axis-and-adg` | 2 | Make the Growth & Survival Lab open on growing animals and plot only the visible data, then stop a single-weigh row from showing a green em… | free |
| `workorder-growth-lab-table-width` | 3 | Make the Comparative ADG table in the Growth & Survival Lab fit its card, so no header is cut mid-word and no column hides off-screen. | free |
| `workorder-growth-prerender-route` | 3 | Make `/growth/` a prerendered, sitemap-listed, deep-linkable page with its own title, description, canonical and static copy, on the web,… | free |
| `workorder-growth-route-cold-load` | 3 | Make the address `/growth/` open the Growth & Survival Lab on a cold load and on a reload, instead of quietly landing on Breeding or Home. | free |
| `workorder-herd-bench-labels-and-journal-gate` | 5 | Four small defects on screens a breeder reads every day, each confirmed in the tree on 2026-12-11. | free |
| `workorder-herd-sample-intercept-a11y` | 2 | Make the "Sample rabbit data is still here" question on the Herd screen behave like every other dialog in the app. | free |
| `workorder-home-dashboard-copy` | 3 | Fix the copy a breeder reads first: the species hub's empty state and the Home species card. | free |
| `workorder-llms-alternate-link` | 1 | Add one BASE_URL-safe `<link rel="alternate" type="text/markdown" href="…llms.txt">` discovery tag to the built page head — and to every… | free |
| `workorder-nav-columns-and-active-parent` | 1 | Remove the empty right-side track in the mobile bottom nav by sizing it from the buttons that render, and show Breeding as the active… | free |
| `workorder-pedigree-pdf-parity` | 2 | Make the direct `.PDF` pedigree print what the `.HTM` preview prints for the same animal, and print each Grand Champion fact once. | free |
| `workorder-pedigree-picker-and-hint` | 2 | Group the pedigree subject picker into live and archived animals, start on a live animal when one exists, and show one zoom hint instead of… | free |
| `workorder-pedigree-preview-and-jsonld` | 2 | Give the print preview pane its height back on a small viewport without losing a control, and record what the shipped JSON-LD already says… | free |
| `workorder-phone-home-and-dashboard` | 4 | Make the phone view of Home and the species hub start with the workspace, and stop the pulse strip and sort hint from clipping. | free |
| `workorder-phone-import-export-labels` | 2 | Stop the Import / Export Hub from cutting its stat values and section subtitles mid-word on a phone. | free |
| `workorder-prerender-canonical-audit` | 1 | Prove from the files on disk that `/dashboard/`, `/herd/`, `/breeding/`, `/pedigree/` and `/growth/` each emit their own trailing-slash… | free |
| `workorder-route-head-sync-and-deploy-audit` | 2 | Make canonical and Open Graph/Twitter tags follow client navigation instead of keeping the last prerendered page, and prove that dev-only… | free |
| `workorder-route-name-unify` | 3 | Give two screens one name each. | free |
| `workorder-settings-install-ellipsis` | 1 | Make the Offline App Installation hint on /settings/ show a real vertical ellipsis instead of the visible text "&vellip;", and pin it with… | free |
| `workorder-shell-brand-and-nav` | 3 | Make the shell agree with the app it frames. | free |
| `workorder-tailwind-source-scope` | 2 | Stop Tailwind v4 auto-detection from scanning docs, plans, prompts and gate scripts, so bracketed tokens such as `min-w-[<n>px]`,… | free |
| `handoff-opfs-sahpool-hardening` | 6 | Land the incremental OPFS SQLite driver as a safe upgrade path — a writer lease instead of a second-tab failure, a whole-image snapshot… | free |
| `handoff-v4-barrel-and-import-cleanup` | 7 | Complete V4 M2 mechanical import, barrel, protocol-split, and build-path cleanup so `@engine/*`, `@features/*`, and `@utils/*` have zero… | free |
| `handoff-v4-boot-lock-shims-and-cutover` | 4 (2 `[OWNER]`) | Preserve all 5 boot-locked relative import targets in `src/main.tsx` and `src/App.tsx` via verified 1-line shims… | free, 2 `[OWNER]` row(s) |
| `handoff-v4-engine-extraction` | 7 (1 `[DONE]`) | V4 — Run pre-split prep sets 1–5, extract the content-agnostic framework into its own repo + starter template, and hand off post-extraction… | free |
| `handoff-v4-package-shell-and-gate-split` | 6 | Build the V4 framework package shell, exports map, standalone Vitest config, split architecture tests, recalibrated coverage floors, and… | free |
| `handoff-v4-post-extraction-launch-readiness` | 7 (1 `[OWNER]`) | Post-extraction public-launch readiness — prove zero domain leakage, an opt-in plugin surface, one documented Android bridge config, a… | free, 1 `[OWNER]` row(s) |

Two rules decide where a row belongs. Owner-only work is never a `[TODO]`: it is
`[OWNER] <file_path> | owner: <register-row-id> | <what only the owner can do>` in the plan, and the
work itself lives in `src/domain/humanAttentionRegister.ts` (`verify:plans` checks the id exists).
`docs/plans/*.md` files are outside that gate: `verify:plans` reads `handoff-*/plan-*.yaml` only, so
the five `v4-engine-prep-set-*-of-5-*.md` files and `ai-studio-secrets-setup-guide.md` are not
counted above and are not listed in the table.

## 3. Quiet claims

A quiet claim is a claim whose heartbeat is older than the 8-hour window, so `verify:plans` scores it free and `claim` will adopt it. No claim is quiet on this tip.

<!-- generated:remaining-work:queue:end -->

---

## 4. Ledger corrections and 2026-12-04 cleanup

1. **`handoff-coverage-close` and its `20b18cc` claim deleted (2026-12-04):** all four rows
   (`pwaUpdateFinalSeams.test.ts`, `pwaInstallDialog.render.test.tsx`, `COVERAGE_DARK_LINES.md`, and
   refreshed `vitest.config.ts` floors) had already landed in `IMP-573` (`pwaUpdateManager.ts` and
   `PWAInstallButton.tsx` both at 100% statements). Deleting both files cleared the stale quiet claim.
2. **`handoff-landing-ruleset-verify` deleted (2026-12-04):** all five rows were superseded by the
   live GitHub App Merge Train (`.github/workflows/land-queue.yml`, `scripts/merge-train.ts`, ruleset
   `28299945` with `askkim-merge-train[bot]` as bypass actor, and `npm run land`).
4. **`handoff-coverage-post-split` completed and deleted (2026-12-10):** all eight rows landed. C1
   repaired the two stale storage assertions, then seven framed children (components, store-hooks,
   storage, domain, app-shell, scripts, ratchet) each recorded before/after numbers and were deleted
   in the run that closed them. The final measurement is statements 89.62 / branches 78.18 /
   functions 85.15 / lines 91.53 over 508 files, up from 88.49 / 77.01 / 83.55 / 90.40, and the
   ratchet raised the domain, components, storage and hooks per-area floors plus the scripts shard
   floor. Every child's table lives in `docs/agent/COVERAGE_POST_SPLIT_BASELINE.md`, and each area's
   remaining targets moved to its successor child (`handoff-coverage-components-2` and the five
   others named in the baseline page). The plan file and the ratchet child were deleted, both claims
   released. Its first successor, `handoff-coverage-components-2`, was then framed, closed and
   deleted on 2026-12-10 (eight more rows; `src/components` 85.31/76.84/78.48 →
   86.05/77.58/80.05), and its own successor `workorder-coverage-components-3` closed eight more
   rows and was deleted on 2026-12-10 (`src/components` 86.77/78.04/80.70 → 88.35/79.50/82.43), so
   the four remaining area successors stay named but unwritten.
3. **`handoff-antigravity-structural-debt` completed and deleted (2026-12-05):** all 8 rows landed (`verify-zero-coverage.ts`, silent-catch burn-down from 280 to 3 in boot-locked `src/App.tsx`, `coverage:scripts` shard, widened `verify-a11y-targets.ts` + Android sweep row, TS-7-safe `oxlint` linter, TZ-free `modelsDateParsing.test.ts` + pool benchmark, re-profiled `chunk-budget.json`, and `geneticsEngine.ts`/`models.ts` splits + `count-long-functions.ts` + `pdfExporter.ts`/`universalPedigreeImporter.ts` helper extractions). Previously refreshed on 2026-12-04: dropped the four
   closed/dead rows (Node-26 `verify-sweep-hygiene`, `strictNullChecks` which already has 0 errors under
   TS 7.0.2 defaults, `[DONE] ShellModals.tsx`, and dead `regen:rationales` / `rationales.ts`), updated
   module/catch/budget counts, and replaced direct-landing wording with `npm run land`.
4. **`handoff-calendar-import`, `handoff-v4-engine-extraction`, `handoff-hosted-servers`, and
   `handoff-oauth` updated (2026-12-04):** replaced retired `IMP-*` / `improvementRegistry.ts` /
   `IMPROVEMENTS.md` references with `docs/decisions/decisions.json` (`verify:decisions`),
   `src/domain/bootEntryLocks.ts`, `npm run plans:claim`, `npm run plans:sync`, and `npm run land`;
   `handoff-v4-engine-extraction` M3 now includes `create` so `verify:plan-freshness` emits zero `ADVICE`.
5. **Earlier closed plans (`2026-12-03`):** `handoff-coverage-gaps-9` (`9dbb5a16`),
   `handoff-sweep-red-tip-and-rescan`, `handoff-coverage-gaps-10` (`4b7574df`),
   `handoff-component-decomposition` (`22d079d6`), and `handoff-antigravity-verify-coverage` (475 files,
   4,600 tests) are closed and deleted.
6. **`handoff-oauth` was retired into the owner register (2026-12-09):** its two real-account rows
   are now `account-oauth-two-device-proofs` (tier `hard`) in
   `src/domain/humanAttentionRegister.ts`, and the plan file is deleted because every row it carried
   was owner-only. `handoff-v4-engine-extraction` still waits on the alpha.3 release and a licence
   decision, which are register rows `decision-v4-start` and `decision-licence`.
7. **A merge can re-add a deleted plan file.** `4b7574df` was the second deletion of
   `handoff-coverage-gaps-10.yaml` after a sibling merge kept its older side; after a merge, check
   `git ls-files docs/plans` before reading the ledger.

`npm run verify:plan-freshness` checks open `[TODO]`/`[WIP]` rows against `scripts/chunk-budget.json`
and verifies named paths.

---

## 5. Owner-only decisions

There is no owner table here any more. Every human-only item — decisions, accounts, repository
settings, device proofs and the release press — lives in `src/domain/humanAttentionRegister.ts`, the
single owner queue, and each row states `tier: 'hard' | 'soft'`. Read the open rows with
`npm run owner:queue`, or open the Admin **Human attention** page.

---

## 6. Re-verify this page's own claims

```bash
npm run plans:index -- --check             # this page against docs/plans (also a gate: verify:remaining-work)
npm run verify:plans                       # claimed/open/quiet counts, WORKED-UNCLAIMED
npm run plans:claim -- list                # the claims and their ages
npm run verify:plan-freshness              # open rows quoting numbers the tree contradicts
test -e src/domain/models.ts && wc -l src/domain/models.ts src/domain/geneticsEngine.ts
find src -name '*.tsx' | xargs wc -l | awk '$1>2000 && $2!="total"'
```

A path this page names that does not resolve is a stale row here, not a missing feature, unless the row
says it is a creation target (`src/engine/storage/sqliteOpfsVfsAdapter.ts` is one).

## 7. Boundaries that still apply to every item above

- No gate, floor, include list, threshold or allowlist may move to make a row pass; a ratchet may only
  tighten. No `as any`, `@ts-ignore` or `@ts-expect-error`.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) change only with
  `BOOT_ENTRY_LOCK_CHECKSUMS` regenerated in the same commit via `npm run relock:boot -- --write` — and
  `App.tsx` only when the request or the row names it.
- `release`, `release.yml`, `deploy-pages.yml`, the Pages source and tags stay untouched.
- Never hand-edit a generated file: `npm run regen:agent-config`,
  `npx tsx scripts/list-modules.ts --write`, `npx tsx scripts/verify-inventory.ts --write`,
  `npm run knowledge:write`.
- Settle cross-cutting choices in `docs/decisions/decisions.json` (`npm run verify:decisions`), never
  routine refactors; prompt text is hand-authored under `prompts/**`.
- A finished plan is deleted with its claim in the run that finishes it, and its line here goes with
  it, landed via `npm run land`.
