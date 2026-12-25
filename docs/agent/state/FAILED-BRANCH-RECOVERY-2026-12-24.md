SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Failed-branch recovery — 2026-12-24

**Last-Edited Timestamp:** 2026-12-24

## PART 1 — FOR HUMANS

Read-only check of the 142 `failed-*` branches that the 2026-12-24 branch triage classed as OPEN WORK. The work ran from a fresh clone of `AskKim/A3-5`, `origin/main` at `d784165dd` (2026-12-24), with `packages/engine` initialized. No branch, tag or ref was deleted. The other `failed-*` branches are already MERGED or LANDED-EQUIVALENT in the triage page.

| Group | Branches |
| --- | --- |
| DUPLICATE — main already has the change | 129 |
| WORTH-RETRY — still holds a fix main lacks | 11 |
| UNKNOWN — cannot tell without running it | 2 |
| **Total** | **142** |

The two UNKNOWN branches were deleted from the remote after the triage page was written; their tip objects are not in the fresh clone, so nothing can be judged: `failed-1798096687868-52be0ad` and `failed-1798095474001-5953a85`.

Most DUPLICATE branches landed under a main commit with the same subject (for example `failed-1798016608833-2703a91` → `8bd324ac4`, `failed-1798012659855-01956db` → `705b3d570`, `failed-1798036946367-a624231` → `985fadf0d`, `failed-1797785538359-b5b9118` → `8078c5876`, `failed-1797933827917-c1f4e97e0` → `e7ebf8ffb`, `failed-1797860097847-481a68b` → `d8c6ea3e0`, `failed-1797761946498-2f054209b` → `70c3d9d08`, `failed-1797759285854-0cf0cd34a` → `fb798995b`). Other duplicates were superseded on main by later work that covers the same fix, such as `failed-1797870018160-29fae7c` → `a5c8af415` (Evans XML entry behind its hidden module), `failed-1797823830381-a52fc177a` → `7887f7b9e` (schema registry on Developer screen), `failed-1797185550603-a19e47a` → `b0d9ea3dc` (first-animal card), `failed-1797156386586-9045ee1` → `6b7e779c5` (weigh-in refusal), `failed-1797102078-359e70c7` → `83b189cdc` and `1497be118` (storage error messages), `failed-1797117766000-a75228519` → `dfb143446` (shared due-date check), `failed-1797561356608-c6a3ec026` → `d0fbf73e0` (calm Home stack), `failed-1797560803614-ba0c63a63` → `5e1171613` (Admin Quick Add), `failed-1797523526671-3d4bbb035` → `6b1da6d12` (stale-shell recovery), `failed-1797615146642-e419995` → `2a9aa60dc` (keeper build budget), `failed-1797026520000-5918cfc3` → `e804c6ae8` (Admin/Developer reachable offline, which reversed keeping the dev console out of the precache), and the old `src/engine/*` and `src/features/*` refactors under `9a44bd190` (atomic `packages/engine` cutover).

### WORTH-RETRY — 11 branches

Best first, by how much each looks like a real user-facing fix. Every branch below was checked against the current `origin/main` tree.

| # | Branch | Tip date (UTC) | Files it touches | What its fix does |
| --- | --- | --- | --- | --- |
| 1 | `failed-1797954328522-4ee8a26` | 2026-12-22 | `src/domain/archiveInspector.ts`, `src/components/hub/HubImportsPanel.tsx`, `src/components/__tests__/importExportHubInspectionWords.render.test.tsx`, `KNOWLEDGE_BASE.md` | Names the health issues in the restore preview (for example "Parent sex mismatch(es) (Mochi)") instead of only showing a count; main still shows only `Health issues: N`. |
| 2 | `failed-1797954495682-8882250` | 2026-12-22 | same four files as `failed-1797954328522-4ee8a26` | Second attempt of the same HEALTH-ISSUE-NAMES-1 restore-preview fix. |
| 3 | `failed-1797823403922-84dc829` | 2026-12-21 | `src/domain/importers/pedigreeImportEngine.ts`, `src/components/__tests__/externalImporterPanel.render.test.tsx`, `KNOWLEDGE_BASE.md` | Names Word (`.doc`/`.docx`) files at the CSV reader with a plain warning; main already names PDF and Excel files but has no Word message. |
| 4 | `failed-1798088726155-e9781c89c` | 2026-12-24 | `src/components/DialogFooter.tsx` (new), 8 modal components under `src/components/client-crm/` and `src/components/judge/`, `MODULES.md`, `docs/agent/rules/AGENT_READING_MAP.md`, `KNOWLEDGE_BASE.md` | Refactor: extract one shared `DialogFooter` for eight modal footers. Not a user-facing fix. |
| 5 | `failed-1797733304232-41206474e` | 2026-12-20 | `scripts/lib/plans-root.ts`, `src/app/adminPlanRunSummary.ts`, `src/app/__tests__/adminPlanRunSummary.test.ts`, `src/domain/__tests__/emptyPlansRootGuard.test.ts`, `docs/agent/state/REMAINING_WORK.md`, wire files, `KNOWLEDGE_BASE.md` | Tooling fix: keep committed plan-queue renders when the plans root is empty. |
| 6 | `failed-1797218912096-ddaaf4d` | 2026-12-14 | `src/storage/__tests__/es2018AndPwaUpdate.test.ts`, `KNOWLEDGE_BASE.md` | Test fix: start the `controllerchange` test page as a page that booted under a service worker. |
| 7 | `failed-1797217669387-5ff6ad8` | 2026-12-14 | `src/components/__tests__/pedigreeScreenModes.render.test.tsx`, `src/components/__tests__/pedigreeScreenResiduals.render.test.tsx`, `src/storage/__tests__/passphraseAndClockSkew.test.ts`, `src/utils/__tests__/staleShell.test.ts`, `src/app/adminPlanRunSummary.ts`, `docs/agent/REMAINING_WORK.md`, `KNOWLEDGE_BASE.md` | Test fix: point the pedigree tests at the five-generation floor. |
| 8 | `failed-1797864252156-7e24bebae` | 2026-12-21 | `docs/agent/findings/HALF_WRITE_FRESH_EYES_2026-12-21.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt`, `src/domain/humanAttentionRegister.ts`, `KNOWLEDGE_BASE.md` | Docs/register only: tidy the owner queue and add the half-write fresh-eyes read. |
| 9 | `failed-1797863986919-6060d6fdb` | 2026-12-21 | `docs/agent/findings/HALF_WRITE_FRESH_EYES_2026-12-21.md`, `docs/README.md`, `docs/agent/README.md`, `docs/agent/LIVE_DOCS.txt` | Docs only: add the fresh-eyes read of the half-write tab-close walk. |
| 10 | `failed-1797863152668-45800ada8` | 2026-12-21 | same four docs files as `failed-1797863986919-6060d6fdb` | Docs only: duplicate attempt of the same half-write fresh-eyes page. |
| 11 | `failed-1797489154244-4eb3f8235` | 2026-12-17 | `docs/agent/findings/WIRE_HOWTO_FRESH_EYES_2026-12-16.md`, `docs/README.md`, `docs/agent/README.md` | Docs only: add a fresh-eyes read of WIRE_HOWTO. |

