/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The animal editor's folded field groups — ownership, sale, loss, visibility and cull on one side; genetics, registry numbers and notes on the other.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved verbatim out of `AnimalEditorModal`; each component receives the same values, setters, ids and refs the modal held, so the rendered DOM is unchanged.
 */

import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { useAnimalEditorForm } from './useAnimalEditorForm';
import type { useAnimalEditorRules } from './useAnimalEditorRules';
import {
  FIELD_LABEL_CLASS,
  FIELD_INPUT_CLASS,
  FIELD_INPUT_MONO_CLASS,
  FIELD_ERROR_CLASS,
  DETAILS_CLASS,
  DETAILS_SUMMARY_CLASS,
  DETAILS_BODY_CLASS,
  NOTES_INPUT_CLASS,
} from './animalEditorClasses';
import { AnimalEditorGeneticsSection } from './AnimalEditorGeneticsSection';
import { ModuleOwned } from '../ModuleOwned';
import { RecordField } from '../RecordField';
import {
  AnimalEditorOwnershipFields,
  AnimalEditorSaleDetails,
  AnimalEditorLossDetails,
  AnimalEditorVisibilityToggles,
  AnimalEditorShowcasePanel,
  AnimalEditorCullPanel,
} from '../herd/AnimalEditorSections';
import { isAppRouteEnabled } from '../../app/ModuleHider';
import {
  CageAssignmentCapacityWarning,
  WithdrawalDispositionWarning,
  evaluateAnimalActiveWithdrawal,
} from '../../domain/alerts';
import {
  SpeciesProfile,
  getSpeciesIdentifierLabels,
} from '../../domain/models';

type Form = ReturnType<typeof useAnimalEditorForm>;
type Rules = ReturnType<typeof useAnimalEditorRules>;
type IdLabels = ReturnType<typeof getSpeciesIdentifierLabels>;
type ActiveWithdrawal = ReturnType<typeof evaluateAnimalActiveWithdrawal> | null;

export interface AnimalEditorOptionalDetailsFieldsProps {
  baseId: string;
  status: Form['status'];
  ownershipType: Form['ownershipType'];
  setOwnershipType: Form['setOwnershipType'];
  purchaseCostInput: Form['purchaseCostInput'];
  setPurchaseCostInput: Form['setPurchaseCostInput'];
  resolvedCurrency: string;
  soldDateIso: Form['soldDateIso'];
  setSoldDateIso: Form['setSoldDateIso'];
  salePriceInput: Form['salePriceInput'];
  setSalePriceInput: Form['setSalePriceInput'];
  buyerName: Form['buyerName'];
  setBuyerName: Form['setBuyerName'];
  deceasedDateIso: Form['deceasedDateIso'];
  setDeceasedDateIso: Form['setDeceasedDateIso'];
  deathCause: Form['deathCause'];
  setDeathCause: Form['setDeathCause'];
  archived: Form['archived'];
  setArchived: Form['setArchived'];
  setForSale: Form['setForSale'];
  setPendingCapacityWarning: Dispatch<SetStateAction<CageAssignmentCapacityWarning | null>>;
  needsAttention: Form['needsAttention'];
  setNeedsAttention: Form['setNeedsAttention'];
  idLabels: IdLabels;
  forSale: Form['forSale'];
  activeWithdrawal: ActiveWithdrawal;
  askingPriceInput: Form['askingPriceInput'];
  setAskingPriceInput: Form['setAskingPriceInput'];
  saleNotes: Form['saleNotes'];
  setSaleNotes: Form['setSaleNotes'];
  culled: Form['culled'];
  setCulled: Form['setCulled'];
  cullKind: Form['cullKind'];
  setCullKind: Form['setCullKind'];
  setPendingWithdrawalWarning: Dispatch<SetStateAction<WithdrawalDispositionWarning | null>>;
  cullDateIso: Form['cullDateIso'];
  setCullDateIso: Form['setCullDateIso'];
  cullReason: Form['cullReason'];
  setCullReason: Form['setCullReason'];
}

