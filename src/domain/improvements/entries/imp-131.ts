/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths.
 * PART 2 — FOR AI / DEVELOPERS: IMP-131, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-131.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_131: ImprovementEntry = {
  id: 'IMP-131',
  title: 'Documentation Pass: Layer READMEs, Gate Map and Corrected Doc Paths',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'README.md',
    'CONTRIBUTING.md',
    'CLAUDE.md',
    'ARCHITECTURE.md',
    'AGENTS.md',
    'EXTRACTION_INVENTORY.md',
    'docs/README.md',
    'docs/ARCHITECTURE_GUIDE.md',
    'scripts/README.md',
    'src/engine/README.md',
    'src/features/README.md',
    'src/storage/README.md',
    'src/hooks/workspaceStore/README.md',
    'src/domain/improvements/README.md',
    'src/domain/improvements/registry-part-01.ts',
    'src/domain/improvements/registry-part-02.ts',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/registry-part-04.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/hooks/workspaceStore/restoreOrchestrator.ts',
    'src/hooks/workspaceStore/speciesSelectors.ts',
    'src/hooks/workspaceStore/storePorts.ts',
    'src/domain/models.ts',
    'src/domain/inputSanitization.ts',
    'src/domain/syncAndExports.ts',
    'src/domain/syncOutbox.ts',
    'src/domain/pedigreeCalculator.ts',
    'src/domain/imageOptimizationSpec.ts',
    'src/domain/backupVault.ts',
    'src/domain/geneticsEngine.ts',
    'src/domain/carrierGenetics.ts',
    'src/domain/showResults.ts',
    'src/domain/alerts.ts',
    'src/domain/deviceCapability.ts',
    'src/domain/backupArchive.ts',
    'src/storage/storageProtection.ts',
    'src/storage/crashLogger.ts',
    'src/storage/storageProbes.ts',
    'src/storage/deviceCapabilityDetector.ts',
    'src/storage/webImageOptimizer.ts',
    'src/storage/offThreadWorkerClient.ts',
    'src/utils/webFileActions.ts',
    'src/utils/useAsyncSubmitLock.ts',
    'src/utils/useAccessibleDialog.ts',
    'ios-wrapper/README.md',
    '.github/WORKFLOWS_GUIDE.md',
  ],
  invariants: [
    {
      filePath: 'README.md',
      requiredSubstrings: ['npm run verify', 'docs/README.md', 'scripts/README.md'],
      rationale:
        'The front page is where a new contributor gets the command list; a stale list sends them to a subset of the gates.',
    },
    {
      filePath: 'docs/README.md',
      requiredSubstrings: ['store-contract.md', 'src/hooks/workspaceStore/README.md', 'regen:ledgers'],
      rationale:
        'The index is only useful if it reaches the contract, the module maps and the generated-file rule.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['verify:chunks', 'verify:site-identity', 'regen:ledgers'],
      rationale:
        'The build-dependent gates and the one writing command are exactly the ones people forget.',
    },
    {
      filePath: 'src/hooks/workspaceStore/README.md',
      requiredSubstrings: ['runDestructiveRestore', 'invalidateSpeciesSelectorCache', 'verify:contract'],
      rationale:
        'The two rules that cause data loss when forgotten, plus the gate that guards the key surface.',
    },
  ],
};