## PART 2 — FOR AI / DEVELOPERS

Method:

- Scope: the 142 `failed-*` names in the OPEN WORK table of `docs/agent/state/BRANCH-TRIAGE-2026-12-24.md`. Two of those names no longer resolve on a fresh `git fetch origin --prune` (`failed-1798096687868-52be0ad`, `failed-1798095474001-5953a85`), so they are UNKNOWN.
- For each branch: `git log --no-merges --format='%h %s' origin/main..origin/<branch>`, `git log --no-merges --name-only` for its own files, and `git diff origin/main origin/<branch> -- <own code paths>` to see which added lines are still absent from the current `origin/main` tree.
- A branch is DUPLICATE when its commits are carried by a main commit (same subject landed under a new hash, or a later main commit implements the same change), or when the path it edits no longer exists because main moved it (`src/engine/*` and `src/features/*` → `packages/engine`, main `9a44bd190`; `docs/plans/*` → main `df408ca8a`). The named main commit is the carrier or successor.
- A branch is WORTH-RETRY when its added code or doc lines are still absent from `origin/main` and the change is still meaningful. Two branches (`4ee8a26`, `9fae7c` etc. excluded) share one fix: `failed-1797954328522-4ee8a26` and `failed-1797954495682-8882250`.
- A branch is UNKNOWN when no judgment is possible from the clone: the two deleted tips above.

Key duplicate carriers checked by diff, not by subject alone: `failed-1798016608833-2703a91` → `8bd324ac4`; `failed-1798012659855-01956db` → `705b3d570`; `failed-1798036946367-a624231` and `failed-1798036819003-9aeef45` → `985fadf0d`; `failed-1798040189965-9584a7e` → `26b01a37b`; `failed-1798072630076-c7afb462b` → `aca7105cd`; `failed-1798094313504-ecf18df` → `2070ca3f7` + `b09710236` + `91373fe5b`; `failed-1797933827917-c1f4e97e0` and `failed-1797933145539-e7eca1b5d` → `e7ebf8ffb`; `failed-1797823830381-a52fc177a` and `failed-1797822982702-653ae1203` → `7887f7b9e`; `failed-1797785538359-b5b9118`, `failed-1797749863135-5a330f759` and `failed-1797739849375-0fb26a67d` → `8078c5876`; `failed-1797785144264-f22ca9b` and `failed-1797784464948-4a181fe` → `697ca0bba`; `failed-1797156386586-9045ee1` and its three siblings → `6b7e779c5`; `failed-1797954328522-4ee8a26` is the only one of its pair still carrying the change.

For the WORTH-RETRY branches, the diff against main is small and self-contained. `failed-1797954328522-4ee8a26` adds `healthIssueLines` to `ArchiveInspection` and renders the first two lines plus "and N more" in `HubImportsPanel.tsx`; main has only `healthIssueCount`. `failed-1797823403922-84dc829` adds a `.docx`/`.doc` branch to the binary-file warnings in `pedigreeImportEngine.ts`; main handles `.xpedx`, `.sqlite`, `.pdf` and `.xlsx` but falls through to the generic unsupported-file warning for Word. The remaining WORTH-RETRY branches are a UI refactor, one tooling fix, two test-only fixes and four docs-only pages.
