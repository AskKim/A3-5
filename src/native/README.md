# `src/native/` — Native Shell Bridge

The JavaScript side of the contract that the Android WebView shell, the Apple `WKWebView` shell and the
desktop wrappers call into. It translates a native message into an app action and back into a reply;
it owns no UI, no storage and no domain rules.

## Wiring

The bridge is wrapped by the app layer (`createPedigreeBridgeAdapter`) and published through
`PlatformBridgeContext`; no screen imports this folder. The seam, the wrapper contract pages and the
check that keeps the shells in step are § 3 of
[`docs/WIRING_GUIDE.md`](../../docs/WIRING_GUIDE.md).

## Catalog

| File | Owns |
| --- | --- |
| `pedigreeBridge.ts` | The bridge surface (`window.pedigreeNative` on Android, `window.webkit.messageHandlers.pedigreeNative` on iOS): request/reply envelopes, the back-navigation stack, native print hand-off, backup-vault delegation, file-import delivery and the OAuth redirect result (`OAUTH_RESULT`) from the Android and desktop wrappers, all dispatched into the app ports. |
| `pedigreeBridge/shared.ts` | Shared types, constants and helper functions for the bridge concerns. |
| `pedigreeBridge/bridge.ts` | The `PedigreeBridge` class: request/reply envelopes, the back-navigation stack, native print hand-off, backup-vault delegation, file-import delivery and the OAuth redirect result. |
| `pedigreeBridge/factory.ts` | Creates the shared bridge, exports the `pedigreeBridge` singleton and the `subscribeOAuthRedirect` listener for wrapper sign-in results. |

Four bridge test files live in `__tests__/`: `pedigreeBridge.test.ts`, `pedigreeBridgeDeadArms.test.ts`,
`pedigreeBridgeArms.test.ts` and `pedigreeBridgePlatformCalls.test.ts`. They are
tests, so the README gate does not require them to be listed as modules.

`releaseSweepFreshness.test.ts` covers the native app side of the preflight release sweep: the release
half that cuts the APK refuses to run on a stale sweep, so the test pins that bullet to the checker it
names and pins the wrapper version the check is run for. The sweep itself stays in the launcher.

## Contract

- **Correlated replies.** Every request carries an id and every reply answers that id; a late or
  unknown id is dropped rather than applied to the wrong request.
- **The app never assumes a shell exists.** Feature detection decides whether a bridge is present, and
  the browser fallback path stays complete when it is not.
- **Direction of imports.** This layer may import `@engine/*` and `src/utils`; it never imports
  `src/components`, `src/hooks` or `src/storage` directly — the app layer wires it to the store.

## Verification

```bash
npm test -- src/native             # the bridge contract cases
npm run verify:android             # the wrapper's side of the same contract, statically
npm run verify:layers              # import direction
npm run verify:readmes             # this README names every module in this folder
```
