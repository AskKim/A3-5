/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: one animal row in the herd list card (checkbox, photo, name, badges, weight).
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Extracted verbatim from `HerdListCard.tsx` so the host stays under the line ceiling. Renders the
 * same element tree with the same guards, formatting and accessibility labels.
 */
import React from 'react';
import type { Animal } from '../../domain/models';
import {
  formatBreedVariety,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  doesAnimalNeedAttention,
  getCullKind,
  isAnimalArchived,
  isAnimalAvailableForSale,
  normalizeOwnershipType,
} from '../../domain/models';
import { resolveAnimalAgeBadge } from '../../domain/ageBadge';

import { isAnimalPhotoStale } from './herdSelectors';
import { FOCAL_POSITION_CLASSES } from '../../domain/photoOrder';
import { readPhotoFocalPoint } from '../animalPhotoGallery/photoDisplayPrefs';
import { herdListScrollMemory } from '../../hooks/workspaceStore/speciesSelectors';
import type { HerdListCardProps } from './herdListCardProps';
import { renderHerdListCardRowDetails } from './HerdListCardRowDetails';

const SHARED_CLASS_2 = 'text-[11px] font-semibold text-[var(--workspace-terracotta)] shrink-0';
const SHARED_CLASS_3 = 'min-w-11 min-h-11 accent-[var(--workspace-sage)]';

export type HerdListCardRowProps = HerdListCardProps & {
  a: Animal;
  localIdx: number;
  cagesEnabled: boolean;
  showPedigreeCompleteness: boolean;
  todayIso: string;
  matchedFields: (a: Animal) => string[];
};

