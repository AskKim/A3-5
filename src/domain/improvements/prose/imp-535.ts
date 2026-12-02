/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-535.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_535: ImprovementProse = {
  summary:
    'The native bridge in `src/native/pedigreeBridge.ts` carries eight catch arms that decide what happens when the Android or iOS channel refuses a back-press handler, a binary export, a `navigator.share` hand-off, a vault snapshot or a print envelope. Coverage on the 3001-test suite showed every one of those arm bodies unexecuted: the failure behaviour existed, but nothing in the suite had ever produced the failure. Each arm now has a case that makes the channel throw, and each case asserts the value the caller receives (the error result, the web-download fallback, `false` from a snapshot or envelope send) together with the diagnostic code recorded for it — `BACK_HANDLER_ERROR`, `ANDROID_BINARY_EXPORT_FAILED`, `IOS_BINARY_EXPORT_FAILED`, `WEB_SHARE_FALLBACK`, `SYNC_SNAPSHOT_FAILED`, `IOS_SYNC_SNAPSHOT_FAILED`, `ANDROID_POST_MESSAGE_FAILED`, `IOS_POST_MESSAGE_FAILED`.',
  userIntent:
    'A native call that fails on the phone is the one place a user cannot open a console: if the arm silently returns, the export or the print looks like a no-op. The test is the only evidence that the arm reaches the diagnostic ring the support bundle reads.',
  restorePlaybook: [
    'Drive the channel with a throwing `postMessage` or a rejected `navigator.share`; never widen the production guard to reach the catch.',
    'Assert the recorded code as well as the returned value — the value alone passes even when the reporter call is deleted.',
    'The back-press case registers its throwing handler last, because the bridge runs handlers newest-first.',
  ],
};
