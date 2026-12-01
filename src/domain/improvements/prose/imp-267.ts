/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-267, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_267: ImprovementProse = {
  summary: 'Read every re-measured site (35 with the broader rule, the audit\'s 24 with its narrower one) and classified it in `docs/code-spaghetti-audit.md` §6.2: each has an explicit fallback, rebuild, or upward reject immediately below, so none hides a live failure and none needed a behaviour change. The ten comments that only named the next branch now state the swallowed failure and its safe continuation (archive BOM decode, WebRTC chunk reassembly, OPFS blob accessors ×2, both vault/archive index rebuilds, recovery dump, WebP→JPEG, FileReader→ArrayBuffer, clipboard→textarea). Ratchet R5: 24 unclassified → 0. Comment-only change: tsc, `npm run build` and `verify:chunks` stay at 107 chunks / 635 edges / 25 cycles / boot 31 chunks / 1,190 KiB.',
  userIntent: 'The audit counted 245 comment-only `catch` blocks in the persistence and diagnostics layer; the ones whose comment did not say why swallowing was safe were the short list nobody had read. Ten of them only named the next branch ("Fall through", "Rebuild below"), which is a switch leftover, not a reason.',
  restorePlaybook: [
    'A comment-only `catch` must name both halves: what was swallowed and where the safe continuation lives. "Fall through" is not a reason and hides which branch protects the data.',
    'Classification, not deletion: the audit §6.2 table is the record of why each site is safe. Re-read the code before changing a comment that claims a fallback exists.',
  ],
};
