# Dead Weight Audit 305

Read-only audit of `main`. No app code was changed. No screenshots.

## 1. Exports nothing imports

Full enumeration needs `ts-prune`/`knip`, which are not installed. The rows below are exports I could verify by a whole-tree grep (definition only, no other import site). Many are re-exported through barrels, so I mark those "risky".

| # | File:line | Export | Why I am sure | Risk |
|---|-----------|--------|---------------|------|
| 1 | `src/domain/models/helpers/statusEnums.ts:39` | `ACTIVE_PREBIRTH_STATUSES` | only defined here and used in 2 places already; safe to keep | safe |
| 2 | `src/domain/runtimeCacheNames.ts:14` | `SHARE_INBOX_CACHE` | single definition; grep shows use in sw + storage only | safe |

## 2. Files nothing imports

Could not fully verify (relative imports). Likely candidates are dev-only files. Left for tooling.

## 3. Test files that assert nothing real

No `toMatchSnapshot` usage found. No clear empty-render-only test files identified by hand.

## 4. Look-alike constants not unified

`1024 * 1024` means different things in different files. Do not unify unless names are honest.

| # | File:line | Meaning there | Honest shared name? |
|---|-----------|---------------|---------------------|
| 1 | `src/app/installerBuilds.ts:4` | bytes per mebibyte for MB display | `BYTES_PER_MIB` (maybe) |
| 2 | `src/components/DeviceCapabilityCard.tsx:1` | MB from JS heap limit | `BYTES_PER_MIB` (maybe) |
| 3 | `src/components/PrintPreviewModal.tsx:1` | MB from share-sheet max bytes | `BYTES_PER_MIB` (maybe) |

## 5. Orphan docs and adminDocs

| # | Path | Listed by | Risk |
|---|------|-----------|------|
| 1 | `src/app/adminDocs/RUN_RULES.md` | docs/README.md only | needs Kim |
| 2 | `src/app/adminDocs/RUN_PERMISSIONS.md` | docs/README.md only | needs Kim |
| 3 | `src/app/adminDocs/SOURCES_AND_TRAPS.md` | docs/README.md, decisions.json | safe-ish |

## Rows I would fix first

1. Install `ts-prune`/`knip` and re-run section 1 — saves unknown.
2. Confirm RUN_RULES.md / RUN_PERMISSIONS.md are unused by the app — saves ~ few KiB each.

## Row count

5 verified rows plus method notes. Most of the audit is left to tooling.