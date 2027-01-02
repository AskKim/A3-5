/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A short, optional mini tour that sits at the start of Quick Start to
 * highlight the key parts of the app without needing any sample animals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Replaces the sample-gated post-setup Home tour inside `GettingStartedSteps`. Filters feature
 * cards via `isAppRouteEnabled` so hidden modules are never advertised. Persists dismissal under
 * `'pedigree.miniTour.v1'` so refreshes do not replay a finished or skipped tour.
 */
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardCheck, Layers, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState, type ComponentType } from 'react';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';

export const MINI_TOUR_STORAGE_KEY = 'pedigree.miniTour.v1';

interface MiniTourCard {
  id: string;
  title: string;
  body: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  requiresAnyRoute?: readonly WorkspaceRoute[];
}

const ALL_MINI_TOUR_CARDS: readonly MiniTourCard[] = [
  {
    id: 'herd-pedigree',
    title: 'Herd & Pedigree in one place',
    body: 'Keep animal cards, photos, weights, and multi-generation pedigrees right on your device.',
    icon: Layers,
    requiresAnyRoute: ['herd', 'pedigree'],
  },
  {
    id: 'clipboard',
    title: 'Walk the barn with Clipboard',
    body: 'Log weights, trims, and quick notes down a row — one animal after another.',
    icon: ClipboardCheck,
    requiresAnyRoute: ['bench'],
  },
  {
    id: 'breeding-tasks',
    title: 'Breeding dates & daily chores',
    body: 'Record pairings to track due dates, reminders, and your Week Ahead automatically.',
    icon: CalendarDays,
    requiresAnyRoute: ['breeding', 'tasks'],
  },
  {
    id: 'offline-local',
    title: 'Private, offline & easy to back up',
    body: 'No account or cloud required. Export a Complete Backup (.ZIP) anytime from Import / Export.',
    icon: ShieldCheck,
  },
];

export function readMiniTourDismissed(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MINI_TOUR_STORAGE_KEY) === 'dismissed';
  } catch {
    // Blocked or private-mode storage: treat the tour as not dismissed and show it again.
    return false;
  }
}

export function saveMiniTourDismissed(dismissed: boolean): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (dismissed) {
      localStorage.setItem(MINI_TOUR_STORAGE_KEY, 'dismissed');
    } else {
      localStorage.removeItem(MINI_TOUR_STORAGE_KEY);
    }
  } catch {
    // Blocked or full storage: keep tour state in memory only.
  }
}

interface GettingStartedMiniTourProps {
  isRouteEnabled: (route: WorkspaceRoute) => boolean;
  onFinishTour: () => void;
}

export function GettingStartedMiniTour({
  isRouteEnabled,
  onFinishTour,
}: GettingStartedMiniTourProps) {
  const cards = useMemo(
    () =>
      ALL_MINI_TOUR_CARDS.filter(
        (card) => !card.requiresAnyRoute || card.requiresAnyRoute.some((route) => isRouteEnabled(route))
      ),
    [isRouteEnabled]
  );
  const [index, setIndex] = useState(0);

  if (cards.length === 0) return null;

  const safeIndex = Math.min(Math.max(0, index), cards.length - 1);
  const current = cards[safeIndex];
  const Icon = current.icon;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === cards.length - 1;

  const handleClose = () => {
    saveMiniTourDismissed(true);
    onFinishTour();
  };

  return (
    <div
      role="region"
      aria-label="Quick tour"
      className="bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 rounded-2xl p-4 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--workspace-sage)]">
            Mini tour · {safeIndex + 1} of {cards.length}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <span className="w-8 h-8 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] flex items-center justify-center shrink-0">
              <Icon className="w-4 h-4 text-[var(--workspace-sage)]" aria-hidden={true} />
            </span>
            <h2 className="font-display text-lg font-semibold text-[var(--workspace-ink)] min-w-0">
              {current.title}
            </h2>
          </div>
          <p className="text-sm text-[var(--workspace-ink)] leading-relaxed pt-1">
            {current.body}
          </p>
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label="Skip tour"
          className="min-h-11 min-w-11 px-2.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] inline-flex items-center justify-center gap-1 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span className="max-sm:sr-only">Skip tour</span>
        </button>
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {`Tour card ${safeIndex + 1} of ${cards.length}: ${current.title}`}
      </p>

      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {cards.map((card, i) => (
            <span
              key={card.id}
              className={`h-1.5 rounded-full transition-all ${
                i === safeIndex
                  ? 'w-5 bg-[var(--workspace-sage)]'
                  : 'w-1.5 bg-[var(--workspace-border)]'
              }`}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isFirst && (
            <button
              type="button"
              onClick={() => setIndex(safeIndex - 1)}
              className="min-h-11 px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
          )}
          {isLast ? (
            <button
              type="button"
              onClick={handleClose}
              className="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              <span>Start setup</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIndex(safeIndex + 1)}
              className="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
