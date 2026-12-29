/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The workspace panel: the stress species, the marked row count and the refusal messages.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { STRESS_SPECIES } from '@domain/storageStress';
import { CARD_CLASS, CLS_0, CLS_1, CLS_10, CLS_2 } from './classNames';

interface WorkspacePanelProps {
  readonly keeperRows: number;
  readonly markedCount: number;
  readonly blockingKeeperRows: number;
  readonly refusal: { readonly count: number } | null;
  readonly spaceRefusal: string | null;
  readonly recordRefused: boolean;
}

export function WorkspacePanel({
  keeperRows,
  markedCount,
  blockingKeeperRows,
  refusal,
  spaceRefusal,
  recordRefused,
}: WorkspacePanelProps) {
  return (
    <section className={`${CARD_CLASS} space-y-2`} aria-labelledby="storage-stress-workspace-title">
      <h2
        id="storage-stress-workspace-title"
        className={CLS_1}
      >
        Species: {STRESS_SPECIES}
      </h2>
      <p className={CLS_2}>
        Its own species, created for this purpose. Every row it writes has the id prefix{' '}
        <code className="font-mono">stress-</code>, a generated id shape for its table and the tag{' '}
        <code className="font-mono">storage-stress-generated</code>, so Clear removes exactly these
        rows and nothing else. Your own records found there:{' '}
        <strong className={CLS_10}>{keeperRows}</strong>. Rows Clear will
        remove now:{' '}
        <strong className={CLS_10}>{markedCount}</strong>.
      </p>
      {blockingKeeperRows > 0 ? (
        <p className={CLS_0}>
          <strong>Refused:</strong> {blockingKeeperRows} your own records block this tool: inside{' '}
          {STRESS_SPECIES} or using an id like stress-a-1. This tool never overwrites or removes
          your own records. Move those rows or change their ids, then run again.
        </p>
      ) : null}
      {refusal ? (
        <p className={CLS_0}>
          Refused before writing: {refusal.count} your own records block the tool. Nothing was
          written.
        </p>
      ) : null}
      {spaceRefusal ? (
        <p
          role="alert"
          className={CLS_0}
        >
          <strong>Not started.</strong> {spaceRefusal}
        </p>
      ) : null}
      {recordRefused ? (
        <p className={CLS_0}>
          <strong>No room for the run record.</strong> This browser&apos;s local storage is full, so
          the page cannot write down what it is about to do. Nothing was written. Clear space,
          then try again.
        </p>
      ) : null}
    </section>
  );
}