export function AnimalEditorOptionalDetailsFields({
  baseId,
  status,
  ownershipType,
  setOwnershipType,
  purchaseCostInput,
  setPurchaseCostInput,
  resolvedCurrency,
  soldDateIso,
  setSoldDateIso,
  salePriceInput,
  setSalePriceInput,
  buyerName,
  setBuyerName,
  deceasedDateIso,
  setDeceasedDateIso,
  deathCause,
  setDeathCause,
  archived,
  setArchived,
  setForSale,
  setPendingCapacityWarning,
  needsAttention,
  setNeedsAttention,
  idLabels,
  forSale,
  activeWithdrawal,
  askingPriceInput,
  setAskingPriceInput,
  saleNotes,
  setSaleNotes,
  culled,
  setCulled,
  cullKind,
  setCullKind,
  setPendingWithdrawalWarning,
  cullDateIso,
  setCullDateIso,
  cullReason,
  setCullReason,
}: AnimalEditorOptionalDetailsFieldsProps) {
  return (
    <details className={DETAILS_CLASS}>
      <summary className={DETAILS_SUMMARY_CLASS}>
        {isAppRouteEnabled('pedigree-cards')
          ? 'More details (optional) — owner, cost, sale and removal from breeding'
          : 'More details (optional) — owner, cost and sale'}
      </summary>
      <div className={DETAILS_BODY_CLASS}>
<AnimalEditorOwnershipFields
  baseId={baseId}
  ownershipType={ownershipType}
  setOwnershipType={setOwnershipType}
  purchaseCostInput={purchaseCostInput}
  setPurchaseCostInput={setPurchaseCostInput}
  resolvedCurrency={resolvedCurrency}
/>

{status === 'Sold' && (
<AnimalEditorSaleDetails
  baseId={baseId}
  soldDateIso={soldDateIso}
  setSoldDateIso={setSoldDateIso}
  resolvedCurrency={resolvedCurrency}
  salePriceInput={salePriceInput}
  setSalePriceInput={setSalePriceInput}
  buyerName={buyerName}
  setBuyerName={setBuyerName}
/>
)}

{status === 'Deceased' && (
<AnimalEditorLossDetails
  baseId={baseId}
  deceasedDateIso={deceasedDateIso}
  setDeceasedDateIso={setDeceasedDateIso}
  deathCause={deathCause}
  setDeathCause={setDeathCause}
/>
)}

<AnimalEditorVisibilityToggles
  archived={archived}
  setArchived={setArchived}
  setForSale={setForSale}
  setPendingCapacityWarning={setPendingCapacityWarning}
  needsAttention={needsAttention}
  setNeedsAttention={setNeedsAttention}
  idLabels={idLabels}
/>

{isAppRouteEnabled('pedigree-cards') &&
  status !== 'Sold' &&
  status !== 'Deceased' &&
  status !== 'Archived' &&
  !archived &&
  ownershipType !== 'Reference' && (
<AnimalEditorShowcasePanel
  forSale={forSale}
  setForSale={setForSale}
  activeWithdrawal={activeWithdrawal}
  baseId={baseId}
  resolvedCurrency={resolvedCurrency}
  askingPriceInput={askingPriceInput}
  setAskingPriceInput={setAskingPriceInput}
  saleNotes={saleNotes}
  setSaleNotes={setSaleNotes}
/>
  )}

<AnimalEditorCullPanel
  baseId={baseId}
  culled={culled}
  setCulled={setCulled}
  cullKind={cullKind}
  setCullKind={setCullKind}
  setPendingWithdrawalWarning={setPendingWithdrawalWarning}
  cullDateIso={cullDateIso}
  setCullDateIso={setCullDateIso}
  cullReason={cullReason}
  setCullReason={setCullReason}
/>
      </div>
    </details>
  );
}

