# Backup Verification | 2026-12-02 | freebuff

**Step:** `backup-check` · **Branch:** `freebuff/c6d4b256055330dd8245c665` · **Version:** `0.1.0-alpha.3` · **HEAD:** `b935c9c0`
**Depth:** shell-only run — no browser, no device, no access to the owner's vault.

## Verdict

FLAG (flagged=2 unresolved=2) — the repository snapshot and the storage-recovery test form are proved on this machine; the application export → import round trip and the real OPFS vault restore are **UNVERIFIED** here and carried by `HUM-3` in `docs/HUMAN_ACK.md`. No destructive restore was run against any real vault.

## Inventory

- **Snapshot freshness** — no prior `backup-setup` snapshot exists in the tree (`.backups/` absent, no `*.bundle` outside `node_modules`), so a fresh one was created for this HEAD:
  `git bundle create /tmp/pf-backup-sweep.bundle --all` → **34,846,713 bytes**, 2026-12-02T17:05Z.
  `git bundle verify /tmp/pf-backup-sweep.bundle` → `The bundle records a complete history`, hash algorithm sha1. Scratch only — it lives in `/tmp`, is not committed, and is not a substitute for the owner's vault.
- **Storage recovery tests** — `npx vitest run src/storage/__tests__/opfsVaultCorruption.test.ts src/storage/__tests__/opfsStorageSalvage.test.ts src/storage/__tests__/passphraseAndClockSkew.test.ts` → **3 files, 33 tests passed**, 2.26 s, exit 0. These cover corruption detection, OPFS salvage and passphrase/clock-skew handling in test form.
- **Application export → import round trip** (animals, photos, breeding records, barn tasks; no quota or permission error) — **UNVERIFIED**: needs the running app in a browser and a seeded scratch profile.
- **CSV export → importer preview round trip** — **UNVERIFIED** (same reason).
- **Rolling snapshot restore through `restoreOrchestrator`** (safety snapshot written, row counts verified, no partial barn) — **UNVERIFIED**: needs the running app. The salvage and corruption paths above are its test-form stand-ins, not the end-to-end restore.
- **OPFS vault list / download / restore, and an encrypted archive decrypting with the same passphrase** — **UNVERIFIED** end to end; passphrase handling is covered only by `passphraseAndClockSkew.test.ts`.
- **Wiped-storage detection and export canary after a simulated storage clear** — **UNVERIFIED** (needs a browser profile).

## Unresolved

| Path | Why this run did not exercise it | Owner row |
| --- | --- | --- |
| Application export → import round trip (counts before/after) | No browser in this sandbox; a real profile is required and the owner's vault must not be touched | `HUM-3` — backup export/import on a real device |
| OPFS vault restore, wiped-storage detection and export canary | Same: needs the built app in a browser profile | `HUM-3` — offline reload and vault restore on a real device |

## Files Changed

None — report-only sweep; the snapshot was written to `/tmp`, outside the repository.

SEVERITY: crit=0 high=0 med=2 low=0 info=0
