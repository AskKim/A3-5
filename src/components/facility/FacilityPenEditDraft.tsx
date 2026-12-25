/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inline pen editor: label, section, housing type and capacity, then the optional feedlot and maintenance fields.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted from `FacilityPenBoard.tsx` so the pen card and its editor are separate units. This is the board's
 * original inline editor JSX moved verbatim: the same field order, labels, aria-labels, class strings and
 * `setEditDraft({ ...editDraft, field: value })` handlers. Every binding arrives as a prop with its original name.
 */

import { Check } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import { HOUSING_UNIT_TYPES, HousingUnitType } from '../../domain/models';
import type { CageLocation, FeedBatch } from '../../domain/models';
import type { useAsyncKeyedLock } from '@utils/useAsyncSubmitLock';
import { isAppRouteEnabled } from '../../app/ModuleHider';

export interface CageEditDraft {
  label: string;
  section: string;
  capacity: string;
  unitType: HousingUnitType | '';
  feedLotName: string;
  feedStockRemaining: string;
  feedStockUnit: string;
  feedLowThreshold: string;
  dailyRationNote: string;
  maintenanceTaskLabel: string;
  maintenanceIntervalDays: string;
  lastMaintenanceDateIso: string;
  notes: string;
  /** Revision the editor opened on, so a stale save can be refused. */
  _baseRev?: number;
}

export function buildEditDraftFromCage(cage: CageLocation): CageEditDraft {
  return {
    label: cage.label,
    section: cage.section || '',
    capacity: String(Math.max(1, Number(cage.capacity) || 1)),
    unitType: cage.unitType || '',
    feedLotName: cage.feedLotName || '',
    feedStockRemaining:
      cage.feedStockRemaining && cage.feedStockRemaining > 0
        ? String(cage.feedStockRemaining)
        : '',
    feedStockUnit: cage.feedStockUnit || 'lbs',
    feedLowThreshold:
      cage.feedLowThreshold && cage.feedLowThreshold > 0 ? String(cage.feedLowThreshold) : '',
    dailyRationNote: cage.dailyRationNote || '',
    maintenanceTaskLabel: cage.maintenanceTaskLabel || '',
    maintenanceIntervalDays:
      cage.maintenanceIntervalDays && cage.maintenanceIntervalDays > 0
        ? String(cage.maintenanceIntervalDays)
        : '',
    lastMaintenanceDateIso: cage.lastMaintenanceDateIso || '',
    notes: cage.notes || '',
    _baseRev: cage._rev,
  };
}

interface FacilityPenEditDraftProps {
  cage: CageLocation;
  editDraft: CageEditDraft;
  setEditDraft: Dispatch<SetStateAction<CageEditDraft | null>>;
  setEditingCageId: Dispatch<SetStateAction<string | null>>;
  feedBatches: FeedBatch[];
  actionLock: ReturnType<typeof useAsyncKeyedLock>;
  savePenEditedCage: (cage: CageLocation) => Promise<void>;
}

