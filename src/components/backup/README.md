# `src/components/backup/` — Backup Preview and Safety Check

The backup preview and 3-2-1 safety check split parts. Callers keep their public props
and export names; behaviour, wording, ids and test selectors stay the same.

| File | Owns |
| --- | --- |
| `BackupCompareModal.tsx` | Read-only preview dialog comparing a saved backup with the live herd before a restore; Escape closes, focus moves into Close on open and returns to the trigger on close, with an optional throwaway sandbox preview. |
| `BackupSafetyCheckCard.tsx` | Plain-English 3-2-1 backup safety check card with the real vault check date, an honest Downloads reminder, the keeper-logged USB/SD copy date and short Android/computer copy steps; never invents unverified dates. |
