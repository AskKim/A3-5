/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The lower half of the mileage entry form: rate presets, odometer and deduction preview fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Renders the bottom fields and helpers from the mileage panel hook.
 */
import type { MileageTaxPanelHandle } from './useMileageTaxPanel';
export function MileageEntryFormBottom({ ctx }: { ctx: MileageTaxPanelHandle }) {
  const {
    baseId,
    form,
    setForm,
    formError,
    currencyCode,
    draftPreviewBreakdown,
    shows,
    clientContacts,
    MILEAGE_RATE_PRESETS,
    MILEAGE_TRIP_PURPOSES,
  } = ctx;
  return (
    <>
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
                  formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.') ||
                undefined
              }
              aria-describedby={
                formError === 'Please enter a valid IRS mileage rate in cents per mile.' ||
                formError === 'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.'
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
