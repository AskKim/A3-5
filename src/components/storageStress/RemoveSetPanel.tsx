/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Remove the set panel: the Clear button and its confirm question.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `src/components/StorageStressPage.tsx` (R10(a)).
 */

import { Trash2 } from 'lucide-react';
import { STRESS_SPECIES } from '@domain/storageStress';
import { CARD_CLASS, CLASSES, CLS_1, CLS_10, CLS_11, CLS_2, CLS_8 } from './classNames';
import { ConfirmPress } from './ConfirmPress';

interface RemoveSetPanelProps {
  readonly busy: boolean;
  readonly markedCount: number;
  readonly pendingPress: 'detonate' | 'clear' | 'edge' | null;
  readonly setPendingPress: (next: 'detonate' | 'clear' | 'edge' | null) => void;
  readonly handleClear: () => Promise<void>;
}

export function RemoveSetPanel({
  busy,
  markedCount,
  pendingPress,
  setPendingPress,
  handleClear,
}: RemoveSetPanelProps) {
  return (
    <section
      className={`${CARD_CLASS} space-y-3 border-[var(--workspace-terracotta)]`}
      aria-labelledby="storage-stress-remove-title"
    >
      <h2
        id="storage-stress-remove-title"
        className={CLS_1}
      >
        Remove the set
      </h2>
      <p className={CLS_2}>
        Clear deletes only rows this tool made in {STRESS_SPECIES}: the generated{' '}
        <code className="font-mono">stress-</code> ids carrying the{' '}
        <code className="font-mono">storage-stress-generated</code> tag, the photos they hold, the
        app&apos;s duplicate copy and the scratch files. Rows now marked:{' '}
        <strong className={CLS_10}>{markedCount.toLocaleString('en-US')}</strong>.
        Your own records are never touched.
      </p>
      <div className={CLS_8}>
        <button
          type="button"
          disabled={busy || markedCount === 0}
          onClick={() => setPendingPress('clear')}
          className={`${CLASSES.BUTTON} disabled:opacity-50`}
        >
          <Trash2 className={CLS_11} aria-hidden="true" />
          <span>Clear the marked rows</span>
        </button>
      </div>
      {pendingPress === 'clear' ? (
        <ConfirmPress
          question={`Remove ${markedCount.toLocaleString('en-US')} marked rows?`}
          detail="This deletes the stress rows, the photos they hold, this app's duplicate copy and its scratch files. It cannot be undone; your own records are not touched."
          confirmLabel={`Yes, remove ${markedCount.toLocaleString('en-US')} rows`}
          cancelLabel="No, keep them"
          onConfirm={() => {
            setPendingPress(null);
            void handleClear();
          }}
          onCancel={() => setPendingPress(null)}
          disabled={busy}
        />
      ) : null}
    </section>
  );
}
