/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { Calculator } from 'lucide-react';
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';

export function MileageEntryForm({ ctx }: { ctx: MileageTaxPanelHandle }) {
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
            onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value as any }))}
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
                formError === 'Unable to validate trip entry.') ||
              undefined
            }
            aria-describedby={
              formError === 'Please enter a trip destination.' ||
              formError === 'Unable to validate trip entry.'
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
                  formError === 'Unable to validate trip entry.') ||
                undefined
              }
              aria-describedby={
                formError === 'Please enter miles driven greater than 0.' ||
                formError === 'Unable to validate trip entry.'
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

      <div className="space-y-2 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {MILEAGE_RATE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() =>
                setForm((p) => ({
                  ...p,
                  rateCentsPerMile: String(preset.rateCentsPerMile),
                }))
              }
              className={`min-h-[28px] px-2.5 py-1 rounded-lg border text-[11px] font-medium ${
                Number.parseInt(form.rateCentsPerMile, 10) === preset.rateCentsPerMile
                  ? 'bg-[var(--workspace-sage-tint)] border-[var(--workspace-sage)] text-[var(--workspace-ink)] font-semibold'
                  : 'border-[var(--workspace-border)] bg-[var(--workspace-canvas)] hover:bg-[var(--workspace-subtle)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={`${baseId}-rate`} className="block font-medium text-[var(--workspace-muted)] mb-1">
              Rate (cents per mile)
            </label>
            <input
              id={`${baseId}-rate`}
              type="number"
              min="0"
              step="1"
              value={form.rateCentsPerMile}
              onChange={(e) => setForm((p) => ({ ...p, rateCentsPerMile: e.target.value }))}
              aria-invalid={
                (formError === 'Please enter a valid IRS mileage rate in cents per mile.' ||
                  formError === 'Unable to validate trip entry.') ||
                undefined
              }
              aria-describedby={
                formError === 'Please enter a valid IRS mileage rate in cents per mile.' ||
                formError === 'Unable to validate trip entry.'
                  ? `${baseId}-form-error`
                  : undefined
              }
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          </div>
          <div>
            <label htmlFor={`${baseId}-tolls`} className="block font-medium text-[var(--workspace-muted)] mb-1">
              Parking &amp; Tolls ({currencyCode})
            </label>
            <input
              id={`${baseId}-tolls`}
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={form.parkingAndTolls}
              onChange={(e) => setForm((p) => ({ ...p, parkingAndTolls: e.target.value }))}
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <label htmlFor={`${baseId}-show`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Linked Show (Optional)
          </label>
          <select
            id={`${baseId}-show`}
            value={form.linkedShowId}
            onChange={(e) => setForm((p) => ({ ...p, linkedShowId: e.target.value }))}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {shows.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({ctx.formatReadableDate(s.eventDateIso)})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${baseId}-client`} className="block font-medium text-[var(--workspace-muted)] mb-1">
            Linked Client (Optional)
          </label>
          <select
            id={`${baseId}-client`}
            value={form.linkedClientId}
            onChange={(e) => setForm((p) => ({ ...p, linkedClientId: e.target.value }))}
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]"
          >
            <option value="">None</option>
            {clientContacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor={`${baseId}-notes`} className="block text-xs font-medium text-[var(--workspace-muted)] mb-1">
          Notes
        </label>
        <textarea
          id={`${baseId}-notes`}
          rows={2}
          placeholder="Reason for travel, toll receipt note, or trailer load summary..."
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          className="w-full p-2.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs resize-y"
        />
      </div>

      <div className="p-3 rounded-xl bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/50 flex items-center justify-between gap-2 text-xs">
        <span className="privacy-sensitive font-medium text-[var(--workspace-ink)]">
          Calculated Deduction ({draftPreviewBreakdown.miles.toFixed(1)} mi ×{' '}
          {ctx.formatCurrencyCents(draftPreviewBreakdown.rateCentsPerMile, currencyCode)} + tolls)
        </span>
        <span className="privacy-sensitive font-mono font-bold text-sm text-[var(--workspace-sage)]">
          {ctx.formatCurrencyCents(draftPreviewBreakdown.deductibleCents, currencyCode)}
        </span>
      </div>
    </>
  );
}