export interface AnimalEditorDetailsFieldsProps {
  baseId: string;
  speciesProfile: SpeciesProfile;
  sex: Form['sex'];
  speciesGeneticsSpec: Rules['speciesGeneticsSpec'];
  speciesVarietyPresets: Rules['speciesVarietyPresets'];
  parsedLocusPairsByCode: Rules['parsedLocusPairsByCode'];
  genotypeRaw: Form['genotypeRaw'];
  setGenotypeRaw: Form['setGenotypeRaw'];
  showLocusBuilder: Form['showLocusBuilder'];
  setShowLocusBuilder: Form['setShowLocusBuilder'];
  rufusLevel: Form['rufusLevel'];
  setRufusLevel: Form['setRufusLevel'];
  stagedPreset: Form['stagedPreset'];
  setStagedPreset: Form['setStagedPreset'];
  stagedPresetChecks: Form['stagedPresetChecks'];
  setStagedPresetChecks: Form['setStagedPresetChecks'];
  handleSelectVarietyPreset: Rules['handleSelectVarietyPreset'];
  applyAnimalEditorPreset: Rules['applyAnimalEditorPreset'];
  carrierTraitSuggestions: Rules['carrierTraitSuggestions'];
  suspectedCarrierOf: Form['suspectedCarrierOf'];
  setSuspectedCarrierOf: Form['setSuspectedCarrierOf'];
  confirmedCarrierOf: Form['confirmedCarrierOf'];
  setConfirmedCarrierOf: Form['setConfirmedCarrierOf'];
  clearedCarrierOf: Form['clearedCarrierOf'];
  setClearedCarrierOf: Form['setClearedCarrierOf'];
  handleClearedTraitsChange: Rules['handleClearedTraitsChange'];
  updateClearedProof: Rules['updateClearedProof'];
  liveHomozygousClearances: Rules['liveHomozygousClearances'];
  registrationNumber: Form['registrationNumber'];
  setRegistrationNumber: Form['setRegistrationNumber'];
  showsEnabled: boolean;
  grandChampionNumber: Form['grandChampionNumber'];
  setGrandChampionNumber: Form['setGrandChampionNumber'];
  grandChampionFieldError: string | null;
  setGrandChampionFieldError: Dispatch<SetStateAction<string | null>>;
  breederName: Form['breederName'];
  setBreederName: Form['setBreederName'];
  ownerName: Form['ownerName'];
  setOwnerName: Form['setOwnerName'];
  notes: Form['notes'];
  setNotes: Form['setNotes'];
  notesLabel: ReactNode;
}

