/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-260, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_260: ImprovementProse = {
  summary: 'Deletes the remaining compatibility readers: the two `LEGACY_BACKUP_SINK_*` fallbacks in `localSyncChannels` and the accepted pre-rename tag in `resilientStorageAdapter`, with the tests that pinned the old behaviour inverted to prove rejection. Removes the two committed export ZIPs under `export/` (7.3 MB of build artifacts). Moves the naming rule into `src/domain/namingPolicy.ts` so it is unit-tested, and the gate now allows only three exemptions: `docs/archive/`, a `forbiddenSubstrings` declaration inside the improvements registry, and an explicit `naming-gate: allow` marker — the Markdown-and-prose citation allowance is gone. The registry stops carrying either kind of copy: its old-brand history reads as what the names were rather than retyping them, and the per-entry guard lists keep only the LEGACY_* constants, since the tree-wide gate is the stronger guard. Adds `verify:naming` to the release and Android APK workflows, and records the no-installs premise as ADR 0003.',
  userIntent: 'The owner confirmed there is no pre-existing database, print or export anywhere, so nothing needs backward compatibility. That removed the last justification for the compatibility readers left in the tree and for the retired spelling still riding along in committed artifacts and in the shipped improvement registry.',
  restorePlaybook: [
    'Do not reintroduce a compatibility reader without a shipped release that actually wrote the old value; the premise is recorded in `docs/decisions/0003-retire-pre-rename-storage-names.md`.',
    'An exemption for a line of prose is the `naming-gate: allow` marker, never a new rule branch: the marker shows up in review and in `git grep`.',
  ],
};
