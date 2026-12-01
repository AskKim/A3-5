/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-393, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without these
 * strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_393: ImprovementProse = {
  summary:
    'Settings & Sync was the last screen still wired field by field inside the boot-locked `src/App.tsx`: 32 attributes covering storage and backup status, the species editor, the Google calendar launchers, the OPFS vault and rolling backups, the cloud-sync circuit, and five shell callbacks that belong to `App` rather than the store. `src/components/settingsScreenStoreProps.ts` is the fourth and final builder in `handoff-store-facade-adoption`: its input is a `Pick` intersection of the shell, species, calendar, backup, photo and sync facades plus the shell callbacks, and its output is `ComponentProps<typeof SettingsAndSyncScreen>`, so the screen\'s own prop type stays authoritative. The `ics-calendar` gate moves inside the builder with the launcher it guards, the `void` wrappers survive verbatim, and the App.tsx block became one spread (2,500 → 2,475 lines) with `BOOT_ENTRY_LOCK_CHECKSUMS` re-pinned in the same commit. `settingsScreenStoreProps.test.tsx` mounts the real store and pins the three things a typecheck cannot: the off-state of the calendar module, the fire-and-forget wrappers, and the settings patch forwarding its options untouched.',
  userIntent:
    'Every other screen had its props built by one named builder, so the shell no longer knew which store key fed which prop — Settings was the exception, and it was the largest hand-wired block left. Finishing it is what lets the route modules be extracted later without carrying 32 attributes of store knowledge into each one.',
  restorePlaybook: [
    'Keep the `ics-calendar` gate inside `buildSettingsScreenProps`; a caller that decides it re-introduces the shell knowledge the seam removes.',
    'Keep `src/App.tsx` down to one `{...buildSettingsScreenProps({...})}` spread for the settings route, and re-pin `BOOT_ENTRY_LOCK_CHECKSUMS` with `npm run relock:boot -- --write` in the same commit as any edit there.',
    'Run `npm run verify:facades` and `npm run verify:contract` after touching a builder: the first proves the screen still reaches the store through the facades, the second proves the 200-key store contract did not move.',
  ],
};
