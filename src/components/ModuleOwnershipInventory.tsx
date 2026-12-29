/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "This screen" owner inventory card on the Hide Module Helper page. Shows which modules own the elements currently on screen, how many elements each owns, and whether any of them are already hidden.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `ModuleOwnershipInventory` (`@components/ModuleOwnershipInventory`).
 *
 * - Pure read-only inspection card: walks `document.body` once on mount and on explicit Refresh
 *   button click (never polls, never writes to records, `localStorage`, or backups).
 * - `summarizeDomOwnership(root)` groups every descendant element by its nearest
 *   `[data-module-owner]` ancestor, sorts named owners by element count descending, and appends
 *   a final `untagged` row for elements outside any `[data-module-owner]` wrapper.
 * - Hidden owners (`MODULE_STATUS[id] === 'hidden'`) are highlighted in red.
 */

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type {
  AdminHiderHelperProps,
  AdminModuleRegistryProps,
  AdminModuleStatus,
} from '../domain/adminPluginTypes';

interface OwnershipInventoryRow {
  readonly ownerId: string;
  readonly status: AdminModuleStatus | 'untagged';
  readonly count: number;
  readonly percent: number;
}

interface OwnershipInventorySummary {
  readonly totalElements: number;
  readonly rows: readonly OwnershipInventoryRow[];
}

/**
 * Groups all elements under `root` by their nearest `[data-module-owner]` ancestor.
 * Named owners are sorted by count descending (tie-broken alphabetically); `untagged` is always last.
 */
export function summarizeDomOwnership(
  root: ParentNode | null,
  modules?: Pick<AdminModuleRegistryProps, 'isModuleId' | 'effectiveStatusFor'>
): OwnershipInventorySummary {
  if (!root) return { totalElements: 0, rows: [] };

  const counts = new Map<string, number>();
  let totalElements = 0;

  const elements = root.querySelectorAll('*');
  for (let i = 0; i < elements.length; i += 1) {
    const el = elements[i];
    if (
      el.hasAttribute('data-module-pointer-pill') ||
      el.hasAttribute('data-module-badge')
    ) {
      continue;
    }
    totalElements += 1;
    const ownerEl = el.closest('[data-module-owner]');
    const ownerId = ownerEl?.getAttribute('data-module-owner')?.trim() || 'untagged';
    counts.set(ownerId, (counts.get(ownerId) ?? 0) + 1);
  }

  const untaggedCount = counts.get('untagged') ?? 0;
  counts.delete('untagged');

  const toPercent = (count: number) =>
    totalElements === 0 ? 0 : Math.round((count / totalElements) * 100);

  const taggedRows: OwnershipInventoryRow[] = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([ownerId, count]) => ({
      ownerId,
      status:
        modules?.isModuleId(ownerId) === true
          ? modules.effectiveStatusFor(ownerId)
          : 'active',
      count,
      percent: toPercent(count),
    }));

  if (untaggedCount > 0 || taggedRows.length === 0) {
    taggedRows.push({
      ownerId: 'untagged',
      status: 'untagged',
      count: untaggedCount,
      percent: toPercent(untaggedCount),
    });
  }

  return { totalElements, rows: taggedRows };
}

export const HEAVY_SECTION_NODE_THRESHOLD = 150;
const HEAVY_SECTION_HEIGHT_THRESHOLD = 600;

interface HeavySectionRow {
  readonly label: string;
  readonly ownerId: string;
  readonly nodeCount: number;
  readonly heightPx: number;
  readonly reasons: readonly ('high-nodes' | 'tall')[];
}

function readSectionLabel(el: Element, ownerId: string): string {
  const explicit = el.getAttribute('data-module-label')?.trim();
  if (explicit) return explicit;
  const heading = el.querySelector('h1, h2, h3, h4')?.textContent?.trim();
  if (heading) {
    return heading.length > 44 ? `${Array.from(heading).slice(0, 43).join('')}…` : heading;
  }
  return ownerId;
}

function readElementHeightPx(el: Element): number {
  if (typeof (el as HTMLElement).getBoundingClientRect !== 'function') return 0;
  const rect = (el as HTMLElement).getBoundingClientRect();
  if (rect.height > 0) return Math.round(rect.height);
  const firstChild = el.firstElementChild as HTMLElement | null;
  if (firstChild && typeof firstChild.getBoundingClientRect === 'function') {
    return Math.round(firstChild.getBoundingClientRect().height);
  }
  return 0;
}

/**
 * Finds sections or labeled owned panels on the current screen that exceed the node or height
 * threshold so heavy units can be spotted without reading code.
 */
