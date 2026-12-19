SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Help doc 1 state page fresh-eyes read — 2026-12-18

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

This is a read-only fresh-eyes check of
[`docs/agent/state/help-doc-1-active-archived-retired-2026-12-18.md`](../state/help-doc-1-active-archived-retired-2026-12-18.md)
on fresh `origin/main` `165096d1e` (`165096d1e103bfa24ef5be7cddfd2383356233c7`). All 52 lines
(3,618 bytes) were read. The read started on tip `f0fbf5801`; the target page, code, test and
component README row were unchanged between the two tips (the two docs READMEs gained rows only).
Every cited path, ruling sentence, commit, merge, test count and check claim was checked against the
tree and git history. The state page, code and old README rows were not edited; only this findings
page, one row in each README and one new `chats` wire entry are added.

**Result: 2 breaks.**

| # | Target line(s) | What the page says | What is true at the tip | Proof |
| ---: | --- | --- | --- | --- |
| 1 | 39–42 | "there is no doc list, category or door for it." | There is no doc list or category, but four doors into the modal exist in staying screens and are gated on the `documentation` module: the shortcuts dialog button, the About dialog button, the Settings quick launcher, and the desktop footer button `Docs & Species Guides`. All four stay hidden while `documentation` is `HIDDEN` and show when it is switched on. The page's own next sentence says to switch the module on "so the modal and its doors ship", which assumes the doors exist. | `src/components/ShortcutsHelpDialog.tsx:67,104-112`; `src/components/AboutModal.tsx:176-185`; `src/components/settings-sync/SettingsOverviewPanel.tsx:213-221`; `src/App.tsx:1507-1518`; `src/app/moduleHiderIds.ts:368-376` comment "the three doors that open it check the id"; tests `src/components/__tests__/shellModals.render.test.tsx:252-281` and `src/components/__tests__/aboutModal.render.test.tsx:63-91`. |
| 2 | 18 | "the modal shows only its one calm \"still being written\" notice" | The modal shows no guide content and never renders `KEEPER_HELP_DOCS`, but it shows more than the one notice: the header subtitle `In-app guides for everyday workflows and each species.`, the notice `The documentation and species guides are still being written, so this screen shows no guide content yet.`, a second body line `Nothing here is a care or breeding reference yet. Use your breed club or veterinarian material for those decisions.`, and the footer line `The species care notes and app guides will arrive in a later release.` | `src/components/HelpDocumentationModal.tsx:35,108-112,125-131,134-137`; the component never references `KEEPER_HELP_DOCS` (only lines 53-86 define it). |

### Fix status — 2026-12-19

Both breaks are fixed on the state page in `27c2b69fb` (break count stays 2).

- **Break 1:** the page now says there is no doc list or category, and names the four doors into the
  modal in staying screens (shortcuts dialog button, About dialog button, Settings quick launcher,
  desktop footer `Docs & Species Guides`). It says all four check the `documentation` module and are
  hidden while it is off.
- **Break 2:** the page now says the modal shows no guide content yet and lists the full copy: the
  header subtitle, the "still being written" notice, a caution line and a footer note. The "only
  its one calm notice" wording is gone.
- **State README rows:** neither repeated the wrong claims, so both were left unchanged. Code,
  workflows, plans and old wire entries were not edited.

### What matched

- **Ruling.** The doc body matches Kim's 2026-12-18 C1 ruling folded at
  `docs/agent/state/one-thing-two-names-2026-12-18.md:100`: Active and Archived are places, Retired
  and the cull types are flags, Archived never competes with Retired as a status; Active can hold a
  retired animal, a soft-cull animal and a not-yet-done hard/terminal cull; Archived is the storage
  box of notebooks after sale, soft cull, hard cull or otherwise done; Retired is a flag that keeps
  the animal active, keeps it out of the new-pair breeding dropdown and stays findable by filter;
  how Retired displays is not fully decided; the show-steer example matches word for word. No
  junior/kit wording or age cut-off appears in the doc.
