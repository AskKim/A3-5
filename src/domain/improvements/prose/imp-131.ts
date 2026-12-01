/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-131, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_131: ImprovementProse = {
  summary: 'Adds `docs/README.md` (documentation index plus generated-file rules), `scripts/README.md` (every gate, allowlist, build dependency and failure meaning), and layer READMEs for `src/engine`, `src/features`, `src/storage`, `src/hooks/barnStore` and `src/domain/improvements`. Corrects the verification and registry paths in `README.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `docs/ARCHITECTURE_GUIDE.md` and `AGENTS.md`; points the CI description at the gates `ci.yml` actually runs; rewrites the contradictory iOS placeholder README to defer to the Apple contracts; appends a dated delta to `EXTRACTION_INVENTORY.md` instead of rewriting its audit; and fixes the five registry part-module headers plus the restore-orchestrator license header order (it sat below an import). Adds JSDoc to the rev-keyed species selectors, the React-free store ports and the restore payload/deps contracts. A second pass documents the highest-traffic modules by import count: `models.ts` (202 importers), `inputSanitization`, `syncAndExports`, `syncOutbox`, `pedigreeCalculator`, `imageOptimizationSpec`, `backupVault`, `geneticsEngine`, `carrierGenetics`, `showResults`, `alerts`, `deviceCapability` and `backupArchive` in the domain; `storageProtection`, `crashLogger`, `storageProbes`, `deviceCapabilityDetector`, `webImageOptimizer` and `offThreadWorkerClient` in storage; and `webFileActions`, `useAsyncSubmitLock` and `useAccessibleDialog` in utils.',
  userIntent: 'After the Alpha 3 slice work, the docs no longer described the tree: README/CONTRIBUTING/CLAUDE listed a six-gate verification suite that had grown to ten, ARCHITECTURE still pointed at the pre-split registry path, the module folders with the most new structure (engine, features, storage, barn-store slices, scripts, improvements) had no README, and the registry part headers claimed 85 entries when part 05 alone held 59.',
  restorePlaybook: [
    'When a gate or npm script changes, update `scripts/README.md` and the command blocks in README, CONTRIBUTING and CLAUDE in the same change.',
    'Keep generated files generated: edit the registry and run `npm run regen:ledgers`, never the ledger.',
    'If a folder gains a second concern or a new contract, add or update its README rather than growing the top-level one.',
  ],
};
