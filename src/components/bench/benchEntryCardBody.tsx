/**
 * PART 1 — FOR HUMANS: Body of the bench entry card.
 * PART 2 — FOR AI / DEVELOPERS: Body of the bench entry card.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { CLASSES } from './benchClasses';
import { renderBenchEntryCardWeight } from './benchEntryCardWeight';
import { renderBenchEntryCardBcs } from './benchEntryCardBcs';
import { renderBenchEntryCardTrim } from './benchEntryCardTrim';
import { renderBenchEntryCardCage } from './benchEntryCardCage';
import { renderBenchEntryCardNotes } from './benchEntryCardNotes';
import { renderBenchEntryCardFooter } from './benchEntryCardFooter';
import type { BenchEntryCardContext } from './benchEntryCardContext';

export function renderBenchEntryCardBody(ctx: BenchEntryCardContext) {
  const { focusMode, setFocusMode, cagesEnabled, hasCagesInUse, CLASSES: _c } = ctx;
  const d = ctx;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void d.commitBenchEntry(d.autoAdvance);
      }}
      className="space-y-4"
    >
      <div
        className={`grid grid-cols-1 ${focusMode === 'all' ? 'lg:grid-cols-2' : ''} gap-4`}
      >
        {d.showWeightBlock && renderBenchEntryCardWeight(d)}
        {d.showBcsBlock && renderBenchEntryCardBcs(d)}
        {d.showTrimBlock && renderBenchEntryCardTrim(d)}
        {d.showCageBlock && renderBenchEntryCardCage(d)}
      </div>

      {focusMode !== 'all' && (
        <div className="text-right">
          <button
            type="button"
            onClick={() => setFocusMode('all')}
            className={CLASSES.m}
          >
            Show all {cagesEnabled ? 4 : 3} entry fields for this animal
          </button>
        </div>
      )}

      {renderBenchEntryCardNotes(d)}
      {renderBenchEntryCardFooter(d)}
    </form>
  );
}
