<!--
SPDX-License-Identifier: AGPL-3.0-or-later
-->

# V4 Engine Extraction — M6 Closeout & Child Handoffs (2026-12-22)

## PART 1 — FOR HUMANS

The V4 engine extraction is complete. The shared offline-first engine now lives in its own repository (`AskKim/offline-pwa-engine`), a React quick-start template (`AskKim/offline-pwa-starter`) consumes it, and Pedigree (`AskKim/A3-5`) mounts the engine at `packages/engine` without changing any of its three locked startup files.

This page records the final M6 decisions (architecture and licence), verifies that the starter's share-target inbox no longer hard-codes a Pedigree cache name, evaluates the remaining post-extraction candidates, and hands off the next two V4 tracks (QR scanner/payload budgeting and V4 personal-barn must-haves) as separate child workorders without implementing them here.

## PART 2 — FOR AI / DEVELOPERS

### 1. Decisions Recorded in `docs/decisions/decisions.json`

- `2026-12-22-v4-engine-extraction-architecture` (`rule`, active): single-package submodule at `packages/engine` (`AskKim/offline-pwa-engine`), React hooks under `@engine/react/*` behind boot-lock shims, app-local utils kept in Pedigree `src/utils/`.
- `2026-12-22-v4-engine-licence-dual-grant` (`rule`, active): `AGPL-3.0-or-later` outbound + contributor-side dual grant preserving `Apache-2.0` (`LICENSE`, `LICENSE-APACHE`, `CONTRIBUTING.md`, `DCO`, `NOTICE`).

### 2. Verification of C5 `SHARE_INBOX_CACHE` Parameterisation

Verified against `AskKim/offline-pwa-starter` `main` (`5d569e1`) in `src/domain/shareTargetInbox.ts`:
- `DEFAULT_SHARE_INBOX_CACHE = 'app-share-inbox'` (no `'pedigree-share-inbox'` literal present).
- `createShareTargetInboxConfig(cacheName?: string)` parameterises `cacheName` for both `src/sw.ts` and app-side consumers.
- Result: **PASS** (C5 owns and completed the parameterisation; M6 did not re-parameterise it).

### 3. Evaluation of `post_extraction_candidates`

| Group | Candidate(s) | M6 Disposition |
| --- | --- | --- |
| `domain_helpers` | `src/domain/pdf/pdfDocument.ts`, `src/domain/pdf/pdfPrimitives.ts` | **Already split in M2 B5** (`packages/engine/src/engine/render/pdfWriter.ts`; Pedigree keeps `GENERATION_TITLES` + `formatAncestorLabel`). |
| `domain_helpers` | `src/domain/cloudAppFolderSync.ts`, `src/storage/cloudAppFolderSync.ts`, `src/components/CloudAppFolderSyncPanel.tsx` | **Defer in Pedigree** — move waits on `account-oauth-two-device-proofs` in `src/domain/humanAttentionRegister.ts`. |
| `domain_helpers` | `src/domain/shareTargetInbox.ts` | **Verified parameterised in starter (C5)**; Pedigree keeps its own `pedigree-share-inbox` cache name for upgrade continuity. |
| `domain_helpers` | `imageOptimizationSpec.ts`, `shareTargetIntake.ts`, `syncRetention.ts`, `syncConflictExpiry.ts`, `upgradeGate.ts`, `syncOutbox/conflictTypes.ts` | **Keep in Pedigree for now**; candidate for a future engine minor release once a second app needs them. |
| `storage_runtime` | `crashLogger.ts`, `localSyncChannels.ts`, `storageProtection.ts`, `webImageOptimizer.ts`, `pwaUpdateManager.ts`, `sqliteIdbPersistence.ts`, `ocrEngineAssets.ts`, `backgroundFreezeCoordinator.ts`, `themeColorSync.ts`, `webSqliteRuntime.ts`, `sqliteMutationHelpers.ts`, `deviceCapabilityDetector.ts`, `storageProbes.ts`, `reminderScheduler.ts` | **Keep in Pedigree for now**; parameterise `'pedigree_*'` keys only when promoted to `offline-pwa-engine` in a dedicated workorder. |
| `starter_shell_and_build` | `src/sw.ts`, `DialogShell.tsx`, `AsyncErrorToastHost.tsx`, `vite-plugin-omit-hidden-screens.ts`, `vite-plugin-csp.ts` | **Scaffolded & parameterised in `AskKim/offline-pwa-starter` (`5d569e1`)**. |
| `starter_shell_and_build` | `PlatformBridgeContext.tsx`, `useLastRouteMemory.ts`, `useRouteChrome.ts`, `PWAInstallButton.tsx`, `vite-plugin-omit-hidden-payloads.ts` | **Keep in Pedigree**; optional future additions to `offline-pwa-starter`. |

### 4. Child Handoffs Spawned (Not Implemented in M6)

Because work chats treat `AskKim/staging/plans/` as read-only, both child handoff specs are published here and on the wire for an assistant to write into `AskKim/staging/plans/`:

#### Child Handoff A — `plans/handoff-v4-qr-scanner-and-payload-budgeting.yaml`
- **Goal:** Add QR scanner camera/image decoding and payload-budgeting helpers beside `packages/engine/src/engine/primitives/qrCodec.ts` (referencing `AskKim/buffy` `CONTRIBUTING_VISION.md`), keeping `packages/engine/src/features/ocr-parser/ocrTextPipeline.ts` intact and uncoupled.
- **Guardrails:** ES2018 target, zero CDN, self-hosted assets under `public/`, lazy-loaded scanner chunk outside boot closure, zero upward imports from `packages/engine` into Pedigree.

#### Child Handoff B — `plans/handoff-v4-personal-barn-must-haves.yaml`
- **Goal:** Deliver the V4 personal-barn must-have workflows specified in `AskKim/buffy` `specs/ALPHA_TO_BETA_SPEC.md` and `AskKim/buffy` `PRODUCT_CHARTER.md` on top of the extracted `packages/engine` submodule.
- **Guardrails:** Keep boot-entry lock intact, keep hidden modules omitted from keeper builds, and land one slice per run via `npm run land`.
