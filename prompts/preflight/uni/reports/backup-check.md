# Pre-Merge Backup Check — 2026-12-03T13:20:00Z | freebuff | 114da462

## Verdict

FLAG (flagged=3 unresolved=3) — repository snapshot is fresh and verified; the three browser/device
round trips could not be exercised in this headless run and are marked UNVERIFIED, carried by HUM-3.

## Inventory

- Snapshot freshness: `git bundle create $HOME/pf-bundle-114da462.bundle HEAD` at HEAD `114da462` →
  38,050,825 bytes; `git bundle verify` reports a complete history and resolvable refs → fresh.
  (The prior bundle for `286d9c39` belongs to another branch and is not counted.)
- §2 test form, run here: `npx vitest run opfsVaultCorruption.test.ts opfsStorageSalvage.test.ts
  passphraseAndClockSkew.test.ts` → 3 files, 33 tests passed (exit 0). Covers vault corruption
  salvage, storage repair and passphrase/clock-skew handling.
- §2 browser round trip (export archive → import, CSV → importer preview), §3 OPFS vault
  list/download/restore and encrypted-archive re-open, wiped-storage canary: **UNVERIFIED** — no
  browser and no device in this run; not claimed.
- No destructive restore was attempted against any real vault.

## Unresolved

| Item | Status | Carried by |
| --- | --- | --- |
| Full backup archive export → import round trip (counts: animals, photos, breeding, barn tasks) | UNVERIFIED (headless) | HUM-3 |
| CSV export → importer preview, zero unexplained conflicts | UNVERIFIED (headless) | HUM-3 |
| OPFS vault restore + encrypted archive decrypt with same passphrase; wiped-storage canary | UNVERIFIED (headless) | HUM-3 |

## Files Changed

None.

SEVERITY: crit=0 high=0 med=3 low=0 info=0
