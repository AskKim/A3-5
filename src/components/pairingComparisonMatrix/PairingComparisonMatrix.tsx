/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pairing comparison matrix: holds the anchor, candidate selection, sort and filter state and composes the header, controls, candidate picker, summary, table and goal finder parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Main part of `src/components/pairingComparisonMatrix/`; the public entry stays at `src/components/PairingComparisonMatrix.tsx`.
 */

import { useDeferredValue, useEffect, useId, useMemo, useState } from 'react';
import { useSpeciesReset } from '../../hooks/useSpeciesReset';
import { getSpeciesParentLabels, type SpeciesProfile } from '../../domain/models';
import { analyzeAnimalFounderContributions } from '../../domain/pedigreeAnalytics';
import { founderDiversityLabel } from '../../domain/founderDiversityLabel';
import { foldSearchText } from '../../domain/inputSanitization';
import {
  buildPairingComparisonMatrix,
  DEFAULT_MATRIX_INITIAL_SELECTION,
  MAX_MATRIX_CANDIDATES,
  type PairingAnchorRole,
  type PairingMatrixSortBy,
  selectDefaultMatrixCandidateIds,
} from '../../domain/pairingMatrix';
import { isAppRouteEnabled } from '@app/ModuleHider';
import {
  UI_MAX_SELECTABLE_CANDIDATES,
  type GoalFinderSearchRecord,
  type PairingComparisonMatrixProps,
} from './shared';
import { PairingComparisonMatrixHeader } from './PairingComparisonMatrixHeader';
import { GoalFinderPanel } from './GoalFinderPanel';
import { ComparisonControlsRow } from './ComparisonControlsRow';
import { CandidatePickerPanel } from './CandidatePickerPanel';
import { ComparisonSummaryStrip } from './ComparisonSummaryStrip';
import { ComparisonTableSection } from './ComparisonTableSection';

