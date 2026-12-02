/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Settings Writes Leave the Store Function.
 * PART 2 — FOR AI / DEVELOPERS: IMP-272, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-272.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_272: ImprovementEntry = {
  id: 'IMP-272',
  title: 'Settings Writes Leave the Store Function',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/workspaceStore/useSettingsActions.ts',
    'src/hooks/useWorkspaceStore.ts',
    'src/hooks/__tests__/settingsActions.test.ts',
    'src/hooks/workspaceStore/README.md',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/useSettingsActions.ts',
      requiredSubstrings: [
        'export async function updateSettingsInternalAction',
        'togglePinSpeciesLandingAction',
        'setSnapshot((prev) => (prev ? { ...prev, settings: updated } : prev))',
      ],
      rationale:
        'The ref alone is not enough: settings must also reach the rendered tree, and the one line that does it is easy to lose in a rewrite.',
    },
    {
      filePath: 'src/hooks/useWorkspaceStore.ts',
      requiredSubstrings: ['useSettingsActions({'],
      forbiddenSubstrings: ['const updateSettingsInternal = useCallback('],
      rationale:
        'A second inline settings-writer would drift from the tested protocol (rev bump, outbox diff, both snapshot copies).',
    },
  ],
};
