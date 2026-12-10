/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A register row once told the owner to set `ANDROID_KEYSTORE_PATH`, and no
 * workflow ever read it, so the value went nowhere. This module holds the small rule that spots that
 * mistake: it lists the names the workflows can read, then names the ones a row uses that the
 * workflows cannot.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The pure half of the sixth `verify:human-register` rule, shared with
 * `src/domain/__tests__/workflowNames.test.ts`. Three shapes count as "the workflow reads this name":
 * `secrets.NAME` (the value GitHub stores for an action), a step key the workflow sets itself such
 * as `ANDROID_KEYSTORE_PATH:` in a step's `env:`, and an `env.`/`inputs.` use of the same key. A row
 * name outside that set is a dead end: the owner sets a value, and no job consumes it.
 */

/** A backticked, uppercase name in a row: the shape every secret and env variable shares. */
export const ROW_NAME_PATTERN = /`([A-Z][A-Z0-9_]{3,})`/g;

/** `${{ secrets.NAME }}` (and the bare `secrets.NAME` a shell line may use). */
const SECRET_REFERENCE_PATTERN = /secrets\.([A-Za-z_][A-Za-z0-9_]*)/g;

/** A workflow-set key: a YAML key or assignment such as `ANDROID_KEYSTORE_PATH: ...` or `X=1`. */
const WORKFLOW_KEY_PATTERN = /^\s+(?:env\.|inputs\.)?([A-Z][A-Z0-9_]{3,})\s*[:=]/gm;

/** Every name one workflow file can consume, in file order. */
export function readNamesInWorkflow(text: string): string[] {
  const names: string[] = [];
  for (const match of text.matchAll(SECRET_REFERENCE_PATTERN)) names.push(match[1]);
  for (const match of text.matchAll(WORKFLOW_KEY_PATTERN)) names.push(match[1]);
  return names;
}

/** Every name a set of workflow files can consume. */
export function collectWorkflowReadNames(sources: Iterable<string>): Set<string> {
  const names = new Set<string>();
  for (const source of sources) {
    for (const name of readNamesInWorkflow(source)) names.add(name);
  }
  return names;
}

/** The backticked names a row cites, without repeats and in row order. */
export function rowNames(rowText: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const match of rowText.matchAll(ROW_NAME_PATTERN)) {
    if (seen.has(match[1])) continue;
    seen.add(match[1]);
    names.push(match[1]);
  }
  return names;
}

/**
 * The backticked names in a row that no workflow reads, without repeats and in row order. An empty
 * list means every name the row cites is consumed by a job.
 */
export function findUnreadNames(rowText: string, readNames: ReadonlySet<string>): string[] {
  return rowNames(rowText).filter((name) => !readNames.has(name));
}
