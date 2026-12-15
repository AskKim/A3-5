/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The "Add Location" card in Cages & Pens — label, capacity, section, type,
 * and the optional feedlot / maintenance section — with its Cancel and Save buttons.
 * PART 2 — FOR AI / DEVELOPERS: IMP-499, moved verbatim out of `SpeciesDashboardScreen`.
 * Field state, the advanced-section open flag and `submitCage` all stay in the screen and arrive as
 * values, setters, `onToggleAdvanced` and `onSubmit`, so the form cannot reset an open section or
 * lose a typed field.
 */

import type { FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { HOUSING_UNIT_TYPES, type HousingUnitType } from '../../domain/models';
import { isAppRouteEnabled } from '../../app/ModuleHider';

export interface CagesNewCageFormProps {
  cageLabel: string;
  cageCapacity: string;
  cageSection: string;
  cageUnitType: HousingUnitType | '';
  showCageAdvancedFields: boolean;
  cageFeedLotName: string;
  cageDailyRationNote: string;
  cageFeedStockRemaining: string;
  cageFeedStockUnit: string;
  cageFeedLowThreshold: string;
  cageMaintLabel: string;
  cageMaintIntervalDays: string;
  setCageLabel: (value: string) => void;
  setCageCapacity: (value: string) => void;
  setCageSection: (value: string) => void;
  setCageUnitType: (value: HousingUnitType | '') => void;
  setCageFeedLotName: (value: string) => void;
  setCageDailyRationNote: (value: string) => void;
  setCageFeedStockRemaining: (value: string) => void;
  setCageFeedStockUnit: (value: string) => void;
  setCageFeedLowThreshold: (value: string) => void;
  setCageMaintLabel: (value: string) => void;
  setCageMaintIntervalDays: (value: string) => void;
  onToggleAdvanced: () => void;
  cageSubmitLock: { isSubmitting: boolean };
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}

export function CagesNewCageForm({
  cageLabel,
  cageCapacity,
  cageSection,
  cageUnitType,
  showCageAdvancedFields,
  cageFeedLotName,
  cageDailyRationNote,
  cageFeedStockRemaining,
  cageFeedStockUnit,
  cageFeedLowThreshold,
  cageMaintLabel,
  cageMaintIntervalDays,
  setCageLabel,
  setCageCapacity,
  setCageSection,
  setCageUnitType,
  setCageFeedLotName,
  setCageDailyRationNote,
  setCageFeedStockRemaining,
  setCageFeedStockUnit,
  setCageFeedLowThreshold,
  setCageMaintLabel,
  setCageMaintIntervalDays,
  onToggleAdvanced,
  cageSubmitLock,
  onSubmit,
  onCancel,
}: CagesNewCageFormProps) {
  const feedEnabled = isAppRouteEnabled('feed');
  return (
    <form
      onSubmit={onSubmit}
      className="border-t border-b border-[var(--workspace-border)] py-3 space-y-2.5"
    >
      <div className="grid grid-cols-3 gap-2">
        <input
          type="text"
          required
          aria-label="Cage or pen label"
          placeholder="Label (Hutch R-09)"
          value={cageLabel}
          onChange={(e) => setCageLabel(e.target.value)}
          className="col-span-2 min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
        />
        <input
          type="number"
          min={1}
          max={999}
          value={cageCapacity}
          onChange={(e) => setCageCapacity(e.target.value)}
          aria-label="Cage capacity"
          className="min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          aria-label="Row or section"
          placeholder="Row / Section (e.g., Row A, North Pasture)"
          value={cageSection}
          onChange={(e) => setCageSection(e.target.value)}
          className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        />
        <select
          aria-label="Housing unit type"
          value={cageUnitType}
          onChange={(e) => setCageUnitType(e.target.value as HousingUnitType | '')}
          className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
        >
          <option value="">Unit Type (Auto-detect)</option>
          {HOUSING_UNIT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={onToggleAdvanced}
        className="text-[11px] font-medium text-[var(--workspace-sage)] hover:underline"
      >
        {feedEnabled
          ? showCageAdvancedFields
            ? 'Hide Feedlot Inventory & Maintenance Schedule'
            : '+ Link Feedlot Inventory & Recurring Maintenance (Optional)'
          : showCageAdvancedFields
            ? 'Hide Recurring Maintenance Schedule'
            : '+ Recurring Maintenance (Optional)'}
      </button>
      {showCageAdvancedFields && (
        <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
          {feedEnabled && (
            <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              aria-label="Feedlot or feed bin name"
              placeholder="Feedlot / Bin (e.g., 16% Pellet Bin)"
              value={cageFeedLotName}
              onChange={(e) => setCageFeedLotName(e.target.value)}
              className="sm:col-span-2 min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            />
            <input
              type="text"
              aria-label="Daily ration note"
              placeholder="Daily ration (e.g., 4 oz/head)"
              value={cageDailyRationNote}
              onChange={(e) => setCageDailyRationNote(e.target.value)}
              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="number"
              min={0}
              step="0.5"
              aria-label="Feed stock remaining"
              placeholder="Stock qty"
              value={cageFeedStockRemaining}
              onChange={(e) => setCageFeedStockRemaining(e.target.value)}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
            />
            <input
              type="text"
              aria-label="Feed stock unit"
              placeholder="Unit (lbs/bales)"
              value={cageFeedStockUnit}
              onChange={(e) => setCageFeedStockUnit(e.target.value)}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            />
            <input
              type="number"
              min={0}
              step="0.5"
              aria-label="Low feed warning threshold"
              placeholder="Low alert at"
              value={cageFeedLowThreshold}
              onChange={(e) => setCageFeedLowThreshold(e.target.value)}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
            />
          </div>
            </>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              aria-label="Recurring maintenance task label"
              placeholder="Maintenance task (e.g., Sanitize & bedding)"
              value={cageMaintLabel}
              onChange={(e) => setCageMaintLabel(e.target.value)}
              className="sm:col-span-2 min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
            />
            <input
              type="number"
              min={1}
              max={365}
              aria-label="Maintenance interval in days"
              placeholder="Every N days"
              value={cageMaintIntervalDays}
              onChange={(e) => setCageMaintIntervalDays(e.target.value)}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
            />
          </div>
        </div>
      )}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          disabled={cageSubmitLock.isSubmitting}
          onClick={onCancel}
          className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] text-xs disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={cageSubmitLock.isSubmitting}
          aria-busy={cageSubmitLock.isSubmitting}
          className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-65"
        >
          {cageSubmitLock.isSubmitting && (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          )}
          {cageSubmitLock.isSubmitting ? 'Saving...' : 'Save Location'}
        </button>
      </div>
    </form>
  );
}
