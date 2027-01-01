/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two red notices at the top of the species hub — the animals whose records
 * need attention and the cages holding more stock than they can — moved out of the screen so the
 * screen stops carrying their markup. They appear, say and do exactly what they did.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational section of `SpeciesDashboardScreen`, lifted out verbatim: same `aria-label`s, same
 * thresholds (eight chips, four over-capacity cages), same `#species-cages-block` scroll target. The
 * screen computes `attentionAlert` and `cagesOccupancySummary` and passes them in, so the thresholds
 * stay with the presentation and the decisions stay with the screen.
 */
import { AlertCircle, AlertTriangle, ArrowRight } from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type { SpeciesProfile } from '../../domain/models';
import type { WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import type {
  evaluateSpeciesCagesOccupancy,
  evaluateSpeciesNeedsAttentionAlert,
} from '../../domain/alerts';

interface SpeciesAttentionAlertsProps {
  speciesProfile: SpeciesProfile;
  attentionAlert: ReturnType<typeof evaluateSpeciesNeedsAttentionAlert>;
  cagesOccupancySummary: ReturnType<typeof evaluateSpeciesCagesOccupancy>;
  conflictedAnimalCount: number;
  activeConflictAnimalCount: number;
  onLocateConflicts?: (() => void) | undefined;
  onOpenAnimal: (animalId: string) => void;
  onNavigate: (route: WorkspaceRoute) => void;
}

export function SpeciesAttentionAlerts({
  speciesProfile,
  attentionAlert,
  cagesOccupancySummary,
  conflictedAnimalCount,
  activeConflictAnimalCount,
  onLocateConflicts,
  onOpenAnimal,
  onNavigate,
}: SpeciesAttentionAlertsProps) {
  return (
    <>
      {/* Needs Attention Animals Notice */}
      {(attentionAlert.shouldShow || conflictedAnimalCount > 0) && (
        <section
          aria-label={`${speciesProfile.name} records needing attention`}
          className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-terracotta)] rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertCircle
                className="w-5 h-5 text-[var(--workspace-terracotta)] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-[var(--workspace-ink)]">
                  {attentionAlert.shouldShow ? (
                    <>
                      {attentionAlert.animals.length} {speciesProfile.name}{' '}
                      {attentionAlert.animals.length === 1 ? 'Record Needs' : 'Records Need'}{' '}
                      Attention
                    </>
                  ) : (
                    <>
                      {conflictedAnimalCount} {speciesProfile.name}{' '}
                      {conflictedAnimalCount === 1 ? 'Record Has' : 'Records Have'} ID / Sex
                      Conflicts
                    </>
                  )}
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  {attentionAlert.shouldShow
                    ? 'Review and complete details (such as ID/tag, breed, or pedigree) or clear the flag once finished.'
                    : 'Soft conflict warnings remain active until duplicate tattoos or parent sex mismatches are resolved.'}
                  {attentionAlert.shouldShow && conflictedAnimalCount > 0
                    ? ` (${activeConflictAnimalCount} active conflict${
                        activeConflictAnimalCount === 1 ? '' : 's'
                      }, ${conflictedAnimalCount} total conflicted)`
                    : ''}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {isAppRouteEnabled('herd') && conflictedAnimalCount > 0 && onLocateConflicts && (
                <button
                  type="button"
                  onClick={onLocateConflicts}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  Locate Conflicts ({conflictedAnimalCount})
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {isAppRouteEnabled('herd') && (
              <button
                type="button"
                onClick={() => onNavigate('herd')}
                className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-terracotta)]/50 text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                Open {speciesProfile.name} Herd
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              )}
            </div>
          </div>

          {attentionAlert.animals.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {attentionAlert.animals.slice(0, 8).map((flagged) => (
                <button
                  key={flagged.id}
                  type="button"
                  onClick={() => onOpenAnimal(flagged.id)}
                  className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-terracotta)] text-xs font-medium text-[var(--workspace-ink)] inline-flex items-center gap-1.5"
                >
                  <span>{flagged.name}</span>
                  {flagged.tattoo && (
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)]">
                      ({flagged.tattoo})
                    </span>
                  )}
                  <ArrowRight className="w-3 h-3 text-[var(--workspace-terracotta)]" aria-hidden="true" />
                </button>
              ))}
              {attentionAlert.animals.length > 8 && (
                <span className="text-xs text-[var(--workspace-muted)] px-1">
                  +{attentionAlert.animals.length - 8} more in Herd
                </span>
              )}
            </div>
          )}
        </section>
      )}

      {/* Over-Capacity Housing Welfare Alert (owned by the Cages module) */}
      {isAppRouteEnabled('cages') && cagesOccupancySummary.shouldShowOverCapacityAlert && (
        <section
          role="status"
          aria-label={`${speciesProfile.name} cages over capacity`}
          className="bg-[var(--workspace-terracotta-tint)] border border-[var(--workspace-danger)] rounded-2xl p-4 sm:p-5 space-y-2.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <AlertTriangle
                className="w-5 h-5 text-[var(--workspace-danger)] mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-[var(--workspace-ink)] font-mono tabular-nums">
                  {cagesOccupancySummary.totalOverCapacityCount}{' '}
                  {speciesProfile.name}{' '}
                  {cagesOccupancySummary.totalOverCapacityCount === 1 ? 'Cage / Pen' : 'Cages / Pens'}{' '}
                  Over Capacity
                </h2>
                <p className="text-xs text-[var(--workspace-muted)]">
                  {cagesOccupancySummary.overCapacityCages
                    .slice(0, 4)
                    .map((ev) => `${ev.cage.label} (${ev.ratioLabel})`)
                    .join(' · ')}
                  {cagesOccupancySummary.overCapacityCages.length > 4
                    ? ` · +${cagesOccupancySummary.overCapacityCages.length - 4} more`
                    : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('species-cages-block');
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-danger)]/50 text-xs font-semibold hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              Review Cages
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
    </>
  );
}
