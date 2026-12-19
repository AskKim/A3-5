SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — help doc 1: Active, Archived, and Retired (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Kim's 2026-12-18 ruling on archived animals and flags is now the first help doc: **Active, Archived,
and Retired**. In plain keeper words: Active and Archived are places; Retired and the cull types are
flags; Archived never competes with Retired as a status. Archived is the storage box of notebooks for
records of animals we are no longer feeding or routinely editing, and their entries are kept. Retired
is a flag on an animal that is still fed and cared for, so it is still active.

The doc lives inside the help documentation module data (`KEEPER_HELP_DOCS` in
`src/components/HelpDocumentationModal.tsx`). It does not show yet: the documentation module ships
hidden, and there is no doc list to put it in. The modal shows no guide content yet: a header
subtitle, the calm "still being written" notice, a caution line that nothing there is a care or
breeding reference, and a footer note. The doc is stored ready to show when the guides are built.

## PART 2 — FOR AI / DEVELOPERS

- **Work order:** Kim via Bea, Dev chat box 2026-12-18 20:58 (help doc 1, archived animals and flags),
  C1 ruling from Bea's 20:57 box entry.
- **Code:** `src/components/HelpDocumentationModal.tsx` exports `KeeperHelpDoc` and
  `KEEPER_HELP_DOCS`, one frozen entry `id: 'active-archived-retired'`, `title: 'Active, Archived,
  and Retired'`, with a plain-language Markdown body. The body covers: places vs flags; Active
  including a retired animal, an animal going to a soft cull (usually for sale), and one going to a
  hard cull (terminal cull: butchered, put down or euthanized) not yet done; Archived as a storage
  box of notebooks for records after sale, soft cull, hard cull or otherwise done; Retired as a flag
  that keeps the animal active, hides it from the breeding dropdown for new breeding pairs, and stays
  findable with a filter; the show-steer example; and that how Retired displays is not fully decided
  yet. No junior/kit wording or age cut-off is used.
- **Where it landed:** code draft commit `4e548e47b` (merged `8acf806f8`); the
  `src/components/README.md` row was updated in the same commit.
- **Hidden, and how to show it later:** `documentation` is `HIDDEN` in
  `src/app/moduleHiderIds.ts:170`; `MODULE_BUILD_STUBS.documentation` stubs `HelpDocumentationModal`
  out of the keeper build (`moduleHiderIds.ts:371-376`); `HelpDocumentationModal` renders
  `DOCS_SECTION_NOTICE` and never renders `KEEPER_HELP_DOCS`; there is no doc list or category for
  it. Its screen shows the header subtitle, the notice, a caution line and a footer note
  (`HelpDocumentationModal.tsx:111,126,128-129,136`). Four doors into the modal exist in staying
  screens and each checks the `documentation` module, so all four are hidden while it is off: the
  shortcuts dialog button (`ShortcutsHelpDialog.tsx:104-112`), the About dialog button
  (`AboutModal.tsx:176-185`), the Settings quick launcher (`SettingsOverviewPanel.tsx:213-221`) and
  the desktop footer `Docs & Species Guides` button (`App.tsx:1507-1518`). To show the doc later:
  add a doc list in the modal that renders each `KEEPER_HELP_DOCS` entry, then decide whether to set
  `documentation` on in `moduleHiderIds.ts` so the modal and its doors ship. Nothing beyond this
  doc was invented.
- **Tests:** `src/components/__tests__/HelpDocumentationModal.test.tsx` (4 tests; one pins the doc's
  id, title, heading first line and key ruling sentences), plus
  `src/components/__tests__/shellModals.render.test.tsx` and
  `src/app/__tests__/hiddenOmissionPlan.test.ts`; focused run 3 files / 49 tests passed.
- **Checks:** `npx tsc --noEmit` exit 0; `npm run verify:gates` PASS; `npm run audit:docs -- --check`
  0 findings in 4,926 files.
- **Open:** how Retired displays in the app (not decided); junior/kits wording and any age cut-off
  (still open); the guides screen and a visible doc list are not built yet.
- **Not changed:** app screens, modal copy, module hider switches, gates, ceilings, budgets, live repo,
  boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`).