export function summarizeHeavySections(root: ParentNode | null): readonly HeavySectionRow[] {
  if (!root) return [];
  const candidates = root.querySelectorAll('section, [data-module-label]');
  const rows: HeavySectionRow[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < candidates.length; i += 1) {
    const el = candidates[i];
    if (el.closest('[data-module-badge]') || el.closest('[data-module-pointer-pill]')) continue;
    const nodeCount = el.querySelectorAll('*').length;
    const heightPx = readElementHeightPx(el);
    const reasons: ('high-nodes' | 'tall')[] = [];
    if (nodeCount >= HEAVY_SECTION_NODE_THRESHOLD) reasons.push('high-nodes');
    if (heightPx >= HEAVY_SECTION_HEIGHT_THRESHOLD) reasons.push('tall');
    if (reasons.length === 0) continue;

    const ownerEl = el.closest('[data-module-owner]');
    const ownerId = ownerEl?.getAttribute('data-module-owner')?.trim() || 'untagged';
    const label = readSectionLabel(el, ownerId);
    const dedupeKey = `${ownerId}:${label}:${nodeCount}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    rows.push({ label, ownerId, nodeCount, heightPx, reasons });
  }

  return rows.sort((a, b) => b.nodeCount - a.nodeCount || b.heightPx - a.heightPx);
}

export function ModuleOwnershipInventory({
  hiderHelper,
}: {
  hiderHelper: AdminHiderHelperProps;
}) {
  const { modules } = hiderHelper;
  const [summary, setSummary] = useState<OwnershipInventorySummary>(() => ({
    totalElements: 0,
    rows: [],
  }));
  const [heavySections, setHeavySections] = useState<readonly HeavySectionRow[]>([]);

  const refresh = useCallback(() => {
    const root = typeof document !== 'undefined' ? document.body : null;
    setSummary(summarizeDomOwnership(root, modules));
    setHeavySections(summarizeHeavySections(root));
  }, [modules]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <div className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-semibold text-[var(--workspace-ink)]">
            This screen&apos;s module ownership
          </h4>
          <p className="text-[11px] text-[var(--workspace-muted)]">
            {summary.totalElements} elements scanned once on open. Hidden-module panels only exist
            in <span className="font-mono">npm run dev</span> and the audit build — a release build
            stubs them to null.
          </p>
        </div>
        <button
          type="button"
          onClick={refresh}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] sm:min-h-[32px]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      <div
        tabIndex={0}
        aria-label="Screen module ownership inventory"
        className="overflow-x-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)]"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="bg-[var(--workspace-canvas)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
              <th scope="col" className="px-2.5 py-1.5 font-semibold">Owner</th>
              <th scope="col" className="px-2.5 py-1.5 font-semibold">Status</th>
              <th scope="col" className="px-2.5 py-1.5 font-semibold text-right">Elements</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--workspace-border)]">
            {summary.rows.map((row) => {
              const isHidden = row.status === 'hidden';
              return (
                <tr
                  key={row.ownerId}
                  className={
                    isHidden
                      ? 'bg-[var(--workspace-terracotta-tint)] text-[var(--workspace-danger)]'
                      : 'text-[var(--workspace-ink)]'
                  }
                >
                  <td className="px-2.5 py-1.5 font-mono text-[11px] font-semibold">
                    {row.ownerId}
                  </td>
                  <td className="px-2.5 py-1.5 text-[11px]">{row.status}</td>
                  <td className="px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-right">
                    {row.count} ({row.percent}%)
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-2.5 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-[11px] font-semibold text-[var(--workspace-ink)]">
            Heavy / Tall Sections ({heavySections.length})
          </h5>
          <span className="font-mono text-[10px] text-[var(--workspace-muted)]">
            flags ≥ {HEAVY_SECTION_NODE_THRESHOLD} nodes or ≥ {HEAVY_SECTION_HEIGHT_THRESHOLD} px
          </span>
        </div>
        {heavySections.length === 0 ? (
          <p className="text-[11px] text-[var(--workspace-muted)]">
            No heavy or tall sections detected on this screen.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--workspace-border)] text-[11px]">
            {heavySections.map((section) => (
              <li
                key={`${section.ownerId}:${section.label}:${section.nodeCount}`}
                className="flex flex-wrap items-center justify-between gap-2 py-1"
              >
                <span className="font-medium text-[var(--workspace-ink)]">
                  {section.label}{' '}
                  <span className="font-mono text-[10px] text-[var(--workspace-muted)]">
                    ({section.ownerId})
                  </span>
                </span>
                <span className="font-mono text-[10px] tabular-nums text-amber-700 dark:text-amber-300">
                  {section.nodeCount} nodes · {section.heightPx} px
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