export function AnimalEditorDetailsFields({
  baseId,
  speciesProfile,
  sex,
  speciesGeneticsSpec,
  speciesVarietyPresets,
  parsedLocusPairsByCode,
  genotypeRaw,
  setGenotypeRaw,
  showLocusBuilder,
  setShowLocusBuilder,
  rufusLevel,
  setRufusLevel,
  stagedPreset,
  setStagedPreset,
  stagedPresetChecks,
  setStagedPresetChecks,
  handleSelectVarietyPreset,
  applyAnimalEditorPreset,
  carrierTraitSuggestions,
  suspectedCarrierOf,
  setSuspectedCarrierOf,
  confirmedCarrierOf,
  setConfirmedCarrierOf,
  clearedCarrierOf,
  setClearedCarrierOf,
  handleClearedTraitsChange,
  updateClearedProof,
  liveHomozygousClearances,
  registrationNumber,
  setRegistrationNumber,
  showsEnabled,
  grandChampionNumber,
  setGrandChampionNumber,
  grandChampionFieldError,
  setGrandChampionFieldError,
  breederName,
  setBreederName,
  ownerName,
  setOwnerName,
  notes,
  setNotes,
  notesLabel,
}: AnimalEditorDetailsFieldsProps) {
  return (
    <details className={DETAILS_CLASS}>
      <summary className={DETAILS_SUMMARY_CLASS}>
        More details (optional) — genetics, registry numbers and notes
      </summary>
      <div className={DETAILS_BODY_CLASS}>
    <ModuleOwned moduleId="genetics" label="Animal Genetics & Carrier Records">
      <AnimalEditorGeneticsSection
        speciesProfile={speciesProfile}
        baseId={baseId}
        sex={sex}
        speciesGeneticsSpec={speciesGeneticsSpec}
        speciesVarietyPresets={speciesVarietyPresets}
        parsedLocusPairsByCode={parsedLocusPairsByCode}
        genotypeRaw={genotypeRaw}
        setGenotypeRaw={setGenotypeRaw}
        showLocusBuilder={showLocusBuilder}
        setShowLocusBuilder={setShowLocusBuilder}
        rufusLevel={rufusLevel}
        setRufusLevel={setRufusLevel}
        stagedPreset={stagedPreset}
        setStagedPreset={setStagedPreset}
        stagedPresetChecks={stagedPresetChecks}
        setStagedPresetChecks={setStagedPresetChecks}
        handleSelectVarietyPreset={handleSelectVarietyPreset}
        applyAnimalEditorPreset={applyAnimalEditorPreset}
        carrierTraitSuggestions={carrierTraitSuggestions}
        suspectedCarrierOf={suspectedCarrierOf}
        setSuspectedCarrierOf={setSuspectedCarrierOf}
        confirmedCarrierOf={confirmedCarrierOf}
        setConfirmedCarrierOf={setConfirmedCarrierOf}
        clearedCarrierOf={clearedCarrierOf}
        setClearedCarrierOf={setClearedCarrierOf}
        handleClearedTraitsChange={handleClearedTraitsChange}
        updateClearedProof={updateClearedProof}
        liveHomozygousClearances={liveHomozygousClearances}
      />
    </ModuleOwned>

<div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
      <RecordField
        htmlFor={`${baseId}-reg`}
        labelClassName={FIELD_LABEL_CLASS}
        label={<>Registration #</>}
      >
        <input
          id={`${baseId}-reg`}
          type="text"
          value={registrationNumber}
          onChange={(e) => setRegistrationNumber(e.target.value)}
          className={FIELD_INPUT_MONO_CLASS}
        />
      </RecordField>
      {showsEnabled && (
      <RecordField
        htmlFor={`${baseId}-gc`}
        labelClassName={FIELD_LABEL_CLASS}
        label={<>Grand Champion #</>}
      >
        <input
          id={`${baseId}-gc`}
          type="text"
          value={grandChampionNumber}
          onChange={(e) => {
            setGrandChampionNumber(e.target.value);
            setGrandChampionFieldError(null);
          }}
          aria-invalid={grandChampionFieldError ? true : undefined}
          aria-describedby={grandChampionFieldError ? `${baseId}-gc-error` : undefined}
          className={FIELD_INPUT_MONO_CLASS}
        />
        {grandChampionFieldError && (
          <p
            id={`${baseId}-gc-error`}
            role="alert"
            className={FIELD_ERROR_CLASS}
          >
            {grandChampionFieldError}
          </p>
        )}
      </RecordField>
      )}
      <RecordField
        htmlFor={`${baseId}-breeder`}
        labelClassName={FIELD_LABEL_CLASS}
        label={<>Breeder</>}
      >
        <input
          id={`${baseId}-breeder`}
          type="text"
          value={breederName}
          onChange={(e) => setBreederName(e.target.value)}
          className={FIELD_INPUT_CLASS}
        />
      </RecordField>
      <RecordField
        htmlFor={`${baseId}-owner`}
        labelClassName={FIELD_LABEL_CLASS}
        label={<>Owner</>}
      >
        <input
          id={`${baseId}-owner`}
          type="text"
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
          className={FIELD_INPUT_CLASS}
        />
      </RecordField>
    </div>

    <RecordField
      htmlFor={`${baseId}-notes`}
      labelClassName={FIELD_LABEL_CLASS}
      label={<>{notesLabel}</>}
    >
      <textarea
        id={`${baseId}-notes`}
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className={NOTES_INPUT_CLASS}
      />
    </RecordField>

      </div>
    </details>
  );
}
