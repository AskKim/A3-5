/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The weight sparkline, care journal, wool harvests and notes.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Section of `src/components/herd/AnimalProfileView.tsx`, moved verbatim to
 * `src/components/herd/animalProfile/AnimalProfileCare.tsx`.
 */
import { Suspense, useState } from 'react';
import { HerdCareJournal } from '../HerdCareJournal';
import { AnimalTimelineSection } from '../AnimalTimelineSection';
import { ModuleOwned } from '../../ModuleOwned';
import type { AnimalProfileViewDeps } from './types';
import { CLASSES } from './classes';

// WO-86 + OFFLINE-SURFACE-1: the Watch Closely control stays out of the precache, so the animal
// profile never imports its chunk on open. The keeper presses `Show Health Watch` to load it.
function WatchCloselyOnPress(props: { animalId: string; animalName: string; species: string }) {
  const [ui, setUi] = useState<typeof import('../../HealthWatchUi') | null>(null);
  const [failed, setFailed] = useState(false);
  const Control = ui?.WatchCloselyControl;
  if (Control) return <Control {...props} />;
  return (
    <>
      <button
        type="button"
        onClick={() => {
          void import('../../HealthWatchUi').then(
            (module) => setUi(() => module),
            () => setFailed(true)
          );
        }}
        className="min-h-11 px-3 rounded-xl border border-[var(--workspace-border)] text-xs font-semibold"
      >
        Show Health Watch
      </button>
      {failed && (
        <p role="alert" className="text-xs text-[var(--workspace-danger)]">Needs internet.</p>
      )}
    </>
  );
}

export function renderAnimalProfileCare(
  deps: AnimalProfileViewDeps,
  activeAnimal: AnimalProfileViewDeps['activeAnimal'],
  activeAnimalShowSummary: AnimalProfileViewDeps['activeAnimalShowSummary'],
  effectiveWeightUnit: AnimalProfileViewDeps['effectiveWeightUnit'],
  speciesProfile: AnimalProfileViewDeps['speciesProfile'],
  store: AnimalProfileViewDeps['store']
) {
  const editingCareLogId = deps.editingCareLogId ?? null;
  return (
    <>
    <WatchCloselyOnPress
      animalId={activeAnimal.id}
      animalName={activeAnimal.name}
      species={speciesProfile.name}
    />

    {/* Weight Sparkline & Cage-Side Care / Show Leg Journal */}
    <HerdCareJournal
      activeAnimal={activeAnimal}
      activeAnimalLogs={deps.activeAnimalLogs}
      weightPoints={deps.weightPoints}
      effectiveWeightUnit={effectiveWeightUnit}
      showLogForm={deps.showLogForm}
      setShowLogForm={deps.setShowLogForm}
      logType={deps.logType}
      setLogType={deps.setLogType}
      logDateIso={deps.logDateIso}
      setLogDateIso={deps.setLogDateIso}
      logWeightInput={deps.logWeightInput}
      setLogWeightInput={deps.setLogWeightInput}
      logWeightUnit={deps.logWeightUnit}
      setLogWeightUnit={deps.setLogWeightUnit}
      logTitle={deps.logTitle}
      setLogTitle={deps.setLogTitle}
      currentLegCount={activeAnimalShowSummary?.effectiveLegs ?? activeAnimal.legsCount}
      onRecordShowLeg={deps.onRecordShowLeg}
      logNotes={deps.logNotes}
      setLogNotes={deps.setLogNotes}
      logMedicationName={deps.logMedicationName}
      setLogMedicationName={deps.setLogMedicationName}
      editingCareLogId={editingCareLogId}
      onEditCareLog={deps.onEditCareLog}
      logDosage={deps.logDosage}
      setLogDosage={deps.setLogDosage}
      logAdministrationRoute={deps.logAdministrationRoute}
      setLogAdministrationRoute={deps.setLogAdministrationRoute}
      logWithdrawalDays={deps.logWithdrawalDays}
      setLogWithdrawalDays={deps.setLogWithdrawalDays}
      logBodyConditionScore={deps.logBodyConditionScore}
      setLogBodyConditionScore={deps.setLogBodyConditionScore}
      logFamachaScore={deps.logFamachaScore}
      setLogFamachaScore={deps.setLogFamachaScore}
      logFecalEggCount={deps.logFecalEggCount}
      setLogFecalEggCount={deps.setLogFecalEggCount}
      logUltrasoundResult={deps.logUltrasoundResult}
      setLogUltrasoundResult={deps.setLogUltrasoundResult}
      logUltrasoundFetalCount={deps.logUltrasoundFetalCount}
      setLogUltrasoundFetalCount={deps.setLogUltrasoundFetalCount}
      careLogSubmitLock={deps.careLogSubmitLock}
      resetLogFields={deps.resetLogFields}
      submitCareLog={deps.submitCareLog}
      visibleCareLogCount={deps.visibleCareLogCount}
      setVisibleCareLogCount={deps.setVisibleCareLogCount}
      onDeleteCareLog={deps.onDeleteCareLog}
      onCompareGrowthForAnimals={store.openGrowthCompareForAnimals}
      onOpenHealthReference={deps.onOpenHealthReference}
    />

    {/* Chronological Lifetime Highlights Timeline (WO-43) */}
    <AnimalTimelineSection
      animal={activeAnimal}
      careLogs={deps.activeAnimalLogs}
      breedings={deps.breedings}
      weightUnit={effectiveWeightUnit}
    />

    {/* Wool / Fiber Harvests & IAGARB Angora Evaluation */}
    <ModuleOwned moduleId="wool" label="Wool & Fiber harvests">
      <Suspense fallback={null}>
        <deps.WoolHarvestPanel
          speciesProfile={speciesProfile}
          animalId={activeAnimal.id}
          animalWoolHarvests={deps.activeAnimalWoolHarvests}
          onSaveWoolHarvest={store.saveWoolHarvest}
          onDeleteWoolHarvest={store.deleteWoolHarvest}
        />
      </Suspense>
    </ModuleOwned>

    {activeAnimal.notes && (
      <div className="border-t border-[var(--workspace-border)] pt-4 text-xs text-[var(--workspace-muted)]">
        <strong className={CLASSES.n}>Rabbit Note:</strong> {activeAnimal.notes}
      </div>
    )}
    </>
  );
}
