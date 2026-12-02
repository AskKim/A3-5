/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Every modal now announces itself through one shell instead of eight hand-copied overlay elements.
 * PART 2 — FOR AI / DEVELOPERS: IMP-502, allocated from `claims/IMP-502.json` (claimToken below).
 *
 * `src/components/DialogShell.tsx` renders the single element that carries `role="dialog"` and
 * `aria-modal="true"`, keeps the call site's `className`, `aria-label` / `aria-labelledby`, the
 * focus ref from `useAccessibleDialog` and the backdrop-click dismissal, and leaves the panel as
 * `children`. Eight overlays were converted with their element tree unchanged: `WipedStorageRecoveryModal`,
 * `SpeciesMigrationModal`, `SpeciesEditorModal`, the show editor in `SpeciesDashboardScreen`,
 * `PrintPreviewModal`, the iOS guide in `PWAInstallButton`, the prompts modal in `SettingsAndSyncScreen`
 * (whose presentation parent owns the backdrop click, so no ref and `tabIndex={null}`) and the
 * mileage modal in `MileageTaxPanel`. Focus trapping, Escape handling and focus restore stay in
 * `useAccessibleDialog`; only the wrapper moved.
 */
import type { ImprovementEntry } from '../types';

export const IMP_502: ImprovementEntry = {
  id: 'IMP-502',
  claimToken: '9d5f7910-42f6-4114-932c-a67315c68879',
  title: 'Dialogs Share One Shell',
  category: 'workflow-polish',
  topic: 'app-shell-ux',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/DialogShell.tsx',
    'src/components/__tests__/DialogShell.test.tsx',
    'src/components/WipedStorageRecoveryModal.tsx',
    'src/components/SpeciesMigrationModal.tsx',
    'src/components/SpeciesEditorModal.tsx',
    'src/components/SpeciesDashboardScreen.tsx',
    'src/components/PrintPreviewModal.tsx',
    'src/components/PWAInstallButton.tsx',
    'src/components/SettingsAndSyncScreen.tsx',
    'src/components/MileageTaxPanel.tsx',
    'src/domain/improvements/entries/imp-502.ts',
    'src/domain/improvements/prose/imp-502.ts',
    'src/domain/improvements/claims/IMP-502.json',
  ],
  invariants: [
    {
      filePath: 'src/components/DialogShell.tsx',
      requiredSubstrings: [
        'export function DialogShell',
        'role="dialog"',
        "if (event.target === event.currentTarget) onBackdropDismiss();",
      ],
    },
  ],
};