- **Code.** `src/components/HelpDocumentationModal.tsx` exports `KeeperHelpDoc` and
  `KEEPER_HELP_DOCS`; the frozen array has one frozen entry, `id: 'active-archived-retired'`,
  `title: 'Active, Archived, and Retired'`, and a Markdown body starting `# Active, Archived, and
  Retired`. The modal JSX is unchanged.
- **Hidden state.** `documentation: HIDDEN` is at `src/app/moduleHiderIds.ts:170`;
  `MODULE_BUILD_STUBS.documentation` names `src/components/HelpDocumentationModal` /
  `HelpDocumentationModal` at `src/app/moduleHiderIds.ts:371-376`, and
  `src/app/__tests__/hiddenOmissionPlan.test.ts:198-201` lists that stub in the shipped build. The
  modal renders `DOCS_SECTION_NOTICE` and never renders `KEEPER_HELP_DOCS`; no doc list or category
  exists.
- **Commits and merges.** Code draft `4e548e47b` (parent `67761e6f6`) changed
  `KNOWLEDGE_BASE.md` as generated, `src/components/HelpDocumentationModal.tsx`,
  `src/components/README.md` and `src/components/__tests__/HelpDocumentationModal.test.tsx`; merge
  `8acf806f8` has `4e548e47b` as a parent. State page `8474206dd` (parent `8a644844e`), merge
  `6a6d146cb` and Merge Train merge `872e8bf2a` are all ancestors of `origin/main`. Only
  `8474206dd` touched the state page since it landed.
- **Tests.** `HelpDocumentationModal.test.tsx` has 4 tests; one finds the doc by id and pins the
  title, first heading line and key ruling sentences. Focused run on this tip:
  `npx vitest run src/components/__tests__/HelpDocumentationModal.test.tsx src/components/__tests__/shellModals.render.test.tsx src/app/__tests__/hiddenOmissionPlan.test.ts`
  passed 3 files / 49 tests (4 + 10 + 35).
- **Checks.** On this tip `npx tsc --noEmit` exits 0, `npm run verify:gates` PASS, and
  `npm run audit:docs -- --check` reports 0 findings in 4,928 files (the page records 4,926 from its
  landing run).
- **README rows and wire entry.** Both state rows exist (`docs/README.md:26`,
  `docs/agent/README.md:34`), links resolve, and their ruling, hidden-state, test and check claims
  match. Their "no doc list" wording is true; neither repeats the "no door" or "shows only its one
  notice" wording. The `chats` wire entry at `docs/agent/team/wire/chats.md:38-43` matches the code
  draft, test run and hidden state.

### Notes (not counted as breaks)

- **Box entry timestamps.** The Dev chat box entry of 2026-12-18 20:57 (and the 20:58 work order) is
  not stored in this repo; the folded ruling page records the ruling range as 2026-12-18 20:48 to
  21:34 Central, which contains 20:57. The exact box timestamps could not be checked locally.
- **State page landing not named.** The page and wire entry name the code draft `4e548e47b` and
  merge `8acf806f8`, not the state page's own landing `8474206dd` / `872e8bf2a`. This is an omission
  of a citation, not a wrong claim.
- **Junior/kits wording.** The page says junior/kits wording and any age cut-off are still open;
  that matches the work order, and C2 in the folded rulings keeps the kit/junior cut-off open.
- **"three doors" comment.** `src/app/moduleHiderIds.ts:369` says "the three doors"; the tree has
  four gated doors (the shortcuts dialog, About dialog, Settings quick launcher and the desktop
  footer). The comment is stale in code, not in the target page.
- **Audit file count.** The page's 4,926 files was the count at its landing run; the tip adds two
  docs files and audits 4,928 with 0 findings. The historical count was not replayed.

### What was not re-run

- The old-tree landing checks (the 4,926-file audit run, old `tsc`, old `verify:gates`) were not
  replayed; the same checks were run on this tip and pass.
