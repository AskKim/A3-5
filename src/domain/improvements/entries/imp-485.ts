/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tab ids, crash-log session ids and queued sync-operation ids no longer come
 * from a generator whose next value can be guessed from its last. They ask the device's secure
 * random source first, and only fall back to a clock-and-counter token where no such source exists.
 * PART 2 — FOR AI / DEVELOPERS: IMP-485, allocated from `claims/IMP-485.json` (claimToken below).
 *
 * Five open A3-5 code-scanning alerts were `js/insecure-randomness`: `generateGenericId`,
 * `generateTabId` and the crash logger's session id all used `Math.random()` in a *fallback* branch
 * while the crypto path sat above it. The values are identifiers, not keys, so this is not a
 * disclosure — but an outbox id decides which queued operation wins a replay, and two tabs sharing
 * an id is a merge defect, which is exactly the failure mode a predictable generator makes likelier.
 *
 * `@engine/primitives/randomToken` is now the only token generator below the domain layer:
 * `crypto.getRandomValues` when present, otherwise `<base36 clock><base36 sequence>` — no
 * `Math.random`, and the function is total because the crash logger calls it.
 */
import type { ImprovementEntry } from '../types';

export const IMP_485: ImprovementEntry = {
  id: 'IMP-485',
  claimToken: 'bffa19f1-8d83-4f4c-a992-ba4edc56eaeb',
  title: 'Tab, Session And Outbox Identifiers Come From The Platform CSPRNG',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/primitives/randomToken.ts',
    'src/engine/primitives/genericSync.ts',
    'src/engine/primitives/index.ts',
    'src/engine/storage/crossTabSync.ts',
    'src/storage/crashLogger.ts',
    'src/engine/__tests__/randomToken.test.ts',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/randomToken.ts',
      requiredSubstrings: ['randomHexToken', 'getRandomValues', 'fallbackSequence'],
      rationale:
        'The helper is the single place the fallback order is decided; a caller that re-implements it drifts back to `Math.random` and re-opens the alert.',
    },
    {
      filePath: 'src/engine/primitives/genericSync.ts',
      requiredSubstrings: ['randomHexToken(8)'],
      rationale:
        'The outbox op id is the value a replay compares, so its fallback must stay on the CSPRNG token and never return to a time-only id.',
    },
    {
      filePath: 'src/engine/storage/crossTabSync.ts',
      requiredSubstrings: ['randomHexToken(10)'],
      rationale:
        'The tab id is what keeps two open tabs from being deduplicated as one writer; it is only used when `crypto.randomUUID` is missing, which is why the fallback matters here.',
    },
    {
      filePath: 'src/storage/crashLogger.ts',
      requiredSubstrings: ['randomHexToken(4)'],
      rationale:
        'A session id appears in every diagnostic entry, so it must be unique per page load without the logger ever throwing — which is why the helper falls back instead of failing.',
    },
  ],
};
