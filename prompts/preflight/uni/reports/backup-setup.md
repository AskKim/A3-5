# One-Time Preflight Backup Setup | 2026-12-02 | freebuff

## Verdict
PASS — a complete-history bundle of the repository was produced and verified before any release step
could edit files, and the restore command is recorded below.

## Inventory

**Repository.** `HEAD` = `b935c9c02573b96ced2fb07a57718b3d58310840`, branch
`freebuff/c6d4b256055330dd8245c665`. `git status -s` showed two modified files at snapshot time —
`.github/workflows/release.yml` and `docs/HOW_TO_CREATE_A_RELEASE.md` — both part of the release-gate
documentation work in this turn, not unrelated work, so the hard stop for unrelated changes did not
apply. The bundle includes `--all`, so those paths are covered by HEAD, not by a stash.

**Snapshot.**

```
path:   /tmp/pedigree-preflight-freebuff-c6d4b256055330dd8245c665-b935c9c0.bundle
size:   34 MiB
verify: git bundle verify <path>   → exit 0
        "The bundle records a complete history."
```

**Documented restore.**

```bash
git clone /tmp/pedigree-preflight-freebuff-c6d4b256055330dd8245c665-b935c9c0.bundle pedigree-restore
cd pedigree-restore && git checkout b935c9c0     # or: git bundle unbundle <path>
```

**Application-level export path confirmed for the release candidate.** Full backup archive:
`buildCompleteBackupZipArchive` / `buildCompleteBackupZipFiles` and the photos-only archive in
`src/domain/backupArchive.ts`; portable vault: `parseAndVerifyPortableVault` /
`PORTABLE_VAULT_FORMAT` in `src/features/backup-vault/portableVault.ts`. This step touched no user
data; it only confirms `backup-check` has a restore route to verify.

## Unresolved

| Finding | Severity | Owner action that closes it |
| --- | --- | --- |
| The verified bundle lives in `/tmp`, so it disappears with this runner — it protects the release run, not the owner's history | INFO | Copy the bundle somewhere durable (owner disk or private storage) if it should outlive this machine |

## Files Changed
None — the snapshot lives outside the repository.

SEVERITY: crit=0 high=0 med=0 low=0 info=1
