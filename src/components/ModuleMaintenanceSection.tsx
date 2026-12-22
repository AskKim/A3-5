/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The module maintenance list on the Hide Module Helper page. Every module in this build, whether it is on or off, the switch that prints module ids on screen, and one copyable block that is the edit which hides a module.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Module maintenance contents (`@components/ModuleMaintenanceSection`). The Hide Module Helper page
 * owns the heading around this list; this component renders only the list, its filters and the copy
 * block, so the page can use the body without repeating a title.
 *
 * It is deliberately read-only: the switch is one word in `MODULE_STATUS`
 * (`@app/moduleHiderIds`), reviewed as code at release time, so this
 * section emits that edit as a copyable block instead of writing it.
 *
 * - The table is built from the registry itself (`FRAMEWORK_MODULE_IDS` then `CONTENT_MODULE_IDS`),
 *   so a module added to either list appears here without a second edit, and its status is the live
 *   `MODULE_STATUS` value.
 * - Its bracket column uses the same four brackets the chart above draws — Framework, Travels with
 *   Admin, Content and Not hideable — so the list says, on the row itself, whether a switch travels
 *   with Admin's or does nothing at all. The bracket is derived (`moduleBracketFor`) from the same
 *   `MODULE_OWNERS` and `ADMIN_MODULE_REFERENCE` copy the chart reads, so the two halves cannot
 *   disagree about a module.
 * - The active/hidden filter narrows the table in place and keeps the counts above it on the whole
 *   registry.
 * - "Show Module Badges" drives `@components/ModuleBadgeInspector`, which draws the exact module id
 *   on each screen and hideable panel. It is off by default and remembered on this device only.
 * - The copyable helper restates `MODULE_STATUS` exactly as the source spells it, so the owner can
 *   paste it back and flip one word. `buildModuleStatusSnippet` is exported so the suite can prove
 *   the block it copies is the registry it read.
 */

import { useCallback, useMemo, useState } from 'react';
import { Copy, Eye } from 'lucide-react';
import {
  clearSandboxModuleOverrides,
  CONTENT_MODULE_IDS,
  FRAMEWORK_MODULE_IDS,
  MODULE_OWNERS,
  MODULE_STATUS,
  setSandboxModuleOverride,
  type AppModuleId,
  type AppModuleStatus,
} from '../app/moduleHiderIds';
import {
  useHighlightHeavyPanels,
  useModuleBadgeEnabled,
  usePreviewHiddenPanels,
  useSandboxModuleOverrides,
} from './ModuleBadgeInspector';
import { ModuleOwnershipInventory } from './ModuleOwnershipInventory';
import { ADMIN_MODULE_REFERENCE, type ModuleHideEffect } from '../app/adminModuleReference';

const CARD_CLASS =
  'rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-4 sm:p-5';
const BADGE_CLASS =
  'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap';

/**
 * The reference's four brackets, in the table's own vocabulary: the chart's Framework and Content
 * groups, the Admin-tied group and the group whose switch changes nothing.
 */
export type ModuleBracket = 'framework' | 'admin' | 'content' | 'not-hideable';

export const MODULE_BRACKET_LABELS: Readonly<Record<ModuleBracket, string>> = Object.freeze({
  framework: 'Framework',
  admin: 'Travels with Admin',
  content: 'Content',
  'not-hideable': 'Not hideable',
});

/**
 * The bracket a row belongs to, by the chart's own rule: a switch that reads nowhere is not
 * hideable; a framework module owned by Admin travels with the Admin switch; everything else is
 * its registry category.
 */
export function moduleBracketFor(
  category: 'framework' | 'content',
  owner: AppModuleId | undefined,
  hideEffect: ModuleHideEffect
): ModuleBracket {
  if (hideEffect === 'none') return 'not-hideable';
  if (category === 'framework' && owner === 'admin') return 'admin';
  return category;
}

/** One registry row as the section renders it. */
export interface ModuleMaintenanceRow {
  readonly id: AppModuleId;
  readonly category: 'framework' | 'content';
  /** The live switch word from `MODULE_STATUS`. */
  readonly status: AppModuleStatus;
  /** The module whose switch also takes this one, when it follows an owner. */
  readonly owner: AppModuleId | undefined;
  /** Which of the reference's four brackets the row is charted under. */
  readonly bracket: ModuleBracket;
}

export type ModuleStatusFilter = 'all' | AppModuleStatus;