export function FacilityPenEditDraft({
  cage,
  editDraft,
  setEditDraft,
  setEditingCageId,
  feedBatches,
  actionLock,
  savePenEditedCage,
}: FacilityPenEditDraftProps) {
  const feedEnabled = isAppRouteEnabled('feed');
  return (
          <div className="p-2.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10.5px] text-[var(--workspace-muted)]">Label *</span>
                <input
                  type="text"
                  value={editDraft.label}
                  onChange={(e) => setEditDraft({ ...editDraft, label: e.target.value })}
                  placeholder="Hutch R-09"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] text-[var(--workspace-muted)]">Facility Section / Row</span>
                <input
                  type="text"
                  value={editDraft.section}
                  onChange={(e) => setEditDraft({ ...editDraft, section: e.target.value })}
                  placeholder="Row A / North Pasture"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] text-[var(--workspace-muted)]">Housing Type</span>
                <select
                  value={editDraft.unitType}
                  onChange={(e) =>
                    setEditDraft({
                      ...editDraft,
                      unitType: e.target.value as HousingUnitType | '',
                    })
                  }
                  className="w-full min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                >
                  <option value="">Auto-detect</option>
                  {HOUSING_UNIT_TYPES.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[10.5px] text-[var(--workspace-muted)]">Capacity</span>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={editDraft.capacity}
                  onChange={(e) => setEditDraft({ ...editDraft, capacity: e.target.value })}
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
                />
              </label>
            </div>

            {feedEnabled && (
            <div className="pt-1.5 border-t border-[var(--workspace-border)] space-y-2">
              <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                Feedlot Inventory Link (Optional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="min-w-0">
                  <input
                    type="text"
                    aria-label="Feed lot or bin name"
                    list={
                      feedBatches.length > 0 ? `facility-feed-lot-list-${cage.id}` : undefined
                    }
                    value={editDraft.feedLotName}
                    onChange={(e) => setEditDraft({ ...editDraft, feedLotName: e.target.value })}
                    placeholder="Feed lot (e.g. 18% Show Pellet - Bin A)"
                    className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                  />
                  {feedBatches.length > 0 && (
                    <datalist id={`facility-feed-lot-list-${cage.id}`}>
                      {feedBatches.map((b) => {
                        const lotLabel = b.lotNumber
                          ? `${[b.brand, b.productName].filter(Boolean).join(' ')} (Lot ${b.lotNumber})`
                          : [b.brand, b.productName].filter(Boolean).join(' ');
                        return lotLabel ? <option key={b.id} value={lotLabel} /> : null;
                      })}
                    </datalist>
                  )}
                </div>
                <input
                  type="text"
                  aria-label="Daily ration note"
                  value={editDraft.dailyRationNote}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, dailyRationNote: e.target.value })
                  }
                  placeholder="Daily ration (e.g. 6 oz/day)"
                  className="w-full min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  aria-label="Remaining feed stock"
                  value={editDraft.feedStockRemaining}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, feedStockRemaining: e.target.value })
                  }
                  placeholder="Stock qty"
                  className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
                />
                <input
                  type="text"
                  aria-label="Feed stock unit"
                  value={editDraft.feedStockUnit}
                  onChange={(e) => setEditDraft({ ...editDraft, feedStockUnit: e.target.value })}
                  placeholder="Unit (lbs/bags)"
                  className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  aria-label="Low stock alert threshold"
                  value={editDraft.feedLowThreshold}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, feedLowThreshold: e.target.value })
                  }
                  placeholder="Low alert ≤"
                  className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
                />
              </div>
            </div>
            )}

            <div className="pt-1.5 border-t border-[var(--workspace-border)] space-y-2">
              <div className="text-[11px] font-semibold text-[var(--workspace-ink)]">
                Recurring Maintenance Schedule (Optional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  aria-label="Maintenance task label"
                  value={editDraft.maintenanceTaskLabel}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, maintenanceTaskLabel: e.target.value })
                  }
                  placeholder="Sanitize tray & waterer"
                  className="sm:col-span-2 min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
                />
                <input
                  type="number"
                  min={0}
                  max={365}
                  aria-label="Maintenance interval in days"
                  value={editDraft.maintenanceIntervalDays}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, maintenanceIntervalDays: e.target.value })
                  }
                  placeholder="Every N days"
                  className="min-h-[34px] px-2 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
                />
              </div>
              <label className="flex items-center gap-2 text-[11px] text-[var(--workspace-muted)]">
                <span>Last done:</span>
                <input
                  type="date"
                  value={editDraft.lastMaintenanceDateIso}
                  onChange={(e) =>
                    setEditDraft({ ...editDraft, lastMaintenanceDateIso: e.target.value })
                  }
                  className="min-h-[32px] px-2 py-0.5 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-mono text-[var(--workspace-ink)]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={actionLock.isKeyLocked(`edit:${cage.id}`)}
                onClick={() => {
                  setEditingCageId(null);
                  setEditDraft(null);
                }}
                className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLock.isKeyLocked(`edit:${cage.id}`) || !editDraft.label.trim()}
                onClick={() => void savePenEditedCage(cage)}
                className="min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-55"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                {actionLock.isKeyLocked(`edit:${cage.id}`) ? 'Saving...' : 'Save Pen'}
              </button>
            </div>
          </div>
  );
}
