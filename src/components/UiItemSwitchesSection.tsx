/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The one-off UI item switches list on the Hide Module Helper page. Shows
 * every tracked module-less UI item, where it lives, what it does, whether it is active or hidden,
 * and a copyable block for flipping one.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `UiItemSwitchesSection` (`@components/UiItemSwitchesSection`). Read-only view of
 * `UI_ITEM_SWITCHES` in `src/app/uiItemSwitches.ts` (or a passed-in map for testing).
 */

import { useMemo, useState } from 'react';
import { ClipboardCopy } from 'lucide-react';
import {
  buildUiItemSwitchesSnippet,
  listUiItemSwitches,
  summarizeUiItemSwitches,
  UI_ITEM_SWITCHES,
  type UiItemSwitchSpec,
  type UiItemSwitchStatus,
} from '../app/uiItemSwitches';
import { copyTextToClipboard } from './ModuleMaintenanceSection';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

export type UiItemStatusFilter = 'all' | UiItemSwitchStatus;

function StatusBadge({ status }: { status: UiItemSwitchStatus }) {
  return status === 'hidden' ? (
    <span
      className={`${BADGE_CLASS} border-[var(--workspace-danger)] bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]`}
    >
      Hidden
    </span>
  ) : (
    <span className={`${BADGE_CLASS} border-[var(--workspace-border)] text-[var(--workspace-muted)]`}>
      Active
    </span>
  );
}

export function UiItemSwitchesSection({
  switches = UI_ITEM_SWITCHES,
}: {
  switches?: Readonly<Record<string, UiItemSwitchSpec>>;
} = {}) {
  const [filter, setFilter] = useState<UiItemStatusFilter>('all');
  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied' | 'manual'>('idle');

  const rows = useMemo(() => listUiItemSwitches(switches), [switches]);
  const counts = useMemo(() => summarizeUiItemSwitches(rows), [rows]);
  const visibleRows = useMemo(
    () => (filter === 'all' ? rows : rows.filter((row) => row.status === filter)),
    [rows, filter]
  );
  const snippet = useMemo(() => buildUiItemSwitchesSnippet(rows), [rows]);

  const handleCopy = async () => {
    const copied = await copyTextToClipboard(snippet);
    setCopyFeedback(copied ? 'copied' : 'manual');
  };

  return (
    <div className="space-y-4">
      <div className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-3`}>
        <div className="space-y-1">
          <p className="text-xs text-[var(--workspace-muted)] max-w-2xl leading-relaxed">
            Small, module-less UI items tracked by id so nothing gets hidden in a random file and
            forgotten. Separate from <span className="font-mono">MODULE_STATUS</span>.
          </p>
          <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
            {counts.total} items · {counts.active} active · {counts.hidden} hidden
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter UI items by status">
          {(
            [
              { id: 'all', label: `All ${counts.total}` },
              { id: 'active', label: `Active ${counts.active}` },
              { id: 'hidden', label: `Hidden ${counts.hidden}` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tab.id)}
                className={`min-h-[34px] px-3 py-1 rounded-xl border text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                    : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className={`${CARD_CLASS} overflow-x-auto p-0 sm:p-0`}>
        <table className="w-full text-left border-collapse text-xs">
          <caption className="sr-only">One-off UI item switches in this build</caption>
          <thead>
            <tr className="border-b border-[var(--workspace-border)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Item ID
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Where
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                What it does
              </th>
              <th scope="col" className="px-3 py-2.5 font-semibold">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)]/70">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-4 text-xs text-[var(--workspace-muted)]">
                  {rows.length === 0
                    ? 'No one-off UI item switches registered yet. Add an entry to UI_ITEM_SWITCHES in src/app/uiItemSwitches.ts when a module-less UI control needs a tracked toggle.'
                    : `No ${filter} UI item switches.`}
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id} className="align-top">
                  <th
                    scope="row"
                    className="px-3 py-2.5 font-mono text-[11px] font-semibold text-[var(--workspace-ink)] whitespace-nowrap"
                  >
                    {row.id}
                  </th>
                  <td className="px-3 py-2.5 text-[11px] text-[var(--workspace-ink)] whitespace-nowrap">
                    {row.where}
                  </td>
                  <td className="px-3 py-2.5 text-[11px] text-[var(--workspace-muted)] leading-relaxed">
                    {row.description}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={`${CARD_CLASS} space-y-2.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-[var(--workspace-ink)]">
              UI_ITEM_SWITCHES — copy and flip one status
            </h3>
            <p className="text-[11px] text-[var(--workspace-muted)]">
              Paste the block over <span className="font-mono">UI_ITEM_SWITCHES</span> in{' '}
              <span className="font-mono">src/app/uiItemSwitches.ts</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ClipboardCopy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Copy UI_ITEM_SWITCHES</span>
          </button>
        </div>
        {copyFeedback !== 'idle' && (
          <p className="text-[11px] text-[var(--workspace-sage)] font-semibold" role="status">
            {copyFeedback === 'copied'
              ? 'Copied — paste over UI_ITEM_SWITCHES in src/app/uiItemSwitches.ts.'
              : 'Clipboard unavailable here — select and copy the block below by hand.'}
          </p>
        )}
        <pre
          role="region"
          tabIndex={0}
          aria-label="UI_ITEM_SWITCHES snippet, scrolls sideways"
          className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 font-mono text-[11px] leading-relaxed text-[var(--workspace-ink)] overflow-x-auto"
        >
          <code>{snippet}</code>
        </pre>
      </div>
    </div>
  );
}
