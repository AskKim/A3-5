/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the name, badges and subtitle column of one herd list row.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `HerdListCardRow.tsx` so each file stays under the line ceiling.
 */
import { AlertTriangle, ShieldAlert, Tag } from 'lucide-react';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import {
  formatCurrencyCents,
  formatReadableDate,
  doesAnimalNeedAttention,
  isAnimalAvailableForSale,
} from '../../domain/models';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import type { AnimalWithdrawalEvaluation } from '../../domain/alerts';
import { hasVeryLongWord } from '../../utils/browserUiHelpers';
import type { HerdListCardProps } from './herdListCardProps';

const SHARED_CLASS_2 = 'text-[11px] font-semibold text-[var(--workspace-terracotta)] shrink-0';

export type HerdListCardRowDetailsProps = {
  a: Animal;
  sexColor: string;
  sexLabel: string;
  rowSubtitle: string;
  ageBadge: ReturnType<typeof import('../../domain/ageBadge').resolveAnimalAgeBadge>;
  isPhotoStale: boolean;
  known3Gen: number | undefined;
  rowMatched: string[];
  rowCarrierParts: string[];
  settings: WorkspaceSnapshot['settings'];
  isSampleAnimal: HerdListCardProps['isSampleAnimal'];
  isArch: boolean;
  conflictsByAnimalId: ActiveSpeciesData['conflictsByAnimalId'];
  withdrawalByAnimalId: Map<string, AnimalWithdrawalEvaluation>;
};

