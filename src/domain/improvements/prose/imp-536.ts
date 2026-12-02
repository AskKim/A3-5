/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-536.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_536: ImprovementProse = {
  summary:
    'Nine storage, sync, scheduler and worker catch arms were never executed by the suite, which is the same problem the bridge arms had: the fallback was written, documented and reported through the persistence channel, but no test had ever failed the thing it guards. The cases now cover a vault index and archive index that cannot be listed, a streamed recovery dump whose batches throw after partial output (the partial file is removed and the failure recorded), a quota-exceeded streamed write that purges and retries, a rolling-backup scan that fails, a malformed JSON document that falls back, a rejected future schema on import, a refused IndexedDB delete on a clean rebuild, a batch whose operation cannot be bound (rolled back and rethrown), a Worker constructor that throws (the archive still builds on the main thread, and the context is marked disabled), a refused captured-ideas read, a refused sync handle store and a wrong-passphrase delta that reports `PASSPHRASE_INCORRECT` rather than a parse error.',
  userIntent:
    'Every one of these arms exists because the fallback is what keeps a user\'s data reachable on a bad day. An untested fallback is a promise nobody has checked, and the persistence reporter is how the support bundle learns the storage layer was under pressure.',
  restorePlaybook: [
    'Drive the failure through the dependency the arm guards — the handle, the store, the Worker constructor, the passphrase — never by editing the production catch.',
    'Assert the recorded label and the surviving fallback together: the label alone passes if the fallback stops working, the fallback alone passes if the reporter call is deleted.',
    'Two arms stay open and are named in the handoff: `webSqliteAdapter.ts:797` needs a genuinely conflicting persisted schema that no fixture produces, and `lifecycleCoordinator.ts:266` is deliberate silence — its catch body is a comment saying the handler reports its own errors, so the scan counted the word, not a reporter call.',
  ],
};