- No browser walk of the modal was taken; its rendered copy was read from source and the 4 modal
  tests passed. The Dev chat box entry was not available in this repo.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** Fresh `origin/main` `165096d1e103bfa24ef5be7cddfd2383356233c7` (read started at
`f0fbf5801`; target page, modal code, test and `src/components/README.md` unchanged between the
tips). Target page is 52 lines, 3,618 bytes, blob at `8474206dd`, added in `8474206dd`
(2026-12-19T03:46:37Z, parent `8a644844e`), landed through `6a6d146cb` and `872e8bf2a`. Method:
`git show`, `git diff --stat`, `git merge-base --is-ancestor`, `git log`, grep with line numbers,
focused Vitest run, `npx tsc --noEmit`, `npm run verify:gates`, `npm run audit:docs -- --check`.
Read-only on the target page; docs only.

**Counts.** 2 breaks.

**Break 1 — "no door for it" is false and contradicts the next sentence (target line 39).**
`src/app/moduleHiderIds.ts:368-370` says "the three doors that open it check the id". The tree has
four gated doors into the modal:

- `src/components/ShortcutsHelpDialog.tsx:67` (`const docsEnabled = isRouteEnabled('documentation');`)
  and `:104-112` (`Open Full Documentation & Species Guides`).
- `src/components/AboutModal.tsx:176-185` (`Documentation & Guides` in Help, tools and backups).
- `src/components/settings-sync/SettingsOverviewPanel.tsx:213-221` (Help Guides quick launcher).
- `src/App.tsx:1507-1518` (desktop footer `Docs & Species Guides`).

While `documentation` is `HIDDEN` (`src/app/moduleHiderIds.ts:170`), all four are absent
(`shellModals.render.test.tsx:252-268`, `aboutModal.render.test.tsx:63-74`);
with the module switched on they render and open the modal
(`shellModals.render.test.tsx:271-281`, `aboutModal.render.test.tsx:77-91`,
`settingsAndSyncScreenFlows.render.test.tsx:517`). Line 39's "no doc list, category" part is true;
"or door for it" is not, and line 41's "so the modal and its doors ship" assumes the doors exist.

**Break 2 — the modal shows more than the one notice (target line 18).** The claim "the modal shows
only its one calm 'still being written' notice" understates the rendered copy in
`src/components/HelpDocumentationModal.tsx`:

- `:111` header subtitle `In-app guides for everyday workflows and each species.`
- `:35,126` `DOCS_SECTION_NOTICE` (the "still being written" sentence)
- `:128-129` `Nothing here is a care or breeding reference yet. Use your breed club or veterinarian material for those decisions.`
- `:136` `The species care notes and app guides will arrive in a later release.`

The substantive claims around it hold: no guide content is rendered and `KEEPER_HELP_DOCS` is
never referenced by the component.

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-19 | title, timestamp, ruling summary, where the doc lives, hidden summary | matches the folded C1 ruling and code, except break 2 at line 18; the "no doc list" part is true |
| 21-33 | work order, code description, doc contents | ruling, export names, frozen entry id/title, body coverage, show-steer sentence, open Retired display and no junior/kit wording or cut-off all match |
| 34-35 | code draft commit, merge, component README row | `4e548e47b` / `8acf806f8` and the README row in the same commit match; `KNOWLEDGE_BASE.md` was also regenerated in that commit |
| 36-42 | hidden state, line refs, how to show later | `moduleHiderIds.ts:170,371-376`, `DOCS_SECTION_NOTICE`, never rendering `KEEPER_HELP_DOCS`, stub in `hiddenOmissionPlan.test.ts:198-201` match; break 1 at line 39 |
| 43-52 | tests, checks, open items, not-changed list | 4-test file, 3 files / 49 tests re-run, tsc 0, gates PASS, audit 0 findings (4,928 files at tip), open items and unchanged app/modal/module/gate/budget/boot files match |

**Checks on this docs commit:** `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.

**Fix round (2026-12-19).** State page fix `27c2b69fb` on top of `origin/main` `771094726` fixes
breaks 1 and 2 as recorded in PART 1. The state README rows did not repeat the wrong claims. This
fix-status block, this note and one new `chats` wire entry are added in the follow-up docs commit.
Checks re-run on the fix tree: `npm run audit:docs -- --check`, `npm run verify:agent-doc-links`,
`npm run verify:gates`, `git diff --check`.
