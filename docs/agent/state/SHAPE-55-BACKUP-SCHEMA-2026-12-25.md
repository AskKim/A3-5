SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 55 — backup schema version (2026-12-25)

**Last-Edited Timestamp:** 2026-12-25

**Job:** idle work shape 55 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A backup with a bumped schema version. Done when the engine refuses a newer one in a clear sentence and still reads its own." Read-and-test only: no engine change, no fix, no new test or check.

**Base used:** `AskKim/A3-5` `origin/main` **`829e3c9a2f6abf1d5a0f2fa96248e3258e41d55e`** (`829e3c9a2`, the shape 54 landing) on branch `shape55-work`.

**Engine walked:** `AskKim/offline-pwa-engine` `main` **`c107a1df68d384735fce0235e4ec257c5d9e2662`** (`c107a1df`, confirmed with `git ls-remote`), fetched as a GitHub codeload tarball and unpacked into `/tmp/shape55` (`219` files, no clone). Engine `main` moved from shape 54's `ecec1aa` before this run.

## PART 1 — FOR HUMANS

### Where the backup schema version lives

There are **two** `schemaVersion` fields in a backup, and both are **1** today:

1. **Outer backup file (vault envelope):** `schemaVersion` in `src/features/backup-vault/portableVault.ts`. It is declared at line 56, written by `exportPortableVault` at line 94 (`options.schemaVersion ?? 1`), and **never checked or read by `parseAndVerifyPortableVault` (lines 124–179) or `restorePortableVault` (lines 189–202)**. This is the field in the backup file a keeper saves and opens.
2. **Inner storage bundle:** `schemaVersion: 1` written in `src/engine/storage/resilientStorageAdapter.ts:477`; `restorePortableStorageBundle` checks `parsed.schemaVersion !== 1` at line 502 and throws the same error for a newer, older or missing value at line 505: **`Invalid portable storage bundle format`**.

Two nearby version checks are separate from the backup `schemaVersion`:

- The vault's `format` string is fixed to `engine-portable-vault-v1` and checked at `portableVault.ts:162`; a different string throws **`Unsupported portable vault format`**.
- The bundle's `formatVersion` defaults to `1` (`resilientStorageAdapter.ts:481`) and is checked at `:527–535` only when the caller passes `currentFormatVersion`; an incoming value lower than current throws **`Refusing to migrate a newer pool downward`**, but a newer incoming value (`2` against current `1`) is accepted.

### What I tried

I ran a small `/tmp` script with `tsx` against the unpacked engine, using `MemoryStorageAdapter` and one test entry `alpha:one = {"name":"Maple"}`. I exported a current backup with `exportPortableVault`, then built hand-edited copies for each case and loaded them through the engine's own read paths: `parseAndVerifyPortableVault`, `restorePortableVault` (normal and ZIP bytes) and direct `restorePortableStorageBundle`. The script and its result file were deleted afterwards. No repo file was changed.

### Results table

