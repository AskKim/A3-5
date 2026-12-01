/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-164, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_164: ImprovementProse = {
  summary: 'Adds `weatherForecast.test.ts` (cache round-trip and location mismatch, corrupt cache, freshness window, manual and device offline, geocoding normalisation with rounded coordinates and dropped rows, HTTP failure, timeout, live payload parsing with rounded codes and clamped precipitation, empty payload, and the stale-cache fallbacks) and extends `lanWebRtcTransport.test.ts` with a fake peer connection and data channel (offer/answer/answer-apply handshake, wrong signal types, missing WebRTC, empty SDP, ICE-gathering timeout, send-before-open, chunked sends, out-of-order chunk reassembly with duplicate frames, malformed and oversized frames, channel and connection failures, incoming channel acceptance). Weather coverage goes 6% → 96% and the transport 14% → 84%; totals rise to 63.12/52.95/49.18/64.66, so the global floors move to 62/51/48/63, storage to 55/43/49/57 and engine to 72/62/79/74.',
  userIntent: 'The opt-in weather client sat at 6% and the generic LAN WebRTC transport at 14%: both are the kind of code that only runs when a breeder is offline or pairing two devices on the same Wi-Fi, which is exactly when a silent regression is hardest to notice.',
  restorePlaybook: [
    'Stub `fetch` with a `{ ok, status, json }` object; do not use a real Response, because the client only reads those three members.',
    'The connectivity snapshot is module state: flip `navigator.onLine` for device-offline and `setManualOfflineMode` for the manual override, and reset both in `afterEach`.',
    'The WebRTC tests never open a socket: a fake peer connection whose `iceGatheringState` is `complete` resolves the gather wait immediately, and `iceGatherTimeoutMs: 5` exercises the timeout path.',
  ],
};