export function renderHerdListCardRow({
  a,
  localIdx,
  cagesEnabled,
  showPedigreeCompleteness,
  todayIso,
  matchedFields,
  herdVirtual,
  checkedIdSet,
  conflictsByAnimalId,
  visibleCoiByAnimalId,
  primaryPhotoByAnimalId,
  photosByAnimalId,
  isSampleAnimal,
  toggleChecked,
  withdrawalByAnimalId,
  carrierAnalysisById,
  settings,
  speciesProfile,
  effectiveWeightUnit,
  pedigreeKnown3GenById,
  store,
}: HerdListCardRowProps) {
  const rowIndex = herdVirtual.windowRange.startIndex + localIdx;
  const isChecked = checkedIdSet.has(a.id);
  const isArch = isAnimalArchived(a);
  const statusLabel = a.deletedAtIso ? 'Deleted' : a.status;
  const coi = visibleCoiByAnimalId.get(a.id);
  const coverPhoto = primaryPhotoByAnimalId.get(a.id);
  const coverFocalPoint = readPhotoFocalPoint(a.id);
  const animalPhotos = photosByAnimalId.get(a.id);
  const photoCount = animalPhotos?.length || 0;
  const isPhotoStale = photoCount > 0 && isAnimalPhotoStale(animalPhotos, todayIso);
  const known3GenRaw = showPedigreeCompleteness ? pedigreeKnown3GenById?.get(a.id) : undefined;
  const known3Gen =
    typeof known3GenRaw === 'number' && Number.isFinite(known3GenRaw)
      ? Math.max(0, Math.min(14, Math.trunc(known3GenRaw)))
      : undefined;
  const sexColor = isChecked
    ? 'text-[var(--workspace-ink)]'
    : a.sex === 'Male'
    ? 'text-[var(--workspace-slate)]'
    : a.sex === 'Female'
    ? 'text-[var(--workspace-terracotta)]'
    : 'text-(--workspace-muted)';

  const breedVariety = formatBreedVariety(a.breed, a.variety);
  const sexLabel = formatSexForSpecies(a.sex, speciesProfile);
  const ownership = normalizeOwnershipType(a.ownershipType);
  const cullKind = getCullKind(a);
  let rowSubtitle = `${sexLabel}${breedVariety ? ` · ${breedVariety}` : ''} · ${statusLabel}`;
  if (ownership !== 'Owned') rowSubtitle += ` · ${ownership}`;
  if (cullKind) rowSubtitle += ` · ${cullKind === 'Hard' ? 'Hard cull (terminal)' : 'Soft cull (to sell)'}`;
  if (a.offloadedColdKey) rowSubtitle += ' · Offloaded animal';
  if (cagesEnabled && a.cageLocation) rowSubtitle += ` · ${a.cageLocation}`;
  const ageBadge = resolveAnimalAgeBadge(a, todayIso);
  const rowAnalysis = carrierAnalysisById.get(a.id);
  const rowCarrierParts: string[] = [];
  if (a.rufusLevel) rowCarrierParts.push(`Rufus: ${a.rufusLevel} (in dev)`);
  if (rowAnalysis?.confirmed.length) {
    rowCarrierParts.push(`Conf: ${rowAnalysis.confirmed.join(', ')}`);
  }
  if (rowAnalysis?.suspected.length) {
    rowCarrierParts.push(`Susp: ${rowAnalysis.suspected.join(', ')}`);
  }
  if (rowAnalysis?.lineagePotential.length) {
    rowCarrierParts.push(
      `Lineage: ${rowAnalysis.lineagePotential.map((l) => l.trait).join(', ')}`
    );
  }
  if (rowAnalysis?.cleared.length) {
    rowCarrierParts.push(`Cleared: ${rowAnalysis.cleared.map((c) => c.trait).join(', ')}`);
  }
  const rowNameDetails: string[] = [];
  if (a.tattoo) rowNameDetails.push(`ear number ${a.tattoo}`);
  if (isArch) rowNameDetails.push(a.deletedAtIso ? 'Deleted' : 'Archived');
  if (isSampleAnimal(a)) rowNameDetails.push('Sample');
  if (isAnimalAvailableForSale(a)) {
    rowNameDetails.push(
      `For Sale${(a.askingPriceCents ?? 0) > 0 ? ` (${formatCurrencyCents(a.askingPriceCents, settings.currencyCode)})` : ''}`
    );
  }
  if (a.needsFixLater) rowNameDetails.push('ID to fix');
  if (doesAnimalNeedAttention(a)) rowNameDetails.push('Needs Attention');
  const rowWithdrawalForName = withdrawalByAnimalId.get(a.id);
  if (rowWithdrawalForName?.isActive) {
    rowNameDetails.push(
      `Withdrawal: ${rowWithdrawalForName.shortCountdownLabel}, clears ${formatReadableDate(rowWithdrawalForName.clearDateIso)}`
    );
  }
  const rowConflictForName = conflictsByAnimalId.get(a.id);
  if (rowConflictForName?.hasAnyConflict) {
    rowNameDetails.push(
      rowConflictForName.hasActiveConflict ? 'Conflict Alert' : 'Soft Warning (Ignored)'
    );
  }
  rowNameDetails.push(rowSubtitle.replace(/ · /g, ', '));
  if (ageBadge) rowNameDetails.push(ageBadge.spokenLabel);
  if (isPhotoStale) rowNameDetails.push('Photo older than 6 months');
  if (known3Gen !== undefined) {
    rowNameDetails.push(`3-generation pedigree: ${known3Gen} of 14 ancestors filled`);
  }
  const rowMatched = matchedFields(a);
  if (rowMatched.length > 0) rowNameDetails.push(`Matched: ${rowMatched.join(', ')}`);
  if (rowCarrierParts.length > 0) rowNameDetails.push(rowCarrierParts.join(', '));
  rowNameDetails.push(formatWeight(a.weightGrams, effectiveWeightUnit));
  rowNameDetails.push(
    `COI ${(coi?.coiPercent ?? 0).toFixed(1)}%, ${coi?.knownAncestorsIn3Gen ?? 0} of 14 ancestors`
  );
  const rowButtonName = `Open ${a.name}, ${rowNameDetails.join(', ')}`;
  const rowCheckboxName = `Select ${a.name}${a.tattoo ? `, ear number ${a.tattoo}` : ''}`;

  return (
    <div
      key={a.id}
      ref={herdVirtual.measureRowRef(rowIndex)}
      className={`hr flex items-center gap-3 px-4 py-3 transition-colors ${
        isChecked
          ? 'bg-[var(--workspace-sage-tint)]/60'
          : 'hover:bg-[var(--workspace-subtle)]/40'
      }`}
    >
      <label
        style={{ minWidth: 44, minHeight: 44 }}
        className="flex items-center justify-center cursor-pointer shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="checkbox"
          checked={isChecked}
          onChange={() => toggleChecked(a.id)}
          aria-label={rowCheckboxName}
          className={SHARED_CLASS_3}
        />
      </label>

      <button
        type="button"
        data-animal-open-id={a.id}
        onClick={() => {
          herdListScrollMemory.top = window.scrollY;
          store.setSelectedAnimalId(a.id);
        }}
        aria-label={rowButtonName}
        className="hm flex-1 text-left flex flex-wrap items-center justify-between gap-3 min-w-0 min-h-[44px]"
      >
        <div className="hb flex items-center gap-3 min-w-0">
          <div className="ha relative w-10 h-10 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] overflow-hidden flex items-center justify-center shrink-0">
            {coverPhoto && (coverPhoto.thumbnailDataUrl || coverPhoto.dataUrl) ? (
              <img
                src={coverPhoto.thumbnailDataUrl || coverPhoto.dataUrl}
                alt={a.name}
                loading="lazy"
                decoding="async"
                className={`w-full h-full object-cover ${
                  FOCAL_POSITION_CLASSES[coverFocalPoint]
                }`}
              />
            ) : (
              <span aria-hidden="true" className={`font-display text-sm font-semibold ${sexColor}`}>
                {(a.name || '?').charAt(0).toUpperCase()}
              </span>
            )}
            {photoCount > 1 && (
              <span className="absolute bottom-0 right-0 px-1 rounded-tl-md bg-black/75 text-white font-mono text-[9px] leading-tight">
                {photoCount}
              </span>
            )}
          </div>

          {renderHerdListCardRowDetails({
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
          })}
        </div>

        <div className="hw text-right shrink-0 font-mono tabular-nums">
          <div className="text-xs font-semibold">
            {formatWeight(a.weightGrams, effectiveWeightUnit)}
          </div>
          <div className="text-[11px] text-(--workspace-muted)">
            COI {(coi?.coiPercent ?? 0).toFixed(1)}% ·{' '}
            {coi?.knownAncestorsIn3Gen ?? 0}/14
          </div>
        </div>
      </button>
    </div>
  );
}