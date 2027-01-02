/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Six compact, thumb-friendly shortcut buttons near the top of the species
 * hub so your everyday screens are one tap away. Tap "Customize" to pick which shortcuts sit here.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Customizable 6-slot thumb bar for WO-26 (`src/components/speciesDashboard/QuickActionThumbBar.tsx`).
 * Filters all actions strictly via `isAppRouteEnabled` and reuses parent `onNavigate` (plus the
 * optional `onToggleHealthWatch` in-page action).
 */
import {
  BarChart3,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  GitFork,
  Heart,
  HeartPulse,
  RotateCcw,
  SlidersHorizontal,
  StickyNote,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ROW_BETWEEN_CLASS } from './dashboardClasses';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  ALL_DASHBOARD_QUICK_ACTIONS,
  DEFAULT_QUICK_ACTION_IDS,
  getDashboardQuickActionDef,
  loadDashboardQuickActionIds,
  resolveDashboardQuickActions,
  saveDashboardQuickActionIds,
  swapQuickActionSlot,
  type DashboardQuickActionId,
} from '../../domain/dashboardQuickActions';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/workspaceRoutes';

const ACTION_ICONS: Readonly<Record<DashboardQuickActionId, LucideIcon>> = {
  bench: ClipboardCheck,
  herd: Users,
  breeding: Heart,
  pedigree: GitFork,
  tasks: CheckSquare,
  memo: StickyNote,
  reports: BarChart3,
  calendar: Calendar,
  healthWatch: HeartPulse,
};

interface QuickActionThumbBarProps {
  onNavigate: (route: WorkspaceRoute) => void;
  onToggleHealthWatch?: () => void;
  healthWatchOpen?: boolean;
}

export function QuickActionThumbBar({
  onNavigate,
  onToggleHealthWatch,
  healthWatchOpen = false,
}: QuickActionThumbBarProps) {
  const baseId = useId();
  const customizeBtnRef = useRef<HTMLButtonElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  const enabledActions = useMemo(
    () =>
      ALL_DASHBOARD_QUICK_ACTIONS.filter((action) =>
        action.routeId ? isAppRouteEnabled(action.routeId) : Boolean(onToggleHealthWatch)
      ),
    [onToggleHealthWatch]
  );
  const enabledIds = useMemo(
    () => enabledActions.map((action) => action.id),
    [enabledActions]
  );

  const [savedIds, setSavedIds] = useState<unknown>(() => loadDashboardQuickActionIds());
  const activeIds = useMemo(
    () => resolveDashboardQuickActions(savedIds, enabledIds),
    [savedIds, enabledIds]
  );

  const [customizing, setCustomizing] = useState(false);
  const [draftIds, setDraftIds] = useState<DashboardQuickActionId[]>([]);
  const [statusMessage, setStatusMessage] = useState('');

  if (activeIds.length === 0) return null;

  const canCustomize = enabledIds.length > 1;

  const returnFocusToCustomize = () => {
    queueMicrotask(() => {
      if (customizeBtnRef.current && customizeBtnRef.current.isConnected) {
        customizeBtnRef.current.focus({ preventScroll: true });
      }
    });
  };

  const handleOpenCustomize = () => {
    setDraftIds(activeIds);
    setCustomizing(true);
    queueMicrotask(() => {
      cancelBtnRef.current?.focus({ preventScroll: true });
    });
  };

  const handleCancel = () => {
    setCustomizing(false);
    setDraftIds([]);
    returnFocusToCustomize();
  };

  const handleSave = () => {
    const resolved = resolveDashboardQuickActions(draftIds, enabledIds);
    const saved = saveDashboardQuickActionIds(resolved);
    setSavedIds(resolved);
    setCustomizing(false);
    setDraftIds([]);
    setStatusMessage(
      saved
        ? 'Quick actions saved.'
        : 'Updated for this session only — device storage is unavailable.'
    );
    returnFocusToCustomize();
  };

  const handleResetDefaults = () => {
    const defaults = resolveDashboardQuickActions(DEFAULT_QUICK_ACTION_IDS, enabledIds);
    setDraftIds(defaults);
    setStatusMessage('Reset preview to default quick actions. Tap Save to keep.');
  };

  const handlePickerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      handleCancel();
    }
  };

  return (
    <section
      className="space-y-2"
      onKeyDown={customizing ? handlePickerKeyDown : undefined}
    >
      <div className={ROW_BETWEEN_CLASS}>
        <span className="text-xs font-semibold uppercase tracking-wide text-[var(--workspace-muted)]">
          Quick Actions
        </span>
        {canCustomize && (
          <button
            ref={customizeBtnRef}
            type="button"
            aria-expanded={customizing}
            onClick={() => (customizing ? handleCancel() : handleOpenCustomize())}
            className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-[var(--workspace-muted)] transition-colors hover:bg-[var(--workspace-subtle)] hover:text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Customize</span>
          </button>
        )}
      </div>

      <nav
        aria-label="Quick actions"
        className={`quick-action-thumb-grid grid gap-2 ${
          activeIds.length === 1
            ? 'grid-cols-1'
            : activeIds.length === 2
              ? 'grid-cols-2'
              : activeIds.length === 3
                ? 'grid-cols-2 sm:grid-cols-3'
                : activeIds.length === 4
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : activeIds.length === 5
                    ? 'grid-cols-2 sm:grid-cols-5'
                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        }`}
      >
        {activeIds.map((actionId) => {
          const def = getDashboardQuickActionDef(actionId);
          const Icon = ACTION_ICONS[actionId];
          const isHealthWatch = actionId === 'healthWatch';
          const isPressed = isHealthWatch && healthWatchOpen;
          return (
            <button
              key={actionId}
              type="button"
              aria-pressed={isHealthWatch ? isPressed : undefined}
              onClick={() => {
                if (isHealthWatch) {
                  onToggleHealthWatch?.();
                } else if (def.routeId) {
                  onNavigate(def.routeId);
                }
              }}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--workspace-ink)] transition-colors hover:border-[var(--workspace-sage)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] ${
                isPressed
                  ? 'border-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)]'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0 text-[var(--workspace-sage)]" aria-hidden="true" />
              <span className="truncate">{def.label}</span>
            </button>
          );
        })}
      </nav>

      {customizing && (
        <div className="space-y-3 rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] p-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {draftIds.map((selectedId, slotIndex) => {
              const selectId = `${baseId}-slot-${slotIndex}`;
              return (
                <div key={selectId} className="space-y-1">
                  <label
                    htmlFor={selectId}
                    className="block text-xs font-semibold text-[var(--workspace-muted)]"
                  >
                    Slot {slotIndex + 1}
                  </label>
                  <select
                    id={selectId}
                    value={selectedId}
                    onChange={(event) => {
                      const nextId = event.target.value as DashboardQuickActionId;
                      setDraftIds((current) => swapQuickActionSlot(current, slotIndex, nextId));
                    }}
                    className="min-h-11 w-full rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 text-sm font-medium text-[var(--workspace-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
                  >
                    {enabledActions.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          <div className={ROW_BETWEEN_CLASS}>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-3 text-xs font-semibold text-[var(--workspace-ink)] transition-colors hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Reset defaults</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={handleCancel}
                className="min-h-11 min-w-11 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] px-4 text-xs font-semibold text-[var(--workspace-ink)] transition-colors hover:bg-[var(--workspace-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="min-h-11 min-w-11 rounded-xl bg-[var(--workspace-sage)] px-4 text-xs font-semibold text-[var(--workspace-on-sage)] transition-colors hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--workspace-sage)] focus-visible:ring-offset-2"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {statusMessage && (
        <p role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
