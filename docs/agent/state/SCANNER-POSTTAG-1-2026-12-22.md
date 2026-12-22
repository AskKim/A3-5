SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State — SCANNER-POSTTAG-1 scanner cleanup and hardening, 2026-12-22

**Last-Edited Timestamp:** 2026-12-22
**Job:** `SCANNER-POSTTAG-1`, rows 1–8 of `AskKim/staging` `plans/workorder-scanner-posttag.md` (claimed 2026-12-22 by `freebuff/78552d98357bfb2f0071c015`).

## PART 1 — FOR HUMANS

### What changed

All eight rows of `SCANNER-POSTTAG-1` were worked in order on fresh `origin/main` after the V3 tag.

1. **IDB-TIMEOUT-LEAK-1 + LOGICAL-COUNTER-LOCK-1** — `openSqliteIdb()` now closes a connection that opens after its 8-second timeout. Store mutations now run inside `runWithLogicalCounterLock()`, which takes the `pedigree_logical_counter_v1` cross-tab lock, so two tabs no longer read and write the same counter.
2. **WEBRTC-CHUNK-GUARD-1** — `lanWebRtcTransport.ts` requires integer `index` and `total` values, rejects out-of-range frames, and caps incomplete transfers at 16 with a 60-second TTL.
3. **DEAD-ELECTRON-BRIDGE-1** — Electron handlers were kept behind the explicit `desktop-electron` capability: removal would break `platformBridge` capability routing, existing tests and the desktop bridge contract. No callers were found outside that capability and its tests.
4. **SCAFFOLD-AND-STAGING-DIRS-1** — the contract and staging folders stay as they are. Before and after counts are unchanged: `apple-wrapper/` 3, `ios-wrapper/` 2, `old/` 2, `import/` 2, `export/` 1, `upload/` 1 (11 tracked files). Existing repo checks protect them; nothing was deleted.
5. **DEPRECATED-WEB-APIS-1** — removed `navigator.platform` from `webFileActions.ts` and `storageProtection.ts`; the Clipboard API stays primary and the legacy `execCommand('copy')` path is retained only as an old-browser fallback with a comment. `index.html:187` (`rel="shortcut icon"`) was left untouched because `index.html` is boot-locked in `bootEntryLocks.ts`.
6. **TSCONFIG-STRICT-1** — `tsconfig.json` now enables `strict` and `strictNullChecks`; both passed with 0 new errors.
7. **WORKFLOW-AND-LOCKFILE-1** — `reusable-windows-installer.yml` pins `actions/upload-artifact` to the shared v7 SHA; `deploy-pages.yml` was left untouched because it is protected live infrastructure. `package-lock.json` refreshed dev-only `minimatch` 11.0.10 → 11.0.21, `brace-expansion` 5.1.0 → 5.1.6 and `@isaacs/nonrecursive-glob-match` 1.1.0 → 1.1.9.
8. **SECURITY-HARDENING-1** — every sub-item is listed with its disposition in `docs/agent/findings/SCANNER-POSTTAG-1-SECURITY-2026-12-22.md` and in Part 2 below.

### Proof

- `npx tsc --noEmit` PASS (0 errors with `strict` and `strictNullChecks`).
- Focused tests: 8 files / 163 tests PASS, including new `sqliteIdbTimeoutLeak.test.ts` and `logicalCounterLock.test.ts`.
- `npm run verify:gates` PASS (53 gates); `npm run verify:android` PASS (26 checks).
- `npm run build`, `npm run verify:chunks` (107 chunks, 627 static edges, boot 23 chunks / 1200 KiB), `npm run verify:hidden-omission` PASS.
- `npm run verify:coverage` was not run locally (CI-owned).

## PART 2 — FOR AI / DEVELOPERS

- **Row 1 files:** `src/storage/sqliteIdbPersistence.ts`, `src/storage/localSyncChannels.ts`, `src/hooks/useWorkspaceStore.ts`; tests `src/storage/__tests__/sqliteIdbTimeoutLeak.test.ts`, `src/storage/__tests__/logicalCounterLock.test.ts`. `runWithLogicalCounterLock` wraps every store mutation in `enqueueStoreMutation`, so `allocateNextLogicalCounter()` allocates while the cross-tab lock is held.
- **Row 2 files:** `src/engine/storage/lanWebRtcTransport.ts` (`Number.isInteger`, `MAX_INCOMPLETE_CHUNK_TRANSFERS = 16`, `INCOMPLETE_CHUNK_TTL_MS = 60_000`); tests in `src/engine/storage/__tests__/lanWebRtcTransport.test.ts`.
- **Row 3 decision:** keep `desktop-electron` support behind `detectDesktopShellType(host)` + `host.electronAPI`; the current desktop wrapper is Tauri-only, but `PlatformShellType`, `getSyncPlatformCapabilities()` and existing Electron bridge tests depend on the capability. Documented in the findings page.
- **Row 4 decision:** keep `apple-wrapper/`, `ios-wrapper/`, `old/`, `import/`, `export/`, `upload/`; counts before = after = 11 tracked files. Protected by `verify-landing-tree.ts`, `nightly-upkeep.ts`, `vite.config.ts` isolation and guardrails workflows.
- **Row 5 files:** `src/utils/webFileActions.ts` (UA-based iPadOS check), `src/storage/storageProtection.ts` (UA + `userAgentData.platform`), `src/storage/__tests__/storageProtection.test.ts`. `index.html` remains boot-locked with SHA `a05edcb972da94c16bd7fcf19fb46777ed28b37df269d22486e252f771dc351c`.
- **Row 6 files:** `tsconfig.json` adds `"strict": true` and `"strictNullChecks": true`; measured 0 errors with `npx tsc --noEmit`.
- **Row 7 files:** `.github/workflows/reusable-windows-installer.yml` (3 upload-artifact pins v4 → v7 `cf430e03…`); `package-lock.json`; `.github/workflows/deploy-pages.yml` deliberately untouched (protected).
- **Row 8 files:** `docs/THREAT_MODEL.md` §4 (added `login.microsoftonline.com`, `api.github.com`), `.github/workflows/unzip.yml` (symlink-entry rejection with Python `zipfile`), `.npmrc` (`audit=false` removed), `android-wrapper/app/build.gradle.kts` (debug-signed release gets `applicationIdSuffix = ".debugsigned"` and `versionNameSuffix = "-debug-signed"`), `android-wrapper/app/src/main/java/org/askkim/pedigree/wrapper/NativeBackupVault.kt` + wrapper README (plaintext vault risk documented; encryption/warning proposed; format unchanged).
- **Security sub-item lines:** see `docs/agent/findings/SCANNER-POSTTAG-1-SECURITY-2026-12-22.md`.
- **Not done / left open:** `deploy-pages.yml` action tags (protected), `index.html` shortcut icon (boot-locked), repo settings for `allowed_actions`/`sha_pinning_required` (owner setting; existing decision `2026-12-09-no-action-sha-pinning`), CodeQL alert dismissal (owner press), Pedigree dependency/secret alert follow-up (owner rows in `docs/THREAT_MODEL.md` §10).
