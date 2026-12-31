/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The upper half of the mileage entry form: trip date, purpose, route, miles and odometer fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the top fields and odometer helper from the mileage panel hook.
 */
import { Calculator } from 'lucide-react';
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileageEntryFormTop({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const {
    baseId,
    form,
    setForm,
    formError,
    currencyCode,
    draftPreviewBreakdown,
    handleApplyOdometerDelta,
    shows,
    clientContacts,
    MILEAGE_RATE_PRESETS,
    MILEAGE_TRIP_PURPOSES,
  } = ctx;
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label htmlFor={`${baseId}-date`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Trip Date *
          </label>
          <input
            id={`${baseId}-date`}
            type="date"
            required
            value={form.dateIso}
            onChange={(e) => setForm((p) => ({ ...p, dateIso: e.target.value }))}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-purpose`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Business Purpose
          </label>
          <select
            id={`${baseId}-purpose`}
            value={form.purpose}
            onChange={(e) => {
              const nextPurpose = MILEAGE_TRIP_PURPOSES.find((item) => item === e.target.value);
              if (nextPurpose) setForm((p) => ({ ...p, purpose: nextPurpose }));
            }}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            {MILEAGE_TRIP_PURPOSES.map((purpose) => (
              <option key={purpose} value={purpose}>
                {purpose}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${baseId}-vehicle`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Vehicle (Optional)
          </label>
          <input
            id={`${baseId}-vehicle`}
            type="text"
            placeholder="e.g. Farm Truck"
            value={form.vehicleLabel}
            onChange={(e) => setForm((p) => ({ ...p, vehicleLabel: e.target.value }))}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label htmlFor={`${baseId}-origin`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Origin
          </label>
          <input
            id={`${baseId}-origin`}
            type="text"
            placeholder="Home Facility"
            value={form.origin}
            onChange={(e) => setForm((p) => ({ ...p, origin: e.target.value }))}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
        <div>
          <label htmlFor={`${baseId}-destination`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Destination *
          </label>
          <input
            id={`${baseId}-destination`}
            type="text"
            required
            placeholder="County Fairgrounds / Feed Mill"
            value={form.destination}
            onChange={(e) => setForm((p) => ({ ...p, destination: e.target.value }))}
            aria-invalid={
              (formError === 'Please enter a trip destination.' ||
                formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.') ||
              undefined
            }
            aria-describedby={
              formError === 'Please enter a trip destination.' ||
              formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.'
                ? `${baseId}-form-error`
                : undefined
            }
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          />
        </div>
      </div>
      <div className="p-3 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[var(--workspace-ink)]">Odometer &amp; Distance</span>
          <button
            type="button"
            onClick={handleApplyOdometerDelta}
            className="min-h-11 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] px-2.5 py-0.5 text-[11px] font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 sm:min-h-[28px]"
          >
            <Calculator className="w-3 h-3" aria-hidden="true" />
            Use Odometer Delta
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div>
            <label htmlFor={`${baseId}-odo-start`} className="block text-[11px] text-[var(--workspace-muted)] mb-1">
              Odometer Start
            </label>
            <input
              id={`${baseId}-odo-start`}
              type="number"
              step="0.1"
              min="0"
              placeholder="Optional"
              value={form.odometerStart}
              onChange={(e) => setForm((p) => ({ ...p, odometerStart: e.target.value }))}
              aria-invalid={formError === 'Enter a valid starting and higher ending odometer reading.' || undefined}
              aria-describedby={
                formError === 'Enter a valid starting and higher ending odometer reading.'
                  ? `${baseId}-form-error`
                  : undefined
              }
              className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-odo-end`} className="block text-[11px] text-[var(--workspace-muted)] mb-1">
              Odometer End
            </label>
            <input
              id={`${baseId}-odo-end`}
              type="number"
              step="0.1"
              min="0"
              placeholder="Optional"
              value={form.odometerEnd}
              onChange={(e) => setForm((p) => ({ ...p, odometerEnd: e.target.value }))}
              aria-invalid={formError === 'Enter a valid starting and higher ending odometer reading.' || undefined}
              aria-describedby={
                formError === 'Enter a valid starting and higher ending odometer reading.'
                  ? `${baseId}-form-error`
                  : undefined
              }
              className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-miles`} className="block text-[11px] text-[var(--workspace-muted)] mb-1">
              Total Miles Driven *
            </label>
            <input
              id={`${baseId}-miles`}
              type="number"
              step="0.1"
              min="0.1"
              required
              placeholder="0.0"
              value={form.miles}
              onChange={(e) => setForm((p) => ({ ...p, miles: e.target.value }))}
              aria-invalid={
                (formError === 'Please enter miles driven greater than 0.' ||
                  formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.') ||
                undefined
              }
              aria-describedby={
                formError === 'Please enter miles driven greater than 0.' ||
                formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.'
                  ? `${baseId}-form-error`
                  : undefined
              }
              className="w-full min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] font-mono font-semibold"
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.roundTrip}
              onChange={(e) => setForm((p) => ({ ...p, roundTrip: e.target.checked }))}
            />
            <span>Round-trip route</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.taxDeductible}
              onChange={(e) => setForm((p) => ({ ...p, taxDeductible: e.target.checked }))}
            />
            <span>Eligible IRS tax-deductible travel</span>
          </label>
        </div>
      </div>
    </>
  );
}
