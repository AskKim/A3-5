SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Interrupted-save notice came back after Dismiss

## PART 1 — FOR HUMANS

After a cut-off save, tapping Dismiss removed the notice from the screen but left its pending mark in
the browser. A fresh tab inside 15 minutes showed the same notice again. The fix lets Dismiss clear a
mark whose writing tab is gone, while a mark from a still-open tab stays protected.

## PART 2 — FOR AI / DEVELOPERS

### Cause

Tapping `Dismiss save notice` clears the notice, and `useWorkspaceShellEffects` then calls
`clearPendingKeeperAction()` to remove the pending mark. The boot read
(`readInterruptedActionNotice`) had accepted a mark whose writer tab was gone: it checks the
tab's Web Lock and shows the notice when that lock is free. But `clearPendingKeeperAction()` only
removed the shared mark when the mark was this tab's own or older than 15 minutes. A mark left by
a closed tab has a different tab ID and is still fresh, so Dismiss left
`pedigree.pendingKeeperAction.v1` in localStorage. Opening a fresh tab inside 15 minutes read the
same mark again and showed the same notice.

The dismiss path was wrong, not the read path. The read path correctly treats a free tab-liveness
lock as an interrupted action and must keep the notice visible for a real cut-off save.

### Fix

`clearPendingKeeperAction` in `src/hooks/workspaceStore/pendingKeeperAction.ts` now checks the
writer tab's Web Lock for a shared mark that is fresh and belongs to another tab. If the writer
tab is gone, it removes the shared mark after confirming the stored value is unchanged. It still
keeps a shared mark while another tab holds its liveness lock.

The existing `clearPendingKeeperAction()` call after a successful save or photo add uses the same
rule, so opening the saved animal's record and adding the missing photos clears its mark too. A
later real cut-off save writes a new mark and shows its notice.

### Regression test

`pendingKeeperActionEdges.test.ts` has one case for a fresh shared mark whose writer tab is gone:
the notice shows, `clearPendingKeeperAction()` removes the mark, and the read is quiet afterward.
It earns its place because the async Web Lock liveness check is what separates a dead tab from a
live one, and the existing edge test only covered a live other tab.
