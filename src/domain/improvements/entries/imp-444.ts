/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The cloud sync had two whole halves with no test at all: the code that talks to
 * Google Drive and OneDrive, and the sign-in hand-off that lands back in the app. Both are now driven
 * against a stubbed `fetch`, so a wrong URL, a dropped field, a body that never gets its payload, a
 * quota error read as a permission error, or a sign-in that stores a token after a failed exchange
 * would fail the suite instead of a breeder's backup.
 * PART 2 — FOR AI / DEVELOPERS: IMP-444, allocated from `claims/IMP-444.json` (claimToken below).
 *
 * `src/storage/cloudAppFolderSync.ts` sat at 51.32/39.07/46.94/51.32 on the full run: the four existing
 * cases drove `runCloudAppFolderSync` through injected transports, so the real
 * `createGoogleDriveAppFolderTransport` / `createOneDriveAppRootTransport` factories, `fetchWithTimeout`,
 * `assertCloudResponseOk` and the whole PKCE pair (`startCloudOAuthPkceRedirect`,
 * `consumeCloudOAuthPkceCallback`) never executed. Eleven cases join the same suite for the transports and
 * nine for the redirect, reaching 92.06/73.95/93.88/93.15 on the file and moving the storage area from
 * 73.80/64.90/73.48/75.61 to 76.12/66.30/75.34/78.08 (2,484 -> 2,508 tests, 275 files), so the storage
 * floors rise to 75/65/74/77 — a whole point earned in every metric, measured with the suite taken out
 * of the same tree.
 *
 * What the cases pin, in the order a sync hits them:
 *
 * - No memory-only token means no request at all: both factories throw a `CloudSyncTransportError` with
 *   `kind: 'auth_expired_401'` and the provider's own sentence, and `fetch` is never called.
 * - Drive listing keeps only rows that have an id and a name, reads `size` as a number (`'42'` -> 42,
 *   `'not-a-number'` -> undefined) and carries `modifiedTime`; the media download URL-encodes the id;
 *   the multipart create sends the metadata block with `appDataFolder` and the JSON payload inside one
 *   boundary and falls back to the requested name when the reply omits it; the patch path uses
 *   `uploadType=media` and keeps the existing id; delete encodes the id.
 * - OneDrive does the same through `special/approot/children` and `special/approot:/<name>:/content`,
 *   dropping a non-numeric `size` and mapping `lastModifiedDateTime`.
 * - Failures are classified from the response: a 403 on a write trips the quota breaker, a 403 whose
 *   body says `insufficientPermissions` does not, a 503 is `network_or_server`, and a body that cannot be
 *   read still classifies (401 stays an expired token).
 * - `fetchWithTimeout` refuses a runtime with no `fetch` and aborts a request that never answers.
 * - PKCE refuses a blank client id, a browser with no WebCrypto, and blocked session storage; stores the
 *   verifier, state and redirect URI, then redirects to the provider's authorize endpoint with
 *   `code_challenge_method=S256`; consumes a foreign state as unhandled and a corrupted or mismatched
 *   pending row as a handled error; reports declined consent, a missing code, a non-2xx exchange, a
 *   reply with no `access_token` and a thrown exchange; and on success stores the token in memory only,
 *   enables the provider, and strips `code`/`state`/`scope` from the URL.
 *
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_444: ImprovementEntry = {
  id: 'IMP-444',
  claimToken: 'e5f76a9b-a27f-43bc-ac7f-425d99f2603b',
  title: 'The Drive and OneDrive Transports and the PKCE Hand-Off Are Checked',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/cloudAppFolderSync.test.ts',
    'src/storage/cloudAppFolderSync.ts',
    'vitest.config.ts',
    'src/domain/improvements/claims/IMP-444.json',
    'src/domain/improvements/entries/imp-444.ts',
    'src/domain/improvements/prose/imp-444.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/cloudAppFolderSync.test.ts',
      requiredSubstrings: [
        'createGoogleDriveAppFolderTransport',
        'createOneDriveAppRootTransport',
        'startCloudOAuthPkceRedirect',
        'consumeCloudOAuthPkceCallback',
        'uploadType=multipart',
      ],
      rationale:
        'The injected-transport cases pass while every real request line stays dark; these are the factories and the PKCE pair that a stubbed `fetch` has to reach for the suite to mean anything.',
    },
    {
      filePath: 'src/storage/cloudAppFolderSync.ts',
      requiredSubstrings: ['CloudSyncTransportError', 'code_challenge_method'],
      rationale:
        'A transport failure must stay a classified `CloudSyncTransportError` — the circuit breaker reads `classification`, so a plain `Error` would silently stop tripping it — and the PKCE challenge must stay S256.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/storage/**': { statements: 75", 'branches: 65', 'functions: 74'],
      rationale:
        'The newest entry pins the measured storage floor; older entries keep the shape token so the next ratchet edits one place. A floor is raised only in the commit that adds the tests earning it.',
    },
  ],
};
