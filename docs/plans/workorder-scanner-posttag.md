# WO: SCANNER-POSTTAG-1 — scanner cleanup and hardening after the V3 tag

**POST V3 TAG. DO NOT START ANY ROW BEFORE THE V3 TAG HAS LANDED AND KIM HAS SAID GO.** This header is deliberately loud so an agent who finds this file on its own knows it waits.

**Target release:** V4 engine work, after V3 (0.1.0-alpha.3).
**Source:** code scanner report from Kim's Antigravity, 2026-12-17 22:08 CST, saved in `plans/a3-5/scanner-2026-12-17.md`.
**From:** Bea, via the desk box, 2026-12-17 22:15 CST.

Work only in `AskKim/A3-5` on fresh `origin/main`. Land through the Merge Train. Do not touch the live repo, gates, ceilings, budget or master prompt. One row per clean chat when a row is big.

## Rows

### 1. IDB-TIMEOUT-LEAK-1 and LOGICAL-COUNTER-LOCK-1

Files: `src/storage/sqliteIdbPersistence.ts:46-100`, `src/storage/localSyncChannels.ts:81,137-155`.

- If `idb.open` exceeds the 8 s timeout and resolves later, the late `req.result` is never closed, leaving a dangling connection.
- `LOGICAL_COUNTER_LOCK_NAME` is defined but `allocateNextLogicalCounter` never takes the lock, so two tabs can emit the same counter.

Fix both: close a late database connection, and make the counter allocation hold the lock. Red-first tests for each race.

### 2. WEBRTC-CHUNK-GUARD-1

File: `src/engine/storage/lanWebRtcTransport.ts:158-188`.

Check `Number.isInteger` on `index` and `total`, reject out-of-range values, and cap or evict incomplete transfers so memory cannot grow without bound. Red-first tests for fractional, negative and huge values and for stale incomplete transfers.

### 3. DEAD-ELECTRON-BRIDGE-1

File: `src/engine/bridge/desktopBridgeAdapter.ts:25-232`.

Remove or park Electron bridge handlers (`electronAPI`, `desktop-electron`) since only Tauri v2 exists. Prove no caller uses them; run the full gates. If removal is risky, document why and keep only behind an explicit engine capability with tests.

### 4. SCAFFOLD-AND-STAGING-DIRS-1

`apple-wrapper/`, `ios-wrapper/` hold Markdown contracts only, plus `old/`, `import/`, `export/` legacy or staging dirs. Decide with the repo checks what stays as contract and what is moved or removed; never delete user data or kept fixtures. Report counts before and after.

### 5. DEPRECATED-WEB-APIS-1

Files: `src/utils/webFileActions.ts:91,695-711`, `src/storage/storageProtection.ts:883`, `index.html:187`.

Replace deprecated `navigator.platform`, `document.execCommand('copy')` fallback and `<link rel="shortcut icon">` with current equivalents, with fallbacks kept for old browsers where needed. Red-first or behavior checks for copy and file actions.

### 6. TSCONFIG-STRICT-1

`tsconfig.json:48-54` lacks `strict` and `strictNullChecks`. Turn on what is feasible without breaking shipped builds; report the count of errors fixed and keep any remaining flags off with a written reason. Do not mass-edit blindly; land in pieces if large.

### 7. WORKFLOW-AND-LOCKFILE-1

Align outdated action tags (`deploy-pages.yml:77-231`, `build-windows-installer.yml:106-120`) with the @v7 versions used elsewhere, and refresh older nested dev-only `minimatch` and `brace-expansion` in `package-lock.json` where safe. Do not change release behavior; run workflow checks and `npm ci`.

### 8. SECURITY-HARDENING-1

From the scanner report:

- CodeQL 6 open on AskKim/A3-5 are recorded as dismissal-class; confirm the notes still match the code, no new findings.
- AskKim/Pedigree has 3 open dependency alerts (cross-spawn, minimatch) and 1 historical google_api_key alert on commit `b52a5fe` from a deleted Firebase config. Confirm the key is dead and record the status; do not rewrite history without Kim's word.
- `allowed_actions: all` with `sha_pinning_required: false`: propose and land the stricter pinning setting the repo can run with, or record why not.
- Android release builds fall back to the debug keystore when CI secrets are absent (`android-wrapper/app/build.gradle.kts:138-145`): make release fail closed or clearly mark a debug-signed build so it cannot be shipped as release.
- `NativeBackupVault.kt` writes unencrypted snapshots on disk: document the risk and propose encryption or a clear in-app warning; get Kim's ruling before changing format.
- Threat model egress drift: add `api.github.com` and `login.microsoftonline.com` to `docs/THREAT_MODEL.md` section 4, matching `scripts/vite-plugin-csp.ts:27-36` and `desktop-wrapper/src-tauri/tauri.conf.json:13`.
- `unzip.yml:100-134` does not reject symlink entries: add a symlink check before extracting or copying.
- `.npmrc:2` sets `audit=false` locally while CI runs `npm audit`: remove the local suppression or record why it stays.

Each sub-item gets a line in findings and the state page; no silent skip.

## Housekeeping required

Merge or delete temp branches, remove worktrees, scratch files and claim files; never touch kept files or the live repo; report what you removed and kept and why. End by saying what landed, what passed, and what is left.
