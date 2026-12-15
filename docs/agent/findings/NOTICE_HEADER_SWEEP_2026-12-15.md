SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Notices that could cover the header — sweep, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Author:** Casey
**Related state page:** [notice-header-2026-12-15.md](../state/notice-header-2026-12-15.md)

## PART 1 — FOR HUMANS

Kim found this on the borrowed **Cricket Icon 5** at 13:14–13:15 CST on 2026-12-15: tapping
`Install app` on Home made the install note sit over the header. The Settings control was behind the
note, so the way to Settings was blocked until the note was dismissed. Her words: "you can't get to
settings which means in a crash you have to clear that before you can get to settings".

The rule for this job is: **no notice the app shows on its own may cover the header, and the way to
Settings must stay reachable while any notice is up.**

### What the sweep found

I searched the components for `fixed` positioning, `z-[...]` values above the header's `z-30`,
`role="status"` and `role="alert"` overlays, `absolute` top/inset/z overlays, and sticky elements.
The complete list is in [PART 2](#part-2--for-ai--developers). In plain words:

- **Fixed in this job:** the install note (`InstallTapNotice.tsx`) and the storage warning
  (`StorageWarningBanner.tsx`). Both were fixed at `top-2` with `z-[60]` and covered the header.
  The install note now sits in the page flow under the header and takes the install bar's place,
  so there is one install panel at a time. The storage warning stays fixed but starts below the
  header, at `3.5rem` (the 56 px header) plus the top safe-area inset.
- **Left alone — bottom fixed notices and toasts:** `OfflineIndicator`,
  `shortcutToast`, `AsyncErrorToastHost` and `MobileBottomNav` are anchored to the bottom; none
  reaches the top of the screen at 390 px.
- **Left alone — admin/audit module badge inspector:** the pointer-following pill in
  `ModuleBadgeInspector.tsx` can sit over the header visually, but it is an opt-in admin/audit
  tool (off by default), `pointer-events-none` and `aria-hidden`, not a notice the app shows a
  keeper on its own. The screen and panel badges sit at the bottom or inside their panel. The
  inspector was not changed in this job because it is a debug overlay, not a self-shown notice,
  and it cannot block Settings.
- **Left alone — modals and lightboxes:** 42 files contain `fixed inset-0` dialogs or lightboxes,
  including the `z-[60]` certificate lightboxes and the `z-[70]` PDF print warning dialog. They
  cover the whole screen by design when a keeper opens them (or when a recovery/sync gate needs an
  answer), with a close/Escape/back path. They are not self-shown notices and changing modal
  layout is outside this job.
- **Left alone — in-flow notices, dropdowns and sticky bars:** the shell's error, offline, update,
  clock, compatibility, backup and status banners are in the page flow under the header (the
  clock banner was not touched). Field dropdowns are `absolute` inside their own fields; sticky
  bars either sit below the header or at the bottom; the Reports table header is `z-10`, under the
  app header's `z-30`.

No remaining fixed notice covers the header. The two remaining `z-[60]`/`z-[70]` fixed elements
above content are the storage warning (now below the header) and the user-opened dialogs listed
below.

## PART 2 — FOR AI / DEVELOPERS

### Commands used for the sweep

```bash
rg -n "\bfixed\b" src --glob '*.tsx' --glob '!**/__tests__/**'
rg -n "z-\[(4[0-9]|[5-9][0-9])\]" src --glob '*.tsx' --glob '!**/__tests__/**'
rg -n "role=\"(status|alert)\"" src --glob '*.tsx' --glob '!**/__tests__/**'
rg -n "absolute .*top-|absolute .*inset-|absolute .*z-" src --glob '*.tsx' --glob '!**/__tests__/**'
rg -n "sticky" src --glob '*.tsx' --glob '!**/__tests__/**'
```

The header in `src/App.tsx:750` is `sticky top-0 z-30 min-h-14 safe-area-top safe-area-header`.
The mobile bottom bar is `z-30`; fixed bottom notices/toasts are `z-40`; modal dialogs use
`z-50`; two lightboxes and the fixed storage warning use `z-[60]`; the PDF print warning dialog
uses `z-[70]`.

### Fixed in this job

| File | Before | Now | Why it is safe at 390 px |
| --- | --- | --- | --- |
| `src/components/InstallTapNotice.tsx` | `role="status"`, `fixed left-2 right-2 top-2 z-[60]`; covered the header and sat over the install bar. | `w-full mx-auto max-w-xl`, in normal flow. `PwaInstallBanner.tsx` returns the note instead of the bar while `tapLine` is set. | Rendered inside `<main>` after the header; header and Settings stay above it. Dismissing the note returns the bar; only one install panel shows. |
| `src/components/StorageWarningBanner.tsx` | `role="alert"`, `fixed inset-x-2 top-2 z-[60]`; covered the header. | `fixed inset-x-2 top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] z-[60]`; starts at the header's 56 px bottom (plus safe-area inset). | Covers no part of the header; the header's Settings control stays hit-testable. |

### Left in place — bottom-fixed notices, toasts and navigation

| File / element | Positioning | Why it was left |
| --- | --- | --- |
| `src/components/PWAInstallButton.tsx` `OfflineIndicator` | `role="status"`, `fixed bottom-16 md:bottom-4 left-4 z-40` | Anchored to the bottom; cannot cover the header at 390 px. |
| `src/App.tsx:1545` shortcut toast | `role="status"`, `fixed bottom-16 md:bottom-5 right-4 z-40 pointer-events-none` | Anchored to the bottom and pointer-events-none; not over the header. |
| `src/components/AsyncErrorToastHost.tsx` | `fixed bottom-20 md:bottom-5 right-3 left-3 sm:left-auto sm:w-[400px] z-40`; child roles `alert`/`status` | Toast host at the bottom; cannot cover the header. |
| `src/components/MobileBottomNav.tsx` | `fixed bottom-0 left-0 right-0 z-30` | Bottom navigation; not a notice and not at the header. |

### Left in place — admin/audit module badge inspector

| File / element | Positioning | Why it was left |
| --- | --- | --- |
| `src/components/ModuleBadgeInspector.tsx` `ModuleOwnershipPointerPill` | `pointer-events-none fixed z-50`, inline `left: x + 12px; top: y + 12px` | Can visually pass over the header while the pointer is there, but it is opt-in (localStorage key `pedigree.moduleBadges.v1`, off by default), `pointer-events-none`, `aria-hidden="true"` and not a self-shown keeper notice. It cannot intercept the Settings button. Changing its pointer-following geometry is out of scope for this job. |
| `src/components/ModuleBadgeInspector.tsx` `ModuleBadge` screen placement | `fixed left-2 bottom-24 z-40 sm:bottom-2` | Bottom-corner debug badge; never covers the header. |
| `src/components/ModuleBadgeInspector.tsx` `ModuleBadge` panel placement | `absolute right-1 top-1 z-10` inside its own relative container | Panel-local badge, not viewport-fixed. |

### Left in place — modal dialogs and lightboxes (`fixed inset-0`)

These cover the screen, including the header, by modal design when opened. They are not notices the
app shows on its own; each is a user-opened dialog/lightbox or a required recovery/sync gate, and
none is a top banner competing with the header. 42 files contain `fixed inset-0`; the `z-[70]`
and `z-[60]` ones are named first, then the `z-50` ones:

- `z-[70]`: `src/components/PdfPrintWarningDialog.tsx`
- `z-[60]`: `src/components/speciesDashboard/CertificateLightbox.tsx`,
  `src/components/herd/HerdLegLightbox.tsx`
- `z-50`:
  `AboutModal.tsx`, `AdminScreen.tsx`, `AdminWorkflowsScreen.tsx`, `AnimalEditorModal.tsx`,
  `AnimalPhotoGallery.tsx`, `CalendarImportModal.tsx`, `CalendarIntegrationModals.tsx`,
  `ColdStoreModal.tsx`, `FacilityPenBoard.tsx`, `HealthReferencePanel.tsx`,
  `HelpDocumentationModal.tsx`, `JournalScreen.tsx`, `MileageTaxPanel.tsx`,
  `PWAInstallButton.tsx` (iOS install guide), `PrintPreviewModal.tsx`, `ShellModals.tsx`,
  `ShortcutsHelpDialog.tsx`, `ShowsScreen.tsx`, `SpeciesEditorModal.tsx`,
  `SpeciesMigrationModal.tsx`, `WipedStorageRecoveryModal.tsx`,
  `animalEditor/EarNumberCollisionDialog.tsx`, `bench/BenchQuickAddModal.tsx`,
  `breeding/BreedingCalendarModal.tsx`, `breeding/LitterOutcomeModal.tsx`,
  `client-crm/ClientFormDialog.tsx`, `client-crm/CompleteSaleDialog.tsx`,
  `client-crm/PaymentDialog.tsx`, `client-crm/ReservationFormDialog.tsx`,
  `client-crm/WaitlistFormDialog.tsx`, `economics/EconomicsModals.tsx`,
  `feed-ledger/FeedLedgerBatchModal.tsx`, `feed-ledger/FeedLedgerTagPhotoLightbox.tsx`,
  `herd/HerdModalSuspenseBoundary.tsx`, `herd/HerdOverlays.tsx`,
  `judge/JudgeAssignmentModal.tsx`, `judge/JudgeClubModal.tsx`,
  `judge/JudgeExpenseModal.tsx`, `pedigree/PedigreeLinkParentDialog.tsx`.

### Left in place — in-flow notices, dropdowns, sticky bars

- **In-flow `role="status"` / `role="alert"` notices:** `src/App.tsx` has 13 matches (offline
  workspace bar, update gate, compatibility, status, save-failure, backup, clock, import-conflict
  banners, and the bottom shortcut toast listed above). `src/components/DevBuildBanner.tsx` is an
  in-flow `role="status"` strip above the header, dev-only and absent from a keeper build. The
  185 `role="status"`/`role="alert"` matches across `src/**/*.tsx` (including those 13) are local
  inline status/error lines or modal content. None is a fixed/absolute viewport-top overlay. The
  clock banner was not touched.
- **Absolute overlays:** `PlatformSpeciesSelector.tsx`, `AnimalEditorSpeciesFields.tsx`,
  `CarrierTraitCombobox.tsx`, `SearchableParentPicker.tsx` and `HerdScreen.tsx` have `absolute`
  dropdown menus anchored below their inputs (`z-30`); `AnimalPhotoGallery.tsx` has
  `absolute` controls inside its photo frame/lightbox; `DialogShell.tsx` edge fades are
  `absolute` inside the dialog; `SchedulerGantt.tsx` has `absolute` chart bars. None is a
  viewport-top notice or overlay.
- **Sticky elements:** `BenchScreen.tsx` has a `sticky` bar at
  `top-[calc(3.5rem_+_env(safe-area-inset-top,0px))] z-20` (deliberately below the header);
  `SettingsAndSyncScreen.tsx` has a `sticky bottom-4 z-20` summary bar; `SaveFailureNotice.tsx`
  sticks to the bottom of its own save area; `ReportsScreen.tsx` has a `sticky top-0 z-10`
  table header inside its table (below the `z-30` app header). None covers the header.

### Not changed in this job

The import preview, the device card (`DeviceCapabilityCard.tsx`) and the clock banner were not
touched. No budget or ceiling file changed.
