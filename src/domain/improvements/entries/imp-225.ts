/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot.
 * PART 2 — FOR AI / DEVELOPERS: IMP-225, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-225.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_225: ImprovementEntry = {
  id: 'IMP-225',
  title: 'Retire the Remaining "Core" Layer Vocabulary Left Over From the Core Pedigree Pivot',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/engine/primitives/deviceCapabilityProfile.ts',
    'src/engine/primitives/index.ts',
    'src/domain/moduleCatalog.ts',
    'src/components/HelpDocumentationModal.tsx',
    'scripts/list-modules.ts',
    'vite.config.ts',
    'scripts/chunk-cycle-allowlist.json',
    'AGENTS.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/moduleCatalog.ts',
      requiredSubstrings: ["'engine-non-content'", "'engine-foundation'", 'verifyNoContentNamesInReusableModules'],
      forbiddenSubstrings: ["'core-non-content'", "'core-foundation'", 'verifyNoContentNamesInCoreModules'],
      rationale:
        'The catalog bucket names render into MODULES.md and gate the framework set; leaving core in the bucket ids would put the reserved word back in generated docs on the next regeneration.',
    },
    {
      filePath: 'src/engine/primitives/index.ts',
      requiredSubstrings: ["'./deviceCapabilityProfile'"],
      forbiddenSubstrings: ["'./deviceCapabilityCore'"],
      rationale:
        'The engine barrel is the import surface every layer uses; the module must stay on the engine vocabulary or the old name returns through the barrel.',
    },
    {
      filePath: 'src/engine/README.md',
      requiredSubstrings: ['Content-Agnostic Engine'],
      forbiddenSubstrings: ['Content-Agnostic Core'],
      rationale:
        'The engine README is what an extractor reads first; its title is the one line that must not reinstate the reserved word as the layer name.',
    },
    {
      filePath: 'src/components/HelpDocumentationModal.tsx',
      requiredSubstrings: ['App Features', "'app'"],
      forbiddenSubstrings: ['Core Features'],
      rationale:
        'The help tab is user-facing, so "Core Features" could read as a Core Pedigree surface; the filter id moved with the label so the two cannot drift apart.',
    },
    {
      filePath: 'src/engine/storage/resilientStorageAdapter.ts',
      requiredSubstrings: ['PORTABLE_STORAGE_BUNDLE_FORMAT', "'engine-storage-bundle'"],
      forbiddenSubstrings: ["format: 'core-storage-bundle'"],
      rationale:
        'One bundle tag, written and read: IMP-259 deleted the pre-rename reader once the owner confirmed no export exists to restore from.',
    },
    {
      filePath: 'src/engine/storage/lanWebRtcTransport.ts',
      requiredSubstrings: ['engine-lan-chunk-v1', 'engine-lan-sync'],
      forbiddenSubstrings: ['core-lan-chunk-v1', 'core-lan-sync'],
      rationale:
        'These are the engine defaults only; the production domain channel passes its own chunk kind, so this rename is invisible on the wire and must not silently come back.',
    },
  ],
};