export function PairingComparisonMatrix({
  speciesProfile,
  males,
  females,
  herdById,
  breedings,
  activeSireId,
  activeDamId,
  onLoadPairingInLogger,
  onGoToHerd,
  onOpenHerd,
  onAddRabbit,
  onAddAnimal,
}: PairingComparisonMatrixProps) {
  const openHerd = onGoToHerd ?? onOpenHerd;
  const addRabbit = onAddRabbit ?? onAddAnimal;
  const baseId = useId();
  const [anchorRole, setAnchorRole] = useState<PairingAnchorRole>('dam');
  const [anchorId, setAnchorId] = useState<string>('');
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);
  const [candidateSearch, setCandidateSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<PairingMatrixSortBy>('best_match');
  const [hideDangerRisks, setHideDangerRisks] = useState<boolean>(false);
  const [maxCoiFilter, setMaxCoiFilter] = useState<string>('all');
  const [isPickerOpen, setIsPickerOpen] = useState<boolean>(true);
  const [expandedRowKey, setExpandedRowKey] = useState<string | null>(null);
  const [finderMode, setFinderMode] = useState<'compare' | 'goal'>('compare');
  const [goalVariety, setGoalVariety] = useState<string>('');
  const [goalMaxCoiInput, setGoalMaxCoiInput] = useState<string>('');
  const [goalExcludeCarriers, setGoalExcludeCarriers] = useState<boolean>(false);
  const [goalResult, setGoalResult] = useState<GoalFinderSearchRecord | null>(null);
  const geneticsEnabled = isAppRouteEnabled('genetics');

  const anchorPool = anchorRole === 'dam' ? females : males;
  const candidatePool = anchorRole === 'dam' ? males : females;

  // Reset cleanly on species change
  useSpeciesReset(speciesProfile.name, () => {
    setCandidateSearch('');
    setHideDangerRisks(false);
    setMaxCoiFilter('all');
    setExpandedRowKey(null);
    setGoalVariety('');
    setGoalMaxCoiInput('');
    setGoalExcludeCarriers(false);
    setGoalResult(null);
    const defaultAnchor =
      anchorRole === 'dam'
        ? females.find((f) => f.id === activeDamId) ?? females[0]
        : males.find((m) => m.id === activeSireId) ?? males[0];
    setAnchorId(defaultAnchor?.id || '');
    setSelectedCandidateIds(
      selectDefaultMatrixCandidateIds(
        defaultAnchor,
        anchorRole === 'dam' ? males : females,
        DEFAULT_MATRIX_INITIAL_SELECTION
      )
    );
  });

  // Keep anchor valid whenever pool changes (role switch, archive toggle, herd edit)
  useEffect(() => {
    if (anchorPool.length === 0) {
      if (anchorId !== '') setAnchorId('');
      return;
    }
    if (!anchorPool.some((a) => a.id === anchorId)) {
      const preferredId = anchorRole === 'dam' ? activeDamId : activeSireId;
      const nextAnchor = anchorPool.find((a) => a.id === preferredId) ?? anchorPool[0];
      setAnchorId(nextAnchor.id);
      setSelectedCandidateIds(
        selectDefaultMatrixCandidateIds(nextAnchor, candidatePool, DEFAULT_MATRIX_INITIAL_SELECTION)
      );
    }
  }, [anchorPool, anchorId, anchorRole, activeDamId, activeSireId, candidatePool]);

  // Prune removed/unavailable candidate IDs while keeping user's active selection intact
  useEffect(() => {
    const validIds = new Set(candidatePool.map((c) => c.id));
    setSelectedCandidateIds((prev) => {
      const next = prev.filter((id) => validIds.has(id) && id !== anchorId);
      if (next.length === prev.length) return prev;
      return next;
    });
  }, [candidatePool, anchorId]);

  const anchorAnimal = useMemo(
    () => anchorPool.find((a) => a.id === anchorId) ?? null,
    [anchorPool, anchorId]
  );

  const selectedIdSet = useMemo(() => new Set(selectedCandidateIds), [selectedCandidateIds]);

  const deferredCandidateSearch = useDeferredValue(candidateSearch);

  const filteredCandidatePickerList = useMemo(() => {
    const q = foldSearchText(deferredCandidateSearch);
    return candidatePool.filter((c) => {
      if (c.id === anchorId) return false;
      if (!q) return true;
      return (
        foldSearchText(c.name).includes(q) ||
        foldSearchText(c.tattoo).includes(q) ||
        foldSearchText(c.breed).includes(q) ||
        foldSearchText(c.variety).includes(q)
      );
    });
  }, [candidatePool, anchorId, deferredCandidateSearch]);

  const selectedCandidates = useMemo(
    () => candidatePool.filter((c) => selectedIdSet.has(c.id)),
    [candidatePool, selectedIdSet]
  );

  const parsedMaxCoi: number | null = useMemo(() => {
    if (maxCoiFilter === 'all') return null;
    const val = Number(maxCoiFilter);
    return Number.isFinite(val) ? val : null;
  }, [maxCoiFilter]);

  const siteFounderUsage = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!breedings) return counts;
    for (const b of breedings) {
      const sire = herdById.get(b.sireId);
      const dam = herdById.get(b.damId);
      if (!sire || !dam) continue;
      const ids = new Set<string>();
      try {
        analyzeAnimalFounderContributions(sire, herdById).founders.forEach((f) =>
          ids.add(f.animal.id)
        );
      } catch {
        // Founder analysis can throw on incomplete lineage; skip this animal's founders.
      }
      try {
        analyzeAnimalFounderContributions(dam, herdById).founders.forEach((f) =>
          ids.add(f.animal.id)
        );
      } catch {
        // Founder analysis can throw on incomplete lineage; skip this animal's founders.
      }
      for (const id of ids) counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }, [breedings, herdById]);

  const matrixResult = useMemo(() => {
    if (!anchorAnimal || selectedCandidates.length === 0) return null;
    return buildPairingComparisonMatrix({
      anchor: anchorAnimal,
      anchorRole,
      candidates: selectedCandidates,
      herdById,
      speciesName: speciesProfile.name,
      sortBy,
      hideDangerRisks,
      maxCoiPercent: parsedMaxCoi,
      maxCandidates: MAX_MATRIX_CANDIDATES,
    });
  }, [
    anchorAnimal,
    anchorRole,
    selectedCandidates,
    herdById,
    speciesProfile.name,
    sortBy,
    hideDangerRisks,
    parsedMaxCoi,
  ]);

  const handleSwitchAnchorRole = (nextRole: PairingAnchorRole) => {
    if (nextRole === anchorRole) return;
    setAnchorRole(nextRole);
    setExpandedRowKey(null);
    const nextAnchorPool = nextRole === 'dam' ? females : males;
    const nextCandidatePool = nextRole === 'dam' ? males : females;
    const preferredId = nextRole === 'dam' ? activeDamId : activeSireId;
    const nextAnchor = nextAnchorPool.find((a) => a.id === preferredId) ?? nextAnchorPool[0];
    setAnchorId(nextAnchor?.id || '');
    setSelectedCandidateIds(
      selectDefaultMatrixCandidateIds(nextAnchor, nextCandidatePool, DEFAULT_MATRIX_INITIAL_SELECTION)
    );
  };

  const handleAnchorChange = (nextAnchorId: string) => {
    setAnchorId(nextAnchorId);
    setExpandedRowKey(null);
    if (selectedCandidateIds.length === 0) {
      const nextAnchor = anchorPool.find((a) => a.id === nextAnchorId);
      setSelectedCandidateIds(
        selectDefaultMatrixCandidateIds(nextAnchor, candidatePool, DEFAULT_MATRIX_INITIAL_SELECTION)
      );
    }
  };

  const toggleCandidate = (id: string) => {
    setSelectedCandidateIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= UI_MAX_SELECTABLE_CANDIDATES) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const selectSameBreedCandidates = () => {
    if (!anchorAnimal) return;
    const targetBreed = (anchorAnimal.breed || '').trim().toLowerCase();
    if (!targetBreed) {
      setSelectedCandidateIds(
        selectDefaultMatrixCandidateIds(anchorAnimal, candidatePool, UI_MAX_SELECTABLE_CANDIDATES)
      );
      return;
    }
    const matches = candidatePool
      .filter(
        (c) =>
          c.id !== anchorAnimal.id && (c.breed || '').trim().toLowerCase() === targetBreed
      )
      .slice(0, UI_MAX_SELECTABLE_CANDIDATES)
      .map((c) => c.id);
    setSelectedCandidateIds(matches);
  };

  const selectAllVisibleCandidates = () => {
    const ids = filteredCandidatePickerList
      .slice(0, UI_MAX_SELECTABLE_CANDIDATES)
      .map((c) => c.id);
    setSelectedCandidateIds(ids);
  };

  const syncFromActiveLogger = () => {
    const targetId = anchorRole === 'dam' ? activeDamId : activeSireId;
    if (targetId && anchorPool.some((a) => a.id === targetId)) {
      setAnchorId(targetId);
    }
  };

  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const anchorLabel = anchorRole === 'dam' ? parentLabels.dam : parentLabels.sire;
  const candidatePluralLabel =
    anchorRole === 'dam'
      ? `${speciesProfile.maleLabel}s`
      : `${speciesProfile.femaleLabel}s`;

  const canSyncFromLogger = Boolean(
    (anchorRole === 'dam' && activeDamId && activeDamId !== anchorId && females.some((f) => f.id === activeDamId)) ||
      (anchorRole === 'sire' && activeSireId && activeSireId !== anchorId && males.some((m) => m.id === activeSireId))
  );


  return (
    <section
      aria-label="Multi-Candidate Pairing Comparison Matrix"
      className="bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-2xl p-6 space-y-5"
    >
      <PairingComparisonMatrixHeader
        anchorRole={anchorRole}
        speciesProfile={speciesProfile}
        candidatePluralLabel={candidatePluralLabel}
        geneticsEnabled={geneticsEnabled}
        finderMode={finderMode}
        setFinderMode={setFinderMode}
        handleSwitchAnchorRole={handleSwitchAnchorRole}
      />

      {males.length === 0 || females.length === 0 ? (
        <div className="p-4 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-xs text-[var(--workspace-muted)] space-y-2">
          Add at least one {speciesProfile.maleLabel} and one {speciesProfile.femaleLabel} in your{' '}
          {speciesProfile.name} Herd (or enable &ldquo;Include Archived&rdquo; above) to compare
          pairings side by side.
          <div className="flex flex-wrap items-center gap-2">
            {openHerd && (
              <button type="button" onClick={openHerd} className="min-h-[34px] px-3 py-1 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-semibold text-[var(--workspace-ink)] inline-flex items-center gap-1.5">Open Herd</button>
            )}
            {addRabbit && (
              <button type="button" onClick={addRabbit} className="min-h-[34px] px-3 py-1 rounded-lg bg-[var(--workspace-sage)] text-white text-xs font-semibold inline-flex items-center gap-1.5">Add Rabbit</button>
            )}
          </div>
        </div>
      ) : geneticsEnabled && finderMode === 'goal' ? (
        <GoalFinderPanel
          baseId={baseId}
          speciesProfile={speciesProfile}
          herdById={herdById}
          males={males}
          females={females}
          goalVariety={goalVariety}
          setGoalVariety={setGoalVariety}
          goalMaxCoiInput={goalMaxCoiInput}
          setGoalMaxCoiInput={setGoalMaxCoiInput}
          goalExcludeCarriers={goalExcludeCarriers}
          setGoalExcludeCarriers={setGoalExcludeCarriers}
          goalResult={goalResult}
          setGoalResult={setGoalResult}
          onLoadPairingInLogger={onLoadPairingInLogger}
        />
      ) : (
        <>
          <ComparisonControlsRow
            baseId={baseId}
            anchorLabel={anchorLabel}
            canSyncFromLogger={canSyncFromLogger}
            syncFromActiveLogger={syncFromActiveLogger}
            anchorRole={anchorRole}
            anchorId={anchorId}
            handleAnchorChange={handleAnchorChange}
            anchorPool={anchorPool}
            sortBy={sortBy}
            setSortBy={setSortBy}
            maxCoiFilter={maxCoiFilter}
            setMaxCoiFilter={setMaxCoiFilter}
            hideDangerRisks={hideDangerRisks}
            setHideDangerRisks={setHideDangerRisks}
          />

          <CandidatePickerPanel
            candidatePluralLabel={candidatePluralLabel}
            isPickerOpen={isPickerOpen}
            setIsPickerOpen={setIsPickerOpen}
            selectedCandidateIds={selectedCandidateIds}
            setSelectedCandidateIds={setSelectedCandidateIds}
            candidatePool={candidatePool}
            anchorAnimal={anchorAnimal}
            selectSameBreedCandidates={selectSameBreedCandidates}
            selectAllVisibleCandidates={selectAllVisibleCandidates}
            filteredCandidatePickerList={filteredCandidatePickerList}
            candidateSearch={candidateSearch}
            setCandidateSearch={setCandidateSearch}
            selectedIdSet={selectedIdSet}
            toggleCandidate={toggleCandidate}
          />

          <ComparisonSummaryStrip matrixResult={matrixResult} />

          <ComparisonTableSection
            selectedCandidateIds={selectedCandidateIds}
            matrixResult={matrixResult}
            candidatePluralLabel={candidatePluralLabel}
            setHideDangerRisks={setHideDangerRisks}
            setMaxCoiFilter={setMaxCoiFilter}
            expandedRowKey={expandedRowKey}
            setExpandedRowKey={setExpandedRowKey}
            activeSireId={activeSireId}
            activeDamId={activeDamId}
            onLoadPairingInLogger={onLoadPairingInLogger}
            anchorRole={anchorRole}
            speciesProfile={speciesProfile}
            herdById={herdById}
            siteFounderUsage={siteFounderUsage}
          />
        </>
      )}
    </section>
  );
}