/** Every registered module, framework first, in registry order. */
export function buildModuleStatusRows(): readonly ModuleMaintenanceRow[] {
  const toRow =
    (category: 'framework' | 'content') =>
    (id: AppModuleId): ModuleMaintenanceRow => {
      const owner = MODULE_OWNERS[id];
      return {
        id,
        category,
        status: MODULE_STATUS[id],
        owner,
        bracket: moduleBracketFor(category, owner, ADMIN_MODULE_REFERENCE[id].hideEffect),
      };
    };
  // Framework before content, and alphabetical by id inside each group, so a long list is found by
  // reading rather than remembered order. The reference chart sorts by title instead; this table is
  // the release-time checklist, where ids are what is scanned and flipped.
  const framework = [...FRAMEWORK_MODULE_IDS].sort().map(toRow('framework'));
  const content = [...CONTENT_MODULE_IDS].sort().map(toRow('content'));
  return [...framework, ...content];
}

/** A key as `MODULE_STATUS` writes it: bare when it is an identifier, quoted when it is not. */
function moduleStatusKey(id: string): string {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(id) ? id : `'${id}'`;
}

/**
 * The copyable `MODULE_STATUS` block, spelled exactly as `@app/moduleHiderIds` spells it.
 *
 * The owner pastes it over the existing record and flips one word; nothing here writes.
 */
export function buildModuleStatusSnippet(
  rows: readonly ModuleMaintenanceRow[] = buildModuleStatusRows()
): string {
  return [
    '// src/app/moduleHiderIds.ts — paste over MODULE_STATUS, then flip one word to hide a module.',
    'export const MODULE_STATUS: Readonly<Record<AppModuleId, AppModuleStatus>> = Object.freeze({',
    ...rows.map((row) => `  ${moduleStatusKey(row.id)}: '${row.status}',`),
    '});',
  ].join('\n');
}

/** Writes the block to the clipboard; `false` when the host blocks or lacks the API. */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Capability probe: a blocked clipboard answers `false`, and the caller shows the by-hand path.
    return false;
  }
}

