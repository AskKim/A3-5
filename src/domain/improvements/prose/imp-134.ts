/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-134, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_134: ImprovementProse = {
  summary: 'Adds 26 jsdom render tests in three files. `tierARecoveryAndEditor.render.test.tsx` covers `WipedStorageRecoveryModal` (hidden without a context, restore-with-count, restore failure surfaced as an alert, Start Fresh behind an explicit confirm, rolling-snapshot restore by key), `ArchivedHerdsModal` (closed render, OPFS-unsupported explanation with a disabled toggle, name/species filtering, delete behind a confirm, restore-to-active options), `UnifiedBackupVaultPanel` (empty state, manual save with note, failed save as an alert rather than a success claim, confirm-before-restore, confirm-before-delete for rolling snapshots) and `AnimalEditorModal` (edit-mode dialog naming the animal, save of the prefilled draft, cancel without saving). `backupExportSurfaces.render.test.tsx` renders `ImportExportHubScreen` inside the conflict/vault/sync-state slice providers, asserting the exporters workspace lists the built-in formats, the section tabs switch to system backup and imports, and the engine/species context renders; plus `DiagnosticsAndSupportPanel` health scan through the real `analyzeBarnDataHealth` and the absence of the auto-repair action on a healthy barn. `speciesSwitch.render.test.tsx` switches species through the real store hook and asserts the derived slice swaps, the selection clears, and records never leak across hubs.',
  userIntent: 'The suite had one render-level file against 53 components and 68k lines, so a selector, a dialog gate or a save-lock regression could reach the user with every gate green. The owner asked for the Tier A screens — the ones where a rendering bug looks like data loss — and then the backup/export surfaces to be tested the same way.',
  restorePlaybook: [
    'Render screens through their real slice providers and callbacks; do not mock the component under test.',
    'Assert user-visible text, roles and the callback contract, plus surfaced alerts — never whole-DOM snapshots.',
    'Tier A tests belong in jsdom files named `*.render.test.tsx`; keep pure units out of them so the slow tier stays small.',
  ],
};
