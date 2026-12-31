/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Pedigree OCR scanner panel's fourth part: slot confirmation, unknown-value and review controls.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */

import type { PedigreeOcrSlotDraft } from '../../domain/importers/pedigreeOcrParser';
import type { BiologicalSex } from '../../domain/models';
import { isEmptyOcrSlot, isSuspiciousOcrSlot } from '../../domain/ocrDraftSwap';

import type { PedigreeOcrScannerPanelProps, H } from './shared';

export function PedigreeOcrScannerPanelPart4(
  props: PedigreeOcrScannerPanelProps & H & { slot: PedigreeOcrSlotDraft }
) {
  const { baseId, slot, updateSlot, expandedSlotKeys, setExpandedSlotKeys } = props;

  const detailsOpen = Boolean(expandedSlotKeys[slot.slotKey]);

  return (
    <div
      key={slot.slotKey}
      className={`p-3 rounded-xl border text-xs space-y-2.5 ${
        slot.included
          ? 'bg-[var(--workspace-surface)] border-[var(--workspace-sage)]/50'
          : 'bg-[var(--workspace-surface)]/50 border-[var(--workspace-border)] opacity-85'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 font-semibold text-[var(--workspace-ink)] cursor-pointer">
          <input
            type="checkbox"
            checked={slot.included}
            onChange={(e) =>
              updateSlot(slot.slotKey, { included: e.target.checked })
            }
            className="rounded border-[var(--workspace-border)] accent-[var(--workspace-sage)]"
          />
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]">
            {slot.shortLabel}
          </span>
          <span>{slot.label}</span>
        </label>

        <div className="flex items-center gap-2">
          {slot.confidence > 0 && (
            <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
              {slot.confidence}% OCR
            </span>
          )}
          {isEmptyOcrSlot(slot) && (
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-muted)]">
              Empty
            </span>
          )}
          {!isEmptyOcrSlot(slot) && isSuspiciousOcrSlot(slot) && (
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] text-[var(--workspace-ink)]">
              Suspicious
            </span>
          )}
          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() =>
              setExpandedSlotKeys((prev) => ({
                ...prev,
                [slot.slotKey]: !prev[slot.slotKey],
              }))
            }
            className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-[11px] font-medium hover:bg-[var(--workspace-subtle)]"
          >
            {detailsOpen ? 'Compact' : 'More Fields'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div>
          <label
            htmlFor={`${baseId}-${slot.slotKey}-name`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
          >
            Name
          </label>
          <input
            id={`${baseId}-${slot.slotKey}-name`}
            type="text"
            value={slot.name}
            onChange={(e) =>
              updateSlot(slot.slotKey, {
                name: e.target.value,
                included: Boolean(e.target.value.trim()) || slot.included,
              })
            }
            placeholder="Animal Name"
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs font-medium"
          />
        </div>

        <div>
          <label
            htmlFor={`${baseId}-${slot.slotKey}-tattoo`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
          >
            Ear / Tattoo / Tag
          </label>
          <input
            id={`${baseId}-${slot.slotKey}-tattoo`}
            type="text"
            value={slot.tattoo}
            onChange={(e) =>
              updateSlot(slot.slotKey, {
                tattoo: e.target.value,
                included: Boolean(e.target.value.trim()) || slot.included,
              })
            }
            placeholder="e.g. OR-101"
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
          />
        </div>

        <div>
          <label
            htmlFor={`${baseId}-${slot.slotKey}-reg`}
            className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
          >
            ARBA Reg #
          </label>
          <input
            id={`${baseId}-${slot.slotKey}-reg`}
            type="text"
            value={slot.registrationNumber}
            onChange={(e) =>
              updateSlot(slot.slotKey, {
                registrationNumber: e.target.value,
                included: Boolean(e.target.value.trim()) || slot.included,
              })
            }
            placeholder="e.g. 4412A"
            className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
          />
        </div>
      </div>

      {detailsOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 border-t border-[var(--workspace-border)]/70">
          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-weight`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Weight
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-weight`}
              type="text"
              value={slot.weightText}
              onChange={(e) => updateSlot(slot.slotKey, { weightText: e.target.value })}
              placeholder="4 lbs 8 oz"
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-birth`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Birth Date
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-birth`}
              type="date"
              placeholder="YYYY-MM-DD"
              value={slot.birthDateIso}
              onChange={(e) => updateSlot(slot.slotKey, { birthDateIso: e.target.value })}
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-variety`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Variety / Color
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-variety`}
              type="text"
              value={slot.variety}
              onChange={(e) => updateSlot(slot.slotKey, { variety: e.target.value })}
              placeholder="e.g. Broken Tort"
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-breed`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Breed
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-breed`}
              type="text"
              value={slot.breed}
              onChange={(e) => updateSlot(slot.slotKey, { breed: e.target.value })}
              placeholder="e.g. Holland Lop"
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-sex`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Sex
            </label>
            <select
              id={`${baseId}-${slot.slotKey}-sex`}
              value={slot.sex}
              onChange={(e) =>
                updateSlot(slot.slotKey, { sex: e.target.value as BiologicalSex })
              }
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
            >
              <option value="unknown">Unknown</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-gc`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Grand Champion #
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-gc`}
              type="text"
              value={slot.grandChampionNumber}
              onChange={(e) =>
                updateSlot(slot.slotKey, { grandChampionNumber: e.target.value })
              }
              placeholder="e.g. GC-901"
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-legs`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Legs
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-legs`}
              type="number"
              min={0}
              max={50}
              value={slot.legsCount}
              onChange={(e) =>
                updateSlot(slot.slotKey, {
                  legsCount: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor={`${baseId}-${slot.slotKey}-geno`}
              className="block text-[11px] text-[var(--workspace-muted)] mb-0.5"
            >
              Genotype
            </label>
            <input
              id={`${baseId}-${slot.slotKey}-geno`}
              type="text"
              value={slot.genotypeRaw}
              onChange={(e) => updateSlot(slot.slotKey, { genotypeRaw: e.target.value })}
              placeholder="e.g. aa B_ C_ dd E_"
              className="w-full min-h-[38px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono text-xs"
            />
          </div>
        </div>
      )}
    </div>
  );
}
