/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Cages & Pens list — each location's row with occupancy, its
 * occupants, edit and remove buttons, the inline edit form, the quick-assign select and the
 * over-capacity prompt.
 * PART 2 — FOR AI / DEVELOPERS: IMP-504. Moved verbatim out of `SpeciesDashboardScreen`;
 * every value, setter, lock and handler still lives in the screen and arrives as a prop, so no edit
 * resets and no lock is bypassed.
 */

import { AlertTriangle, Check, Edit3, Trash2, UserPlus } from 'lucide-react';
import type { Animal, CageLocation } from '../../domain/models';
import type {
  CageAssignmentCapacityWarning,
  SpeciesCagesOccupancySummary,
} from '../../domain/alerts';
import { normalizeCageLabelKey } from '../../domain/alerts';
import { CageOccupantChips } from './CageOccupantChips';

interface KeyedLock {
  isKeyLocked: (key: string) => boolean;
}

export interface SpeciesCagesListProps {
  cages: CageLocation[];
  cagesOccupancySummary: SpeciesCagesOccupancySummary;
  assignableAnimals: Animal[];
  editingCageId: string | null;
  editingCageLabel: string;
  editingCageSection: string;
  editingCageCapacity: string;
  setEditingCageId: (id: string | null) => void;
  setEditingCageLabel: (value: string) => void;
  setEditingCageSection: (value: string) => void;
  setEditingCageCapacity: (value: string) => void;
  pendingCageAssignConfirm: {
    cageId: string;
    cageLabel: string;
    animalId: string;
    animalName: string;
    warning: CageAssignmentCapacityWarning;
  } | null;
  setPendingCageAssignConfirm: (
    value: {
      cageId: string;
      cageLabel: string;
      animalId: string;
      animalName: string;
      warning: CageAssignmentCapacityWarning;
    } | null
  ) => void;
  cageAssignLock: KeyedLock;
  handleSaveEditedCage: (cage: CageLocation) => Promise<void>;
  handleQuickAssignSelect: (cage: CageLocation, animalId: string) => Promise<void>;
  handleConfirmOverCapacityAssign: () => Promise<void>;
  handleUnassignFromCage: (cageId: string, animalId: string) => Promise<void>;
  onOpenAnimal: (animalId: string) => void;
  store: { deleteCage: (cageId: string) => void };
}