| Case | What was tried | What the engine did | Exact sentence | Good enough? |
| --- | --- | --- | --- | --- |
| Current backup, plain JSON (`schemaVersion: 1`) | `exportPortableVault` then `restorePortableVault(target, vault.jsonText)` | Parsed and restored 1 item; envelope kept `schemaVersion: 1`; data matched | None. Restore resolved with `restoredCount: 1` | **Yes.** Still reads its own current backup. |
| Current backup, ZIP bytes (`schemaVersion: 1`) | `exportPortableVault(source, { compressZip: true })` then `restorePortableVault(target, bytes)` | Unzipped, parsed and restored 1 item | None. Restore resolved with `restoredCount: 1` | **Yes.** |
| Current inner bundle, direct | `exportPortableStorageBundle` then direct `restorePortableStorageBundle` as object and as JSON string | Parsed and restored 1 item in both forms | None. Restore resolved with `restoredCount: 1` | **Yes.** |
| Vault envelope `schemaVersion: 2` — bumped one above current, plain JSON | Took the current envelope, set `schemaVersion: 2`, left bundle and checksum valid; `restorePortableVault` | **Accepted and restored the item.** Envelope kept `schemaVersion: 2` | **None. No refusal sentence.** Restore succeeded with `restoredCount: 1` | **No.** A newer backup is not refused; it is restored as if current. |
| Vault envelope `schemaVersion: 2` — ZIP archive | Built `vault-backup.zip` by hand with `schemaVersion: 2` inside; `restorePortableVault` | **Accepted and restored the item.** Envelope kept `schemaVersion: 2` | **None. No refusal sentence.** Restore succeeded with `restoredCount: 1` | **No.** Same gap in the compressed path. |
| Vault envelope `schemaVersion: 0` — one below current | Set `schemaVersion: 0`; `restorePortableVault` | **Accepted and restored the item.** Envelope kept `schemaVersion: 0` | **None.** Restore succeeded | **No.** Older backup not noticed or named. |
| Vault envelope with **no** `schemaVersion` field | Deleted `schemaVersion` from the envelope; `restorePortableVault` | **Accepted and restored the item.** Envelope `schemaVersion` was `undefined` | **None.** Restore succeeded | **No.** Missing version accepted. |
| Vault `format` string changed to `engine-portable-vault-v2` (with `schemaVersion: 1`) | Set `format: 'engine-portable-vault-v2'`; `parseAndVerifyPortableVault` and `restorePortableVault` | Refused before restoring | `Unsupported portable vault format` | **Partly.** Safe refusal, but it does not say which format or version is supported, or to update the app. It also only guards the format string, not the numeric `schemaVersion`. |
| Inner bundle `schemaVersion: 2` inside a valid vault (checksum recomputed) | Replaced `bundle.schemaVersion` with `2`, recomputed envelope checksum; `restorePortableVault` and direct `restorePortableStorageBundle` | Refused before writing; target stayed empty | `Invalid portable storage bundle format` | **Not good enough.** Refuses newer data safely, but the sentence does not say "newer", does not name the versions, and gives no next step. |
| Inner bundle `schemaVersion: 0` inside a valid vault (checksum recomputed) | Set `bundle.schemaVersion` to `0`, recomputed checksum; `restorePortableVault` and direct `restorePortableStorageBundle` | Refused before writing | `Invalid portable storage bundle format` | **Not good enough.** Same generic sentence; keeper cannot tell older from malformed. |
| Inner bundle with **no** `schemaVersion` (checksum recomputed) | Deleted `bundle.schemaVersion`; `restorePortableVault` and direct `restorePortableStorageBundle` | Refused before writing | `Invalid portable storage bundle format` | **Not good enough.** Same generic sentence; does not say the version is missing. |
| Direct bundle with `schemaVersion: 2`, `0`, or missing | Called `restorePortableStorageBundle` directly with each object and with the `schemaVersion: 2` case as a JSON string | All refused before writing | `Invalid portable storage bundle format` in every case | **Not good enough.** Same generic sentence for newer, older and missing. |
| Nearby check: bundle `formatVersion: 2` with `currentFormatVersion: 1` | Called `restorePortableStorageBundle` with incoming `formatVersion: 2` and option `currentFormatVersion: 1` | **Accepted and restored** | None. Restore succeeded | **Note:** this is pool `formatVersion`, not backup `schemaVersion`, but newer is also accepted here. |
| Nearby check: bundle `formatVersion: 0` with `currentFormatVersion: 1` | Called with incoming `formatVersion: 0` and option `currentFormatVersion: 1` | Refused | `Refusing to migrate a newer pool downward` | **Note:** refuses older data safely, but the sentence speaks about a "newer pool", not about the incoming backup being older. |

### What this means

- The engine **does** still read its own current backup without error: plain JSON and ZIP, vault and direct bundle.
- For a backup whose **outer `schemaVersion` is bumped above 1**, the engine refuses nothing. It restores the data silently. A keeper sees **no sentence at all**.
- The engine's own bundle reader refuses a newer inner `schemaVersion`, but with the generic sentence **`Invalid portable storage bundle format`** for newer, older and missing alike. That is not clear about what happened or what to do next.
- A missing or older outer `schemaVersion` is also accepted silently.
- The `format` string gate and the `formatVersion` downgrade gate do not cover this: a backup with `format: engine-portable-vault-v1` and `schemaVersion: 2` passes both.

### Three fixes I would put first