function StatusBadge({ status }: { status: AppModuleStatus }) {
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

export function ModuleMaintenanceSection() {
  const [badgesEnabled, setBadgesEnabled] = useModuleBadgeEnabled();
  const [previewHidden, setPreviewHidden] = usePreviewHiddenPanels();
  const [highlightHeavy, setHighlightHeavy] = useHighlightHeavyPanels();
  const sandboxOverrides = useSandboxModuleOverrides();
  const [filter, setFilter] = useState<ModuleStatusFilter>('all');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const baseRows = useMemo(() => buildModuleStatusRows(), []);
  const rows = useMemo(
    () =>
      baseRows.map((row) => ({
        ...row,
        status: sandboxOverrides[row.id] ?? row.status,
        isOverridden: sandboxOverrides[row.id] !== undefined,
      })),
    [baseRows, sandboxOverrides]
  );
  const overrideCount = Object.keys(sandboxOverrides).length;
  const activeCount = rows.filter((row) => row.status === 'active').length;
  const hiddenCount = rows.length - activeCount;
  const visibleRows = useMemo(
    () => (filter === 'all' ? rows : rows.filter((row) => row.status === filter)),
    [filter, rows]
  );
  const snippet = useMemo(() => buildModuleStatusSnippet(rows), [rows]);

  const handleCopy = useCallback(async () => {
    const copied = await copyTextToClipboard(snippet);
    setCopyState(copied ? 'copied' : 'failed');
  }, [snippet]);

  const filters: readonly { id: ModuleStatusFilter; label: string }[] = [
    { id: 'all', label: `All ${rows.length}` },
    { id: 'active', label: `Active ${activeCount}` },
    { id: 'hidden', label: `Hidden ${hiddenCount}` },
  ];

  return (
    <div className={`${CARD_CLASS} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--workspace-ink)]">
            <input
              type="checkbox"
              checked={badgesEnabled}
              onChange={(event) => setBadgesEnabled(event.target.checked)}
              className="h-4 w-4 accent-[var(--workspace-sage)]"
            />
            <Eye className="h-4 w-4 text-[var(--workspace-sage)]" aria-hidden="true" />
            <span>Show Module Badges</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--workspace-ink)]">
            <input
              type="checkbox"
              checked={previewHidden}
              onChange={(event) => setPreviewHidden(event.target.checked)}
              className="h-4 w-4 accent-[var(--workspace-terracotta)]"
            />
            <span>Preview hidden panels (dev/audit)</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--workspace-ink)]">
            <input
              type="checkbox"
              checked={highlightHeavy}
              onChange={(event) => setHighlightHeavy(event.target.checked)}
              className="h-4 w-4 accent-amber-600"
            />
            <span>Highlight heavy sections</span>
          </label>
        </div>
        <p className="font-mono text-[11px] tabular-nums text-[var(--workspace-muted)]">
          {rows.length} modules · {activeCount} active · {hiddenCount} hidden
        </p>
      </div>
      <p className="text-[11px] leading-relaxed text-[var(--workspace-muted)]">
        {badgesEnabled
          ? 'On: each screen and hideable panel prints its exact module id in the corner. Saved on this device only.'
          : 'Off by default. Turning it on prints the exact module id in the corner of each screen and hideable panel.'}
      </p>

      {overrideCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
          <span className="font-medium text-amber-900 dark:text-amber-200">
            Sandbox preview active ({overrideCount} override{overrideCount === 1 ? '' : 's'}) — local
            to this browser only; source code is unchanged.
          </span>
          <button
            type="button"
            onClick={() => clearSandboxModuleOverrides()}
            className="min-h-[32px] rounded-lg border border-amber-600/40 bg-[var(--workspace-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
          >
            Reset Sandbox Overrides
          </button>
        </div>
      ) : null}

      <ModuleOwnershipInventory />

      <div
        role="group"
        aria-label="Filter modules by status"
        className="flex flex-wrap items-center gap-2"
      >
        {filters.map((entry) => (
          <button
            key={entry.id}
            type="button"
            aria-pressed={filter === entry.id}
            onClick={() => setFilter(entry.id)}
            className={`min-h-[36px] px-3 py-1 rounded-xl border text-xs font-semibold inline-flex items-center ${
              filter === entry.id
                ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] text-[var(--workspace-ink)]'
                : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[var(--workspace-muted)] hover:bg-[var(--workspace-subtle)]'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div className="hider-table-wrap overflow-x-auto rounded-2xl border border-[var(--workspace-border)]">
        <table className="hider-maint-table w-full border-collapse text-left align-top">
          <caption className="sr-only">
            Every module in this build, framework first, with its reference bracket and live active
            or hidden status
          </caption>
          <thead>
            <tr className="bg-[var(--workspace-canvas)] text-[10px] uppercase tracking-wider text-[var(--workspace-muted)]">
              <th scope="col" className="px-3 py-2 font-semibold">
                Module
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Bracket
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Status
              </th>
              <th scope="col" className="px-3 py-2 font-semibold">
                Follows
              </th>
              <th scope="col" className="px-3 py-2 font-semibold text-right">
                Sandbox
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const isLocked = row.id === 'hider-helper' || row.id === 'hide-module';
              const nextStatus: AppModuleStatus = row.status === 'active' ? 'hidden' : 'active';
              return (
                <tr key={row.id} className="border-t border-[var(--workspace-border)]">
                  <th scope="row" data-label="Module" className="px-3 py-2 font-mono text-[11px] font-semibold">
                    {row.id}
                  </th>
                  <td data-label="Bracket" className="px-3 py-2 text-[11px] text-[var(--workspace-muted)]">
                    {MODULE_BRACKET_LABELS[row.bracket]}
                  </td>
                  <td data-label="Status" className="px-3 py-2">
                    <span className="inline-flex items-center gap-1.5">
                      <StatusBadge status={row.status} />
                      {row.isOverridden ? (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800 dark:text-amber-300">
                          sandbox
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td data-label="Follows" className="px-3 py-2 font-mono text-[11px] text-[var(--workspace-muted)]">
                    {row.owner ?? '—'}
                  </td>
                  <td data-label="Sandbox" className="px-3 py-2 text-right">
                    {isLocked ? (
                      <span className="text-[10px] text-[var(--workspace-muted)]">locked</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSandboxModuleOverride(row.id, nextStatus)}
                        aria-label={`Sandbox toggle ${row.id} to ${nextStatus}`}
                        className="min-h-[36px] rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-2.5 py-1 text-[10px] font-semibold text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)]"
                      >
                        {row.status === 'active' ? 'Test Hide' : 'Test Show'}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {visibleRows.length === 0 ? (
        <p className="text-[11px] text-[var(--workspace-muted)]">
          No module is {filter} in this build.
        </p>
      ) : null}

      <div className="space-y-2 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-[var(--workspace-ink)]">
            MODULE_STATUS — copy and flip one word
          </h3>
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{copyState === 'copied' ? 'Copied' : 'Copy MODULE_STATUS'}</span>
          </button>
        </div>
        <pre
          role="region"
          tabIndex={0}
          aria-label="MODULE_STATUS snippet, scrolls sideways"
          className="overflow-x-auto rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 font-mono text-[10px] leading-relaxed text-[var(--workspace-ink)]"
        >
          {snippet}
        </pre>
        <p role="status" aria-live="polite" className="text-[11px] text-[var(--workspace-muted)]">
          {copyState === 'copied'
            ? 'Copied — paste over MODULE_STATUS and set anything unfinished to hidden.'
            : copyState === 'failed'
            ? 'Copy blocked on this device — select the block above and copy it by hand.'
            : 'Paste the block over MODULE_STATUS in src/app/moduleHiderIds.ts.'}
        </p>
      </div>
    </div>
  );
}
