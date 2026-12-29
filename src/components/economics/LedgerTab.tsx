/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The expenses, receipts and P&L section — KPI cards, category breakdown, filter bar, ledger table with its two-step delete, and the per-animal/litter margins.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `EconomicsLedgerScreen.tsx` on 2026-12-02 (IMP-568). The screen
 * owns every handler, lock and piece of state; this module renders the same element tree in the
 * same order and keeps the same guards and formatting.
 */
import type { LedgerTabProps } from './ledgerTab/shared';

import { LedgerKpiCards } from './ledgerTab/LedgerKpiCards';
import { LedgerFilterBar } from './ledgerTab/LedgerFilterBar';
import { LedgerTable } from './ledgerTab/LedgerTable';
import { LedgerMargins } from './ledgerTab/LedgerMargins';

export type { LedgerTabProps };

export function LedgerTab(props: LedgerTabProps) {
  const { activeTab } = props;
  return (
    <>
      {activeTab === 'ledger' && (
        <div className="space-y-6">
          <LedgerKpiCards {...props} />
          <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-4">
            <LedgerFilterBar {...props} />
            <LedgerTable {...props} />
          </section>
          <LedgerMargins {...props} />
        </div>
      )}
    </>
  );
}
