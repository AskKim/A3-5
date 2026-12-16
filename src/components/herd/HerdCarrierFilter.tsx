/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd list's carrier finder — the disclosure-mode select, the trait search
 * and the match count with its clear button.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section extracted verbatim from `HerdScreen.tsx` on 2026-12-02 (IMP-559). The screen owns the
 * carrier-filter state and the suggestion list; this module only renders the strip, with the same
 * element tree, labels and thresholds.
 */
import type React from 'react';
import type { Animal } from '../../domain/models';
import type { HerdCarrierFilterMode } from '../../domain/carrierGenetics';

export interface HerdCarrierFilterProps {
  carrierFilterMode: HerdCarrierFilterMode;
  setCarrierFilterMode: React.Dispatch<React.SetStateAction<HerdCarrierFilterMode>>;
  carrierTraitQuery: string;
  setCarrierTraitQuery: React.Dispatch<React.SetStateAction<string>>;
  carrierSuggestions: string[];
  filteredAnimals: Animal[];
}

export function HerdCarrierFilter({
  carrierFilterMode,
  setCarrierFilterMode,
  carrierTraitQuery,
  setCarrierTraitQuery,
  carrierSuggestions,
  filteredAnimals,
}: HerdCarrierFilterProps) {
  return (
            <div className="max-sm:order-3 flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs">
              <span className="font-medium text-[var(--workspace-muted)] shrink-0">
                Carrier Finder:
              </span>
              <select
                aria-label="Carrier disclosure filter mode"
                value={carrierFilterMode}
                onChange={(e) => setCarrierFilterMode(e.target.value as HerdCarrierFilterMode)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              >
                <option value="all">All Carrier States</option>
                <option value="any_risk">Any Risk (Confirmed, Suspected, or Lineage)</option>
                <option value="confirmed">Confirmed Carriers Only</option>
                <option value="suspected">Suspected Carriers Only</option>
                <option value="lineage_potential">Lineage Potential Only</option>
                <option value="cleared">Cleared / Homozygous Non-Carrier</option>
              </select>
              <input
                type="search"
                list="herd-carrier-trait-list"
                aria-label="Filter by carrier trait"
                placeholder="Filter specific trait (e.g. Dilute, ww, cc)..."
                value={carrierTraitQuery}
                onChange={(e) => setCarrierTraitQuery(e.target.value)}
                className="flex-1 min-w-[200px] max-w-xs min-h-[36px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs"
              />
              <datalist id="herd-carrier-trait-list">
                {carrierSuggestions.map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
              {(carrierFilterMode !== 'all' || carrierTraitQuery.trim()) && (
                <div className="flex items-center gap-2 ml-auto">
                  <span className="font-mono tabular-nums text-[var(--workspace-muted)]">
                    {filteredAnimals.length} matching
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCarrierFilterMode('all');
                      setCarrierTraitQuery('');
                    }}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[var(--workspace-border)] hover:bg-[var(--workspace-subtle)] text-xs"
                  >
                    Clear Filter
                  </button>
                </div>
              )}
            </div>
  );
}