1. **Check the outer `schemaVersion` in `parseAndVerifyPortableVault` before checksum and restore, and refuse newer, older and missing versions with one clear sentence each.** Require a positive integer. For newer, name the numbers and the next step, for example: "This backup uses backup schema 2, but this app reads backup schema 1. Update the app, then try this backup again." For older: "This backup uses old backup schema 0; this app reads backup schema 1 and cannot open it." For missing or invalid: "This backup does not say which backup schema it uses, so the app cannot open it safely." Refuse before touching destination storage.
2. **Replace the single `Invalid portable storage bundle format` error at `resilientStorageAdapter.ts:505` with version-specific sentences.** Separate the newer bundle schema ("uses storage schema 2; this app reads 1; update the app"), older schema, and missing/invalid schema. Keep the refusal before any clear or write. Today newer, older and missing all produce the same unclear sentence.
3. **Share one version constant between writer and reader, and stop `exportPortableVault` accepting an arbitrary `schemaVersion`.** Today the writer defaults to `1` and lets a caller stamp any `schemaVersion` while the reader checks none; once fix 1 makes the reader refuse, the same engine could still export a backup it would refuse. Use one `CURRENT_VAULT_SCHEMA_VERSION` constant for export and read, validate or remove the `schemaVersion` export option, and use one display helper for the three refusal sentences.

## PART 2 — FOR AI / DEVELOPERS

- **Engine SHA:** `c107a1df68d384735fce0235e4ec257c5d9e2662`; codeload tarball, `219` files unpacked into `/tmp/shape55`.
- **Write/read sites:**
  - Outer vault: `portableVault.ts:31` (`PORTABLE_VAULT_FORMAT = 'engine-portable-vault-v1'`), `:53-60` interface (`schemaVersion: number`), `:62-67` export options (`schemaVersion?: number`), `:94` write (`options.schemaVersion ?? 1`), `:124-179` `parseAndVerifyPortableVault` (checks object shape at `:158-160`, `format` and `bundle` at `:162-164`, app format tag at `:165-171`, SHA-256 at `:173-176`; no `schemaVersion` check), `:189-202` `restorePortableVault` (calls parse, then `restorePortableStorageBundle`).
  - Inner bundle: `resilientStorageAdapter.ts:55` (`PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle'`), `:455-487` `exportPortableStorageBundle` (`schemaVersion: 1` fixed at `:477`, `formatVersion: options.formatVersion ?? 1` at `:481`), `:489-506` `restorePortableStorageBundle` (`parsed.schemaVersion !== 1` and `!Array.isArray(parsed.entries)` share `Invalid portable storage bundle format` at `:505`), `:518-525` epoch downgrade error, `:527-535` `formatVersion` downgrade check only. Checks happen before `clearExisting` at `:560-569`.
  - Existing related tests: `src/features/backup-vault/__tests__/portableVaultCaps.test.ts` expects `vault.envelope.schemaVersion` to be `1` on export (`:124`) and tests `format: 'engine-portable-vault-v2'` → `/Unsupported portable vault format/i`, but tests no numeric `schemaVersion` mismatch. `src/engine/storage/__tests__/snapshotInterchange.test.ts` tests `formatVersion` newer/older and `epoch` downgrade, not `schemaVersion`.
- **Scratch script results (exact strings):** current vault JSON and ZIP and current bundle: `RESTORED count=1`; envelope `schemaVersion=2` JSON and ZIP: `RESTORED count=1 schemaVersion=2`; envelope `schemaVersion=0`: `RESTORED count=1 schemaVersion=0`; envelope missing: `RESTORED count=1 schemaVersion=undefined`; vault format string v2: `Error: Unsupported portable vault format`; bundle schemaVersion 2/0/missing via vault and direct: `Error: Invalid portable storage bundle format`; bundle `formatVersion: 2` with `currentFormatVersion: 1`: `RESTORED count=1`; bundle `formatVersion: 0` with `currentFormatVersion: 1`: `Error: Refusing to migrate a newer pool downward`; epoch 1 against `currentEpoch: 2`: `Error: Portable storage bundle epoch is older than the current pool; refusing downgrade`.
- **Scratch cleanup:** `/tmp/shape55/scratch-backup.ts`, `/tmp/shape55/scratch-zip.ts`, `/tmp/shape55/node_modules` symlink and `/tmp/shape55` removed; `/tmp/shape55-result.txt` removed. `git status --short` clean after landing commit.
- **Running count at landing:** UTC start `2026-12-25T00:57:04Z`; UTC end `2026-12-25T00:59:44Z`; one landing through the Merge Train on a `queue-*` branch.
- **Checks run:** existing docs checks only after writing (`wire:index`, `audit:docs -- --check`, `verify:live-docs`, `verify:agent-doc-links`, `verify:wire`, `verify:wire-index`, `verify:landing-tree`, preflight check, `git diff --check`); no new test or gate added. Engine and app files untouched.
