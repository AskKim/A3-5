/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-166, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_166: ImprovementProse = {
  summary: 'Adds one `describeWeatherRequestFailure` helper in `src/storage/weatherForecast.ts`: aborts keep their existing timeout copy, `TypeError` or a `Failed to fetch` / `NetworkError` / `Load failed` / `Network request failed` message becomes “Could not reach Open-Meteo — check your internet connection and try again.”, and anything else keeps its own message. Both the geocoding search and the forecast fetch route through it, and the forecast error branch still returns the cached bundle so the last 7-day strip stays on screen. The weather suite pins the new copy through a `CONNECTION_MESSAGE` constant, asserting a `TypeError` rejection yields that message for search, and for the forecast yields `source: \'error\'` with the cached bundle intact and the stale cache not overwritten.',
  userIntent: 'A browser-level network failure surfaced in the weather drawer as the raw `TypeError: Failed to fetch` for both Refresh and the city lookup, which reads like a bug in the app rather than a dropped connection.',
  restorePlaybook: [
    'Chrome rejects with `TypeError`, Firefox with `TypeError(\'NetworkError when attempting to fetch resource.\')`, Safari with `TypeError(\'Load failed\')` — the helper matches all three.',
    'Never let the connection message replace the timeout message: an `AbortError` means the request started, so the 6s timeout copy is the accurate one.',
    'Assert the cache timestamp is unchanged after a failed refresh; that is what keeps the offline strip truthful.',
  ],
};
