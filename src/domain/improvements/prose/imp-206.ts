/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-206, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_206: ImprovementProse = {
  summary: 'Adds `src/engine/bridge/__tests__/bridgeConformance.test.ts` (13 cases) as the executable copy of that contract, running the content-agnostic `PlatformBridge` against a fake native host. Android: one `BEGIN_BINARY_TRANSFER` metadata frame followed by the exact byte view as a second ArrayBuffer frame under the same request id; a pre-116 WebView that throws on ArrayBuffer gets the inline `base64Data` fallback with the identical id instead of a second transfer; a host that refuses the metadata frame produces `ANDROID_EXPORT_FAILED` with nothing posted; `REQUEST_PRINT` (title flattened and capped) and `OPEN_EXTERNAL_URL` carry correlated ids; unsafe or malformed URLs never reach the host. iOS: two concurrent `NATIVE_STORAGE_OP` reads answered out of order settle each with its own payload, an unknown id is refused, a reply arriving after the timeout is dropped instead of settling twice, a `Uint8Array` write is serialized as base64 with `dataEncoding`, a reply nested under `payload` is accepted while `null`, unparseable JSON and an id-less object are refused, and `destroy()` rejects a pending round-trip and detaches the reply receiver. Back navigation: priority descending then most-recent-first, unregistering the winner restores the order, a throwing handler records `BACK_HANDLER_ERROR` and lets a lower priority handle the press, and a fully declining stack reports nothing handled. The origin half of the same contract belongs to the receiving side, so three cases were added to `src/native/pedigreeBridge.test.ts` instead (a foreign frame runs no handler, the asset and opaque `null` origins are accepted, and `getExpectedOrigin()` falls back to the asset origin) — the engine layer may not name a domain, and its own gate now proves that. `scripts/verify-android.ts` gained a static check that fails if the spec is deleted or stops asserting the frames or the origin guard, and both `apple-wrapper/BRIDGE_CONTRACT.md` and `ios-wrapper/BRIDGE_CONTRACT.md` now point at the spec. Measured over the bridge and shell suites, `platformBridge.ts` moved 58.23% → 69.81% statements, 53.62% → 66.53% branches, 90.24% → 95.12% functions and 58.02% → 69.75% lines.',
  userIntent: 'The phone and desktop bridge protocol was written down three times in prose — the Android wrapper README, the Apple bridge contract and the iOS storage contract — but nothing executed it, so a frame shape, a reply id or an origin rule could drift between the Kotlin/Swift hosts and the TypeScript side and only surface as a failed export or a hung backup on a real device. `@engine/bridge/platformBridge.ts` was the thinnest-tested platform module at 58% statements, with its entire Android export, print and external-URL path and the whole iOS correlated-reply path untested.',
  restorePlaybook: [
    'Fixtures stay neutral on purpose: `@engine` files may not contain a domain word even in a test, so a filename like `chart.pdf` is required — the layer gate fails on `pedigree`/`barn`/`herd` and friends.',
    'The spec and the shim suite move together: the engine spec covers the sending contract, the shim suite covers the origin guard, and `npm run verify:android` checks that both still assert their half.',
    'The iOS reply receiver is a global (`__platformBridgeStorageReceive`) installed lazily on the first `invokeStorageBridge` call; `destroy()` is what removes it, so a test that stubs `webkit` must destroy the bridge or the global leaks into the next case.',
    'The timeout case runs on fake timers with the timeout set to 50ms and advances past it; the reply path resolves synchronously, so there is no polling to add.',
  ],
};
