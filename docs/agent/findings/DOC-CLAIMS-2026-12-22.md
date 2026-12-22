SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Doc claims on `origin/main` — 2026-12-22

**Last-Edited Timestamp:** 2026-12-22

## PART 1 — FOR HUMANS

**Job:** make `npm run check:doc-claims` pass on fresh `origin/main` `8aa1dc4281f11a6eb1ce21eaf3c56679217dccff`.
**Result:** the check now passes with 0 findings. The first run reported 13 path claims while the `packages/engine` submodule was still on an old checkout. Syncing the submodule to the pinned `3f6290a` cleared 11 of them. Two real findings remained: one false alarm from the absence rule, and one stale path sentence in the V4 engine-shape survey. Both are fixed.

## PART 2 — FOR AI / DEVELOPERS

**Initial run before submodule sync:** 13 claims in 1135 sources, exit 1.

| Finding | Claim | Checker found | Decision and fix |
| --- | --- | --- | --- |
| `EXTRACTION_INVENTORY.md:780` | `src/features/featurePluginHost.ts` | no file named `src/features/featurePluginHost.ts` is in the tree | File exists at `packages/engine/src/features/featurePluginHost.ts` after `git submodule update` to pinned `3f6290a`; no doc change. |
| `EXTRACTION_INVENTORY.md:803` | `src/features/qr-scanner/qrScanner.interface.ts` | no file named `src/features/qr-scanner/qrScanner.interface.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScanner.interface.ts` after submodule sync; no doc change. |
| `EXTRACTION_INVENTORY.md:804` | `src/features/qr-scanner/qrScanner.ts` | no file named `src/features/qr-scanner/qrScanner.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScanner.ts` after submodule sync; no doc change. |
| `EXTRACTION_INVENTORY.md:805` | `src/features/qr-scanner/qrScannerBrowser.ts` | no file named `src/features/qr-scanner/qrScannerBrowser.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScannerBrowser.ts` after submodule sync; no doc change. |
| `MODULES.md:71` | `src/engine/primitives/qrDecoder.ts` | no file named `src/engine/primitives/qrDecoder.ts` is in the tree | File exists at `packages/engine/src/engine/primitives/qrDecoder.ts` after submodule sync; no doc change. |
| `MODULES.md:72` | `src/engine/primitives/qrPayloadBudget.ts` | no file named `src/engine/primitives/qrPayloadBudget.ts` is in the tree | File exists at `packages/engine/src/engine/primitives/qrPayloadBudget.ts` after submodule sync; no doc change. |
| `MODULES.md:99` | `src/engine/sync/cloudSyncProvider.interface.ts` | no file named `src/engine/sync/cloudSyncProvider.interface.ts` is in the tree | File exists at `packages/engine/src/engine/sync/cloudSyncProvider.interface.ts` after submodule sync; no doc change. |
| `MODULES.md:119` | `src/features/featurePluginHost.ts` | no file named `src/features/featurePluginHost.ts` is in the tree | File exists at `packages/engine/src/features/featurePluginHost.ts` after submodule sync; no doc change. |
| `MODULES.md:129` | `src/features/qr-scanner/qrScanner.interface.ts` | no file named `src/features/qr-scanner/qrScanner.interface.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScanner.interface.ts` after submodule sync; no doc change. |
| `MODULES.md:130` | `src/features/qr-scanner/qrScanner.ts` | no file named `src/features/qr-scanner/qrScanner.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScanner.ts` after submodule sync; no doc change. |
| `MODULES.md:131` | `src/features/qr-scanner/qrScannerBrowser.ts` | no file named `src/features/qr-scanner/qrScannerBrowser.ts` is in the tree | File exists at `packages/engine/src/features/qr-scanner/qrScannerBrowser.ts` after submodule sync; no doc change. |
| `docs/agent/state/TWO-RED-TESTS-FIXED-2026-12-21.md:17` | `src/domain/openTaskRule.ts` | no file named `src/domain/openTaskRule.ts` is in the tree | **Checker rule was wrong.** The sentence is an absence correction: "there is no `src/domain/openTaskRule.ts` file." The absence rule did not recognise "there is no". Added that cue to `scripts/lib/doc-claims.ts` and a `docClaims.test.ts` case; left the sentence unchanged. |
| `docs/app/admin/V4_ENGINE_SHAPE_SURVEY.md:85` | `src/utils/googleCalendarClient.ts` | no file named `src/utils/googleCalendarClient.ts` is in the tree | **Claim was stale.** V4 B6 moved the transport to `packages/engine/src/features/google-calendar/googleCalendarTransport.ts` and added the app binding `src/app/pedigreeCalendarClient.ts`. Rewrote §2.4 as a dated measurement and named the real current places, including `src/hooks/useSpeciesReset.ts`; kept the other historical claims unchanged. |

**After submodule sync:** 2 claims remained (`TWO-RED-TESTS-FIXED-2026-12-21.md:17` and `V4_ENGINE_SHAPE_SURVEY.md:85`).
**After fixes:** `npm run check:doc-claims` — exit 0, PASS, 1137 source(s) read after merging fresh main `2efaedfef`.
**Not testable by the checker:** the survey's measured counts and the 2026-12-12 snapshot are historical facts; the checker cannot test them, so they were left as dated claims.
**Also fixed for `npm test`:** fresh main commit `e630c9750` added the `@features/featurePluginHost` and `@features/qr-scanner` packages without rows in `src/app/engineExtractionReport.ts`; added those two rows so the extraction report drift guard passes.

**Checks:** focused `docClaims.test.ts` — 17/17 pass; `npm test` — full suite green; `npx tsc --noEmit` — exit 0; `npm run verify:gates` — exit 0; `verify:wire`, `verify:wire-index`, docs checks — exit 0.
