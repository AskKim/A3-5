/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-203, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_203: ImprovementProse = {
  summary: 'Split the two hardware-gated leftovers out of `handoff-platform-capabilities` into `docs/plans/handoff-platform-device-verification.yaml` — the splash theme plus an explicit `enableOnBackInvokedCallback`, an `androidx.biometric` lock gate with a device-credential fallback and an off-by-default preference, the `USE_BIOMETRIC` widening of the literal permission allowlist in `scripts/verify-android.ts`, and the installed-app proof of `file_handlers` / `share_target` (three file types, inbox collection, no re-import on reload, offline reload, `SKIP_WAITING` update). The split file records the two facts that make the work startable without a local SDK: `build-android-apk.yml` compiles on GitHub runners via `scripts/android-build-remote.mjs`, and the dev server answers with a stand-in worker so only a built copy can prove the worker paths. With only `[DONE]` milestones left, the capabilities handoff was deleted, which unblocks `handoff-platform-depth` under its own build-order constraint.',
  userIntent: 'The platform-capabilities handoff finished with one milestone nobody in this environment could run — the native app lock — plus ingress code that had only been inspected inside a build, never exercised in an installed browser. Both sat behind a handoff file that could not be deleted while they stayed [TODO], which also held back the platform-depth handoff gated on that file.',
  restorePlaybook: [
    'Do not fold these back into a capabilities-style handoff: the gate is hardware, so the file has to stay open and deletable independently of the code milestones around it.',
    'Never land the lock without the fallback path — no enrolment, no available prompt and repeated cancellation all have to open the app, or the feature can lock a breeder out of their own herd.',
    'The ingress proof is only real on a built copy: the dev server serves a stand-in worker, so a passing click-through there proves nothing about `src/sw.ts`.',
  ],
};
