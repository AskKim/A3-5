/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The actions for dismissing an alert, and for clearing one again.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Alert-dismissal actions, extracted from `useWorkspaceStore` as a sub-hook.
 *
 * Three settings-only mutations: permanently ignoring task ids, clearing one species' overdue-task
 * alert group, and dismissing a species memo alert. The hook keeps ownership of state,
 * persistence, revisions and the outbox; this slice takes the two mutation helpers it needs plus
 * the snapshot ref and notifier. Bodies live as plain functions so they can be exercised without a
 * React renderer; the sub-hook only supplies `useCallback` identity.
 *
 * The `*Key` / `*Signatures` merges are pure and exported on their own because they decide whether a
 * dismissed alert stays dismissed — the one behaviour a refactor can silently break.
 */
import { useCallback, useMemo, type MutableRefObject } from 'react';
import type { WorkspaceSnapshot, WorkspaceSettings } from '../../domain/models';
import { runMutation } from './slicePorts';

/** Species bucket key used by every dismissal map: trimmed, lower-cased. */
export const normalizeAlertSpeciesKey = (speciesName: string): string =>
  speciesName.trim().toLowerCase();

/** Appends task ids to the permanent-ignore list without duplicating existing entries. */
export function mergeIgnoredTaskIds(
  existing: readonly string[] | undefined,
  taskIds: readonly string[]
): string[] {
  return Array.from(new Set([...(existing || []), ...taskIds]));
}

/** An empty group signature means "nothing to clear"; the caller must skip persistence. */
export function isEmptyGroupSignature(groupSignature: string | string[]): boolean {
  return Array.isArray(groupSignature) ? groupSignature.length === 0 : !groupSignature;
}

/**
 * Returns the next per-species group-signature map, or `null` when there is nothing to record.
 */
export function buildDismissedTaskGroupKeys(
  previous: Record<string, string | string[]> | undefined,
  speciesName: string,
  groupSignature: string | string[]
): Record<string, string | string[]> | null {
  if (isEmptyGroupSignature(groupSignature)) return null;
  return { ...(previous || {}), [normalizeAlertSpeciesKey(speciesName)]: groupSignature };
}

/**
 * Returns the next per-species memo-signature map, or `null` when the signature is blank.
 */
export function buildDismissedMemoAlertSignatures(
  previous: Record<string, string> | undefined,
  speciesName: string,
  memoSignature: string
): Record<string, string> | null {
  if (!memoSignature) return null;
  return { ...(previous || {}), [normalizeAlertSpeciesKey(speciesName)]: memoSignature };
}

export interface AlertDismissalDeps {
  /** Serialises writes through the store's single write queue. */
  enqueueStoreMutation: <T>(task: () => Promise<T>) => Promise<T>;
  /** Writes settings into the live snapshot; the caller owns revisions, outbox and notifications. */
  updateSettingsInternal: (
    patch: Partial<WorkspaceSettings>,
    options?: { silent?: boolean }
  ) => Promise<boolean>;
  snapshotRef: MutableRefObject<WorkspaceSnapshot | null>;
  notify: (message: string) => void;
}

export async function ignoreTaskAlertsPermanentlyAction(
  deps: AlertDismissalDeps,
  taskIds: string[]
): Promise<void> {
  if (taskIds.length === 0) return;
  await runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const merged = mergeIgnoredTaskIds(currentSnapshot.settings.ignoredTaskIds, taskIds);
    if (
      await deps.updateSettingsInternal({ ignoredTaskIds: merged }, { silent: true })
    ) {
      deps.notify(`Dismissed ${taskIds.length} task alert(s) permanently.`);
    }
  });
}

export async function clearTaskAlertGroupAction(
  deps: AlertDismissalDeps,
  speciesName: string,
  groupSignature: string | string[]
): Promise<void> {
  if (isEmptyGroupSignature(groupSignature)) return;
  await runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const nextMap = buildDismissedTaskGroupKeys(
      currentSnapshot.settings.dismissedTaskGroupKeys,
      speciesName,
      groupSignature
    );
    if (!nextMap) return;
    if (
      await deps.updateSettingsInternal(
        { dismissedTaskGroupKeys: nextMap },
        { silent: true }
      )
    ) {
      deps.notify(`Cleared alert for current ${speciesName} overdue tasks.`);
    }
  });
}

export async function dismissSpeciesMemoAlertAction(
  deps: AlertDismissalDeps,
  speciesName: string,
  memoSignature: string
): Promise<void> {
  if (!memoSignature) return;
  await runMutation(deps, async () => {
    const currentSnapshot = deps.snapshotRef.current;
    if (!currentSnapshot) return;
    const nextMap = buildDismissedMemoAlertSignatures(
      currentSnapshot.settings.dismissedMemoAlertSignatures,
      speciesName,
      memoSignature
    );
    if (!nextMap) return;
    await deps.updateSettingsInternal({ dismissedMemoAlertSignatures: nextMap }, { silent: true });
  });
}

interface AlertDismissals {
  ignoreTaskAlertsPermanently: (taskIds: string[]) => Promise<void>;
  clearTaskAlertGroup: (
    speciesName: string,
    groupSignature: string | string[]
  ) => Promise<void>;
  dismissSpeciesMemoAlert: (speciesName: string, memoSignature: string) => Promise<void>;
}

export function useAlertDismissals(deps: AlertDismissalDeps): AlertDismissals {
  const { enqueueStoreMutation, updateSettingsInternal, snapshotRef, notify } = deps;
  const ports = useMemo<AlertDismissalDeps>(
    () => ({ enqueueStoreMutation, updateSettingsInternal, snapshotRef, notify }),
    [enqueueStoreMutation, updateSettingsInternal, snapshotRef, notify]
  );

  const ignoreTaskAlertsPermanently = useCallback(
    (taskIds: string[]) => ignoreTaskAlertsPermanentlyAction(ports, taskIds),
    [ports]
  );

  const clearTaskAlertGroup = useCallback(
    (speciesName: string, groupSignature: string | string[]) =>
      clearTaskAlertGroupAction(ports, speciesName, groupSignature),
    [ports]
  );

  const dismissSpeciesMemoAlert = useCallback(
    (speciesName: string, memoSignature: string) =>
      dismissSpeciesMemoAlertAction(ports, speciesName, memoSignature),
    [ports]
  );

  return { ignoreTaskAlertsPermanently, clearTaskAlertGroup, dismissSpeciesMemoAlert };
}
