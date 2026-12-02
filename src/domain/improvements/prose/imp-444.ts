/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-444, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one entry: `loadImprovementsProse()` dynamic-imports the generated
 * `./index.ts` beside this file, so the ledger renders exactly what this module holds without
 * these strings riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_444: ImprovementProse = {
  summary:
    'Twenty cases join `cloudAppFolderSync.test.ts` (four before, 24 now) against a stubbed `fetch`, so the real Google Drive and OneDrive transports and the OAuth PKCE hand-off run for the first time. The factories refuse to act without a memory-only token: both throw a `CloudSyncTransportError` carrying `kind: \'auth_expired_401\'` and their own sentence, and `fetch` is never called. Drive listing keeps only rows with an id and a name, reads `size` as a number and carries `modifiedTime`; the media download encodes the file id; the multipart create sends one boundary holding the `appDataFolder` metadata block and the JSON payload and falls back to the requested file name when the reply omits one; the patch path uses `uploadType=media` and keeps the existing id; delete encodes the id. OneDrive walks `special/approot/children` and `special/approot:/<name>:/content`, dropping a non-numeric `size` and mapping `lastModifiedDateTime`. Failures classify from the response body: a 403 on a write trips the quota breaker, a 403 whose body says `insufficientPermissions` does not, a 503 is `network_or_server`, and a body whose `text()` throws still classifies as an expired token. `fetchWithTimeout` refuses a runtime with no `fetch` and aborts a request that never answers at the 20-second mark. The PKCE pair refuses a blank client id, a browser without `crypto.subtle` and blocked session storage; a start stores the verifier, state and redirect URI in session storage and redirects to the provider authorize endpoint with `code_challenge_method=S256` (Google and Microsoft); a callback with no window, no pending row or a foreign state is unhandled and leaves the pending row alone, while corrupted JSON and a state mismatch are handled errors; declined consent, a missing code, a non-2xx exchange, a reply with no `access_token` and a thrown exchange all report without storing a token; and the success path stores the token in memory only, enables the provider, and strips `code`, `state` and `scope` from the URL before `history.replaceState`.',
  userIntent:
    'Cloud backup is the one feature where a silent bug costs the owner the herd, and the two halves that touch the network had no test: the four existing cases ran the orchestrator through injected transports, so a wrong Drive URL, a multipart body missing its payload, a quota 403 read as a permission error or a token written to localStorage would all have shipped green. The sign-in hand-off had the same shape of risk — it decides whether a token enters memory or a failed exchange is reported — and nothing exercised it.',
  restorePlaybook: [
    'Stub `fetch` with `vi.stubGlobal` returning real `Response` objects, and read the call back with `fetchMock.mock.calls[0]`; `fetchWithTimeout` spreads the init it receives, so the method, headers and body are all observable there.',
    'A 204 cannot carry a body: build delete stubs with `new Response(null, { status: 204 })` or the constructor throws `Invalid response status code 204` before the transport ever sees it.',
    'To drive the timeout branch, stub `fetch` as a promise that rejects when `init.signal` aborts, then `vi.useFakeTimers()` and `await vi.advanceTimersByTimeAsync(20_001)`; start the assertion as a promise first so the rejection is not unhandled.',
    'This suite runs in the node environment, so `window` must be stubbed whole for PKCE: `{ crypto: globalThis.crypto, location: { origin, pathname, href, assign }, history: { replaceState } }`. `getSafeSessionStorage` reads `globalThis.sessionStorage` first, which is why the blocked-storage case swaps that object for one whose `setItem` throws.',
    'A 403 is only a quota trip when the write flag is set or the body names quota; `insufficientPermissions` in the body is the path that returns `forbidden_403_other`, so a classification case needs both bodies.',
    'Assert the memory-only rule by reading `hasCloudSyncMemoryToken` and `getCloudSyncClientState().settings`, never the persisted JSON alone: the token is supposed to be absent from both storages, and only the settings are allowed to persist.',
  ],
};
