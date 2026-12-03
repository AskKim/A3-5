# Backup setup — re-run 2026-12-03

**Scope:** `freebuff/02e04065791bceafa64f341c` @ `0.1.0-alpha.3`, HEAD `286d9c39`.

## Evidence

- `git bundle create $HOME/pf-bundle-286d9c39.bundle HEAD` → 37,018,887 B.
- `git bundle verify` → complete history, all refs resolvable.
- Restore: `git clone pf-bundle-286d9c39.bundle <dir>`, then `git checkout freebuff/02e04065791bceafa64f341c`.
- Working tree was clean before and after bundling; nothing unrelated was captured.

The bundle lives in `$HOME` because `/tmp` is not writable in this container.

## Files Changed

`prompts/preflight/uni/reports/backup-setup.md`

## Re-run counts — 2026-12-03

Counts re-measured individually outside the launcher at `1c5e16a8` (this step is retired behind its
`AGENT_SKIP_LINE`); the narrative above is the earlier pass, kept as written.

SEVERITY: crit=0 high=0 med=0 low=0 info=1