export function SpeciesCagesList({
  cages,
  cagesOccupancySummary,
  assignableAnimals,
  editingCageId,
  editingCageLabel,
  editingCageSection,
  editingCageCapacity,
  setEditingCageId,
  setEditingCageLabel,
  setEditingCageSection,
  setEditingCageCapacity,
  pendingCageAssignConfirm,
  setPendingCageAssignConfirm,
  cageAssignLock,
  handleSaveEditedCage,
  handleQuickAssignSelect,
  handleConfirmOverCapacityAssign,
  handleUnassignFromCage,
  onOpenAnimal,
  store,
}: SpeciesCagesListProps) {
  return (
    <>
{cages.length === 0 ? (
                    <p className="text-sm text-[var(--workspace-muted)]">
                      No locations added yet. Use Add Location above to add your first pen, cage, or
                      pasture and track its occupants.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--workspace-border)] max-h-[28rem] overflow-y-auto scrollbar-themed">
                      {cages.map((c) => {
                        const evalItem = cagesOccupancySummary.byCageId.get(c.id);
                        const occupants = evalItem?.occupants ?? [];
                        const capacity = evalItem?.capacity ?? Math.max(1, Number(c.capacity) || 1);
                        const isOverCapacity = evalItem?.isOverCapacity ?? false;
                        const isAtCapacity = evalItem?.isAtCapacity ?? false;
                        const ratioLabel =
                          evalItem?.ratioLabel ?? `${occupants.length}/${capacity}`;

                        const cageKey = normalizeCageLabelKey(c.label);
                        const candidateAnimals = assignableAnimals.filter(
                          (a) => normalizeCageLabelKey(a.cageLocation) !== cageKey
                        );
                        const unassignedCandidates = candidateAnimals.filter(
                          (a) => !a.cageLocation.trim()
                        );
                        const otherCageCandidates = candidateAnimals.filter(
                          (a) => Boolean(a.cageLocation.trim())
                        );

                        const isEditingThisCage = editingCageId === c.id;
                        const isAssignBusy = cageAssignLock.isKeyLocked(c.id);
                        const isEditBusy = cageAssignLock.isKeyLocked(`edit:${c.id}`);
                        const pendingConfirmForCage =
                          pendingCageAssignConfirm?.cageId === c.id
                            ? pendingCageAssignConfirm
                            : null;

                        return (
                          <div key={c.id} className="py-3 space-y-2 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-mono font-semibold text-sm text-[var(--workspace-ink)]">
                                    {c.label}
                                  </span>
                                  <span className="text-[var(--workspace-muted)]">
                                    · {c.section || 'Workspace'} ·
                                  </span>
                                  <span
                                    className={`font-mono tabular-nums inline-flex items-center gap-1 ${
                                      isOverCapacity
                                        ? 'font-semibold text-[var(--workspace-danger)]'
                                        : isAtCapacity
                                          ? 'font-semibold text-[var(--workspace-terracotta)]'
                                          : 'text-[var(--workspace-muted)]'
                                    }`}
                                  >
                                    {isOverCapacity && (
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                    )}
                                    {ratioLabel}
                                  </span>
                                </div>

                                {occupants.length > 0 ? (
                                  <CageOccupantChips
                                    occupants={occupants}
                                    cageId={c.id}
                                    cageLabel={c.label}
                                    isUnassignBusy={(animalId) => cageAssignLock.isKeyLocked(`unassign:${animalId}`)}
                                    onOpenAnimal={onOpenAnimal}
                                    onUnassign={handleUnassignFromCage}
                                  />
                                ) : (
                                  <div className="text-[var(--workspace-muted)]">Open / Unassigned</div>
                                )}
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingThisCage) {
                                      setEditingCageId(null);
                                    } else {
                                      setEditingCageId(c.id);
                                      setEditingCageLabel(c.label);
                                      setEditingCageSection(c.section || '');
                                      setEditingCageCapacity(String(capacity));
                                    }
                                  }}
                                  aria-label={`Edit ${c.label} capacity or section`}
                                  title="Edit capacity or section"
                                  className="min-h-[36px] min-w-[36px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-ink)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                                >
                                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editingCageId === c.id) setEditingCageId(null);
                                    if (pendingCageAssignConfirm?.cageId === c.id) {
                                      setPendingCageAssignConfirm(null);
                                    }
                                    store.deleteCage(c.id);
                                  }}
                                  aria-label={`Remove location ${c.label}`}
                                  title={`Remove ${c.label}`}
                                  className="min-h-[36px] min-w-[36px] rounded-lg text-[var(--workspace-muted)] hover:text-[var(--workspace-danger)] hover:bg-[var(--workspace-subtle)] flex items-center justify-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {isEditingThisCage && (
                              <div className="p-2.5 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                  <input
                                    type="text"
                                    aria-label={`Edit label for ${c.label}`}
                                    value={editingCageLabel}
                                    onChange={(e) => setEditingCageLabel(e.target.value)}
                                    placeholder="Label"
                                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono"
                                  />
                                  <input
                                    type="text"
                                    aria-label={`Edit section for ${c.label}`}
                                    value={editingCageSection}
                                    onChange={(e) => setEditingCageSection(e.target.value)}
                                    placeholder="Section"
                                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                                  />
                                  <input
                                    type="number"
                                    min={1}
                                    max={999}
                                    aria-label={`Edit capacity for ${c.label}`}
                                    value={editingCageCapacity}
                                    onChange={(e) => setEditingCageCapacity(e.target.value)}
                                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs font-mono tabular-nums"
                                  />
                                </div>
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={isEditBusy}
                                    onClick={() => setEditingCageId(null)}
                                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isEditBusy || !editingCageLabel.trim()}
                                    onClick={() => void handleSaveEditedCage(c)}
                                    className="min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-55"
                                  >
                                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                    {isEditBusy ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </div>
                            )}

                            {candidateAnimals.length > 0 && (
                              <div className="flex flex-wrap items-center gap-2">
                                <div className="relative flex-1 min-w-[200px] max-w-sm">
                                  <UserPlus
                                    className="w-3.5 h-3.5 text-[var(--workspace-muted)] pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
                                    aria-hidden="true"
                                  />
                                  <select
                                    aria-label={`Assign animal to ${c.label}`}
                                    disabled={isAssignBusy}
                                    value=""
                                    onChange={(e) => {
                                      const picked = e.target.value;
                                      if (picked) {
                                        void handleQuickAssignSelect(c, picked);
                                      }
                                    }}
                                    className="w-full min-h-[36px] pl-8 pr-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-ink)] disabled:opacity-55"
                                  >
                                    <option value="">
                                      {isAssignBusy
                                        ? 'Assigning...'
                                        : isOverCapacity || isAtCapacity
                                          ? `Quick assign to ${c.label} (at/over capacity)...`
                                          : `Quick assign animal to ${c.label}...`}
                                    </option>
                                    {unassignedCandidates.length > 0 && (
                                      <optgroup label="Unassigned Animals">
                                        {unassignedCandidates.map((a) => (
                                          <option key={a.id} value={a.id}>
                                            {a.name}
                                            {a.tattoo ? ` (${a.tattoo})` : ''}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                    {otherCageCandidates.length > 0 && (
                                      <optgroup label="Move from Another Cage">
                                        {otherCageCandidates.map((a) => (
                                          <option key={a.id} value={a.id}>
                                            {a.name}
                                            {a.tattoo ? ` (${a.tattoo})` : ''} — in {a.cageLocation}
                                          </option>
                                        ))}
                                      </optgroup>
                                    )}
                                  </select>
                                </div>
                              </div>
                            )}

                            {pendingConfirmForCage && (
                              <div
                                role="alert"
                                className="p-3 rounded-xl bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] space-y-2 text-xs"
                              >
                                <div className="flex items-start gap-2">
                                  <AlertTriangle
                                    className="w-4 h-4 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <div className="space-y-0.5">
                                    <div className="font-semibold text-[var(--workspace-ink)]">
                                      {pendingConfirmForCage.warning.headline}
                                    </div>
                                    <p className="text-[var(--workspace-muted)]">
                                      {pendingConfirmForCage.warning.detail}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex flex-wrap justify-end gap-2">
                                  <button
                                    type="button"
                                    disabled={isAssignBusy}
                                    onClick={() => setPendingCageAssignConfirm(null)}
                                    className="min-h-[32px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-xs font-medium hover:bg-[var(--workspace-subtle)]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isAssignBusy}
                                    onClick={() => void handleConfirmOverCapacityAssign()}
                                    className="min-h-[32px] px-3 py-1 rounded-lg bg-[var(--workspace-accent-fill)] text-[var(--workspace-accent-on-fill)] text-xs font-semibold hover:opacity-95 disabled:opacity-55"
                                  >
                                    {isAssignBusy ? 'Assigning...' : 'Assign Anyway'}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
    </>
  );
}
