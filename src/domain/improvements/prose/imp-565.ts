/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-565.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_565: ImprovementProse = {
  summary:
    'Two gates asserted less than their own headers claimed, and both were proved by construction. `verify-facades` matched only `from \'…hooks/useWorkspaceStore\'`, so a component whose whole store access was `export const load = () => import(\'@/hooks/useWorkspaceStore\')` passed with a green count of 129 files; the pattern now also matches dynamic `import(…)` and `require(…)` specifiers. `verify-contract-changelog` required "at least one changelog line, ever", so a snapshot edit plus the two declared lines (`- Keys:`, `- SHA-256:`) passed with no new reason, contradicting `docs/contracts/store-contract.md`, which promises a key change cannot land without a recorded reason; the gate now requires the live snapshot fingerprint to appear in a changelog line, and the doc records the format and the present fingerprint.',
  userIntent:
    'A gate that cannot fail is worse than no gate: it is the reason nobody looks. Both of these are the only enforcement of a rule stated in prose, so a silent PASS is exactly how the rule stops being true.',
  restorePlaybook: [
    'Prove each gate by construction, not by reading it: `src/domain/__tests__/gateScriptsFailClosed.test.ts` runs both scripts against scratch trees in the OS temp directory and asserts the failing exit code and message, so a future narrowing of either pattern fails the suite.',
    'The contract doc now carries the rule in prose as well, and the current fingerprint sits on the newest changelog line; a snapshot change must append a line ending with `sha256:<first 12 hex>`.',
    'Left alone deliberately, and recorded rather than half-fixed: `scripts/verify-dual-audience.ts:30-31,86` accepts a PART 1 body of a single word because it checks marker presence, not content. Tightening it needs a length or sentence rule agreed first, so it is a follow-up, not a silent edit.',
  ],
};
