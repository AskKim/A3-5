# `src/components/herd/herdScreenView/` — Herd Screen View Parts

The view sections, filter bar and state hook of the herd screen, split out of `HerdScreenView.tsx`.
The screen keeps its props and export names; behaviour, wording, ids and test selectors stay the
same.

| File | Owns |
| --- | --- |
| `useHerdScreenView.ts` | The view state hook: composes the herd hooks and returns `HerdScreenViewState` for the sections. |
| `HerdFilterBar.tsx`, `HerdListHeader.tsx` | Search, filter tabs, saved views, breed/sex/age filters; the save-failure notice, hidden-from-active hint and carrier filter. |
| `HerdToolbarActions.tsx`, `HerdBulkActionBarSection.tsx` | Add animal, quick add, batch tools and QR scan entries; the bulk action bar shown while animals are ticked. |
| `HerdListCardSection.tsx`, `HerdProfilePanel.tsx` | The virtualised animal rows with photos, conflicts and tick boxes; the selected animal's profile panel. |
| `HerdOverlaysSection.tsx`, `HerdPendingDraftBanner.tsx`, `ResumePositionRibbon.tsx` | The editor, cold store, print preview, sale sheet, compare and QR overlays; the waiting-draft banner; the resume ribbon. |
| `shared.ts` | View types, shared classes and the lazily loaded dialogs and panel. |

## Data and module owner

No data is owned here and no file opens storage; the herd screen and its hooks own the data. The
`herd` module owns the screen's buttons and text. Gates inside the sections include `genetics`,
`e-legs`, `bench`, `qr-codes`, `cages`, `pedigree-cards`, `cage-cards` and `shows`.
