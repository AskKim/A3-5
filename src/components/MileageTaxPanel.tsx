/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Mileage & Tax panel inside the ledger: toolbar, summary cards, purpose breakdown, trip ledger and the entry modal.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Composes the `mileageTax/` parts over `useMileageTaxPanel` and opens `PrintPreviewModal` for the annual report.
 */
import { useEffect, useState } from 'react';
import { SLUG_NON_ALNUM_PATTERN } from '../domain/inputSanitization';
import { loadFavoriteTrips, favoriteTripToMileageDraft, type FavoriteTrip } from '../domain/favoriteTrips';
import { LazyPrintPreviewModal } from './LazyPrintPreviewModal';
import { useMileageTaxPanel } from './mileageTax/useMileageTaxPanel';
import { MileageToolbar } from './mileageTax/MileageToolbar';
import { MileageKpiCards } from './mileageTax/MileageKpiCards';
import { MileagePurposeBreakdown } from './mileageTax/MileagePurposeBreakdown';
import { MileageTripList } from './mileageTax/MileageTripList';
import { MileageEntryModal } from './mileageTax/MileageEntryModal';
import type { MileageTaxPanelProps } from './mileageTax/shared';
export function MileageTaxPanel(props: MileageTaxPanelProps) {
  const ctx = useMileageTaxPanel(props);
  const [favoriteTrips, setFavoriteTrips] = useState<FavoriteTrip[]>([]);
  const [selectedFavoriteId, setSelectedFavoriteId] = useState<string>('');
  const [favoriteStatus, setFavoriteStatus] = useState<string>('');
  useEffect(() => {
    setFavoriteTrips(loadFavoriteTrips(ctx.speciesProfile.name));
  }, [ctx.speciesProfile.name, ctx.mileageLogs]);
  const applyFavoriteTrip = () => {
    const trip = favoriteTrips.find((t) => t.id === selectedFavoriteId);
    if (!trip) {
      setFavoriteStatus('Choose a favorite trip to apply.');
      return;
    }
    const draft = favoriteTripToMileageDraft(trip) as Record<string, unknown>;
    ctx.setForm((prev) => ({
      ...prev,
      origin: String(draft.origin ?? prev.origin),
      destination: String(draft.destination ?? prev.destination),
      miles: draft.miles ? String(draft.miles) : prev.miles,
      vehicleLabel: String(draft.vehicleLabel ?? prev.vehicleLabel),
      purpose: (draft.purpose as typeof prev.purpose) ?? prev.purpose,
    }));
    ctx.setModalOpen(true);
    setFavoriteStatus(`Applied favorite trip "${trip.label}".`);
  };
  return (
    <div className="space-y-6">
      <section className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-4 sm:p-5 space-y-3">
        <h2 className="font-display text-base font-semibold">Favorite trips</h2>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${ctx.baseId}-favorite-trip`} className="text-xs font-medium text-[var(--workspace-muted)]">
              Saved trip preset
            </label>
            <select
              id={`${ctx.baseId}-favorite-trip`}
              value={selectedFavoriteId}
              onChange={(e) => setSelectedFavoriteId(e.target.value)}
              className="min-h-11 px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm min-w-0"
            >
              <option value="">Select a favorite trip</option>
              {favoriteTrips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={applyFavoriteTrip}
            className="min-h-11 px-4 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-sm font-semibold hover:opacity-95"
          >
            Apply to new trip
          </button>
        </div>
        <p role="status" aria-live="polite" className="text-sm text-[var(--workspace-muted)]">
          {favoriteStatus || (favoriteTrips.length === 0 ? 'No favorite trips saved yet.' : `${favoriteTrips.length} favorite trip(s) available.`)}
        </p>
      </section>
      <MileageToolbar ctx={ctx} />
      <MileageKpiCards ctx={ctx} />
      <MileagePurposeBreakdown ctx={ctx} />
      <MileageTripList ctx={ctx} />
      {ctx.modalOpen && <MileageEntryModal ctx={ctx} />}
      {ctx.printOpen && (
        <LazyPrintPreviewModal
          title={`${ctx.speciesProfile.name} Annual Mileage & Tax Report (${
            ctx.yearFilter === 'all' ? 'All Years' : ctx.yearFilter
          })`}
          htmlContent={ctx.reportHtml}
          filename={`${ctx.speciesProfile.name
            .toLowerCase()
            .replace(SLUG_NON_ALNUM_PATTERN, '-')}-mileage-tax-${ctx.yearFilter}.html`}
          onClose={() => ctx.setPrintOpen(false)}
        />
      )}
    </div>
  );
}
