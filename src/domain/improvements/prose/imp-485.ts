/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-485, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders the same words without them riding in the
 * data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_485: ImprovementProse = {
  summary:
    'Five open code-scanning alerts were `js/insecure-randomness` in the fallback arm of three id generators: the outbox operation id, the cross-tab id and the crash-logger session id. `@engine/primitives/randomToken` now owns that decision — `crypto.getRandomValues` first, a clock-and-sequence token when no CSPRNG exists, and never `Math.random`. The helper is total (it cannot throw), because the crash logger is one of its callers and the logger must not fail while reporting a failure.',
  userIntent:
    'Two tabs or two queued operations should never share an identifier, and an identifier should not be guessable from the one beside it — even on a stripped-down WebView without a crypto API.',
  restorePlaybook: [
    'The fallback token is `<base36 clock><base36 sequence>`. It is unique within one process, not across devices; every caller scopes its id by device or tab, so do not reuse it for a value that crosses devices without that scoping.',
    '`src/engine/__tests__/randomToken.test.ts` stubs `crypto` both ways. If a platform probe starts returning a partial `crypto` object, that test is the place to reproduce it.',
    'Never add `Math.random` back as a second fallback: the alert exists because a predictable generator sat under a security-shaped name.',
  ],
};