export function renderHerdListCardRowDetails({
  a,
  sexColor,
  sexLabel,
  rowSubtitle,
  ageBadge,
  isPhotoStale,
  known3Gen,
  rowMatched,
  rowCarrierParts,
  settings,
  isSampleAnimal,
  isArch,
  conflictsByAnimalId,
  withdrawalByAnimalId,
}: HerdListCardRowDetailsProps) {
  return (
    <div className="ht flex-1 min-w-0">
      <div className="hf flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span
          title={a.name}
          className={`hn font-medium text-sm break-words basis-full sm:basis-auto ${hasVeryLongWord(a.name) ? 'hlong' : 'line-clamp-3 sm:line-clamp-1'}`}
        >
          {a.name}
        </span>
        {a.tattoo && (
          <span title={a.tattoo} className="hg font-mono text-xs text-(--workspace-muted) min-w-0 max-w-full break-words">
            {a.tattoo}
          </span>
        )}
        {isArch && (
          <span className="text-[11px] font-medium text-(--workspace-muted) shrink-0">
            · {a.deletedAtIso ? 'Deleted' : 'Archived'}
          </span>
        )}
        {isSampleAnimal(a) && (
          <span
            title="This animal belongs to the built-in sample herd"
            className="text-[11px] font-semibold text-[var(--workspace-sage)] bg-[var(--workspace-sage-tint)] border border-[var(--workspace-sage)]/40 rounded-md px-1.5 py-0.5 shrink-0"
          >
            Sample
          </span>
        )}
        {isAnimalAvailableForSale(a) && (
          <span className="privacy-sensitive text-[11px] font-semibold text-[var(--workspace-sage)] inline-flex items-center gap-1 shrink-0 font-mono tabular-nums">
            · <Tag className="w-3 h-3" aria-hidden="true" />
            For Sale
            {(a.askingPriceCents ?? 0) > 0
              ? ` (${formatCurrencyCents(a.askingPriceCents, settings.currencyCode)})`
              : ''}
          </span>
        )}
        {a.needsFixLater && (
          <span
            title="Another animal shares this ear number; edit the number to clear this marker"
            className={SHARED_CLASS_2}
          >
            · ID to fix
          </span>
        )}
        {doesAnimalNeedAttention(a) && (
          <span className={SHARED_CLASS_2}>
            · Needs Attention
          </span>
        )}
        {(() => {
          const rowWithdrawal = withdrawalByAnimalId.get(a.id);
          if (!rowWithdrawal?.isActive) return null;
          return (
            <span
              title={`Medication: ${rowWithdrawal.medicationSummary}`}
              className="text-[11px] font-semibold text-[var(--workspace-terracotta)] inline-flex items-center gap-1 shrink-0 font-mono tabular-nums"
            >
              · <ShieldAlert className="w-3 h-3" aria-hidden="true" />
              Withdrawal: {rowWithdrawal.shortCountdownLabel} (clears{' '}
              {formatReadableDate(rowWithdrawal.clearDateIso)})
            </span>
          );
        })()}
        {(() => {
          const rowConflict = conflictsByAnimalId.get(a.id);
          if (!rowConflict?.hasAnyConflict) return null;
          if (rowConflict.hasActiveConflict) {
            return (
              <span
                title={rowConflict.headlineReasons.join('; ')}
                className="text-[11px] font-semibold text-[var(--workspace-terracotta)] inline-flex items-center gap-1 shrink-0"
              >
                · <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                Conflict Alert
              </span>
            );
          }
          return (
            <span
              title={rowConflict.headlineReasons.join('; ')}
              className="text-[11px] font-medium text-[var(--workspace-terracotta)]/80 inline-flex items-center gap-1 shrink-0"
            >
              · <AlertTriangle className="w-3 h-3" aria-hidden="true" />
              Soft Warning (Ignored)
            </span>
          );
        })()}
      </div>
      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 mt-0.5">
        <div
          title={rowSubtitle}
          className="hs min-w-0 text-xs text-(--workspace-muted) break-words whitespace-normal"
        >
          <span className={`font-medium ${sexColor}`}>{sexLabel}</span>
          {rowSubtitle.slice(sexLabel.length)}
        </div>
        {ageBadge && (
          <span
            aria-label={ageBadge.spokenLabel}
            title={ageBadge.spokenLabel}
            className="inline-flex items-center px-1.5 py-0.5 rounded-md border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-mono font-medium text-[var(--workspace-ink)] tabular-nums shrink-0 leading-tight"
          >
            <span aria-hidden="true">{ageBadge.shortLabel}</span>
          </span>
        )}
        {isPhotoStale && (
          <span
            title="Newest photo is more than 6 months old"
            className="text-xs text-[var(--workspace-ink)]/80 shrink-0 leading-tight"
          >
            Photo &gt; 6m
          </span>
        )}
        {known3Gen !== undefined && (() => {
          const ringCirc = 2 * Math.PI * 5.5;
          const ringOffset = ringCirc * (1 - known3Gen / 14);
          const label = `3-generation pedigree: ${known3Gen} of 14 ancestors filled`;
          return (
            <span
              aria-label={label}
              title={label}
              className="inline-flex items-center gap-1 text-xs tabular-nums text-[var(--workspace-ink)]/80 shrink-0 leading-tight"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                aria-hidden="true"
                className="shrink-0 -rotate-90"
              >
                <circle
                  cx="7"
                  cy="7"
                  r="5.5"
                  fill="none"
                  stroke="var(--workspace-border)"
                  strokeWidth="1.75"
                />
                {known3Gen > 0 && (
                  <circle
                    cx="7"
                    cy="7"
                    r="5.5"
                    fill="none"
                    stroke="var(--workspace-sage)"
                    strokeWidth="1.75"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                )}
              </svg>
              <span>3G: {known3Gen}/14</span>
            </span>
          );
        })()}
      </div>
      {rowMatched.length > 0 && (
        <div className="text-[11px] text-[var(--workspace-muted)] mt-0.5">
          Matched: {rowMatched.join(', ')}
        </div>
      )}
      {rowCarrierParts.length > 0 && (
        <div className="hc text-[11px] text-[var(--workspace-terracotta)] mt-0.5 truncate">
          {rowCarrierParts.join(' · ')}
        </div>
      )}
    </div>
  );
}