/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { FormEvent, useCallback, useDeferredValue, useId, useMemo, useState } from 'react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { useAsyncKeyedLock, useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';
import { downloadTextFile } from '@utils/webFileActions';
import { foldSearchText, SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import {
  computeMileageLogDeductionCents,
  createMileageLogDraft,
  evaluateAnnualMileageTaxSummary,
  exportMileageTaxCsv,
  generateAnnualMileageTaxHtml,
  getAvailableMileageTaxYears,
  MILEAGE_RATE_PRESETS,
  normalizeMileageLog,
} from '../../domain/mileageTaxLog';
import {
  WorkspaceSettings,
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  formatCurrencyCents,
  formatReadableDate,
  MILEAGE_TRIP_PURPOSES,
  MileageLog,
  MileageTripPurpose,
  moneyInputError,
  normalizeCurrencyCode,
  parseDollarsToCents,
  todayDateIso,
} from '../../domain/models';
import { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';

import {
  MileageTaxPanelProps,
  MileageFormState,
  makeEmptyForm,
  logToFormState,
} from './shared';

export type MileageTaxPanelHandle = ReturnType<typeof useMileageTaxPanel>;

export function useMileageTaxPanel(props: MileageTaxPanelProps) {
  const { activeData, settings, onSaveMileageLog, onDeleteMileageLog } = props;
  const { speciesProfile, mileageLogs, shows, clientContacts } = activeData;
  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const baseId = useId();

  const availableYears = useMemo(
    () => getAvailableMileageTaxYears(mileageLogs),
    [mileageLogs]
  );

  const [yearFilter, setYearFilter] = useState<string>(() => {
    const curYear = todayDateIso().slice(0, 4);
    return availableYears.includes(curYear) || availableYears.length === 0 ? curYear : 'all';
  });
  const [purposeFilter, setPurposeFilter] = useState<'all' | MileageTripPurpose>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<MileageFormState>(() => makeEmptyForm());
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [printOpen, setPrintOpen] = useState(false);

  const submitLock = useAsyncSubmitLock({ postSettleCooldownMs: 200 });
  const deleteLock = useAsyncKeyedLock();

  const closeModal = useCallback(() => {
    setFormError(null);
    setModalOpen(false);
  }, []);

  const dialogRef = useAccessibleDialog({
    isOpen: modalOpen,
    onClose: closeModal,
  });

  const showById = useMemo(() => new Map(shows.map((s) => [s.id, s])), [shows]);
  const clientById = useMemo(
    () => new Map(clientContacts.map((c) => [c.id, c])),
    [clientContacts]
  );

  const summary = useMemo(
    () => evaluateAnnualMileageTaxSummary(mileageLogs, yearFilter),
    [mileageLogs, yearFilter]
  );

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const filteredLogs = useMemo(() => {
    const q = foldSearchText(deferredSearchQuery);
    return mileageLogs.filter((log) => {
      if (yearFilter !== 'all' && !log.dateIso.startsWith(`${yearFilter}-`)) return false;
      if (purposeFilter !== 'all' && log.purpose !== purposeFilter) return false;
      if (!q) return true;
      const showName = log.linkedShowId ? showById.get(log.linkedShowId)?.name || '' : '';
      const clientName = log.linkedClientId
        ? clientById.get(log.linkedClientId)?.fullName || ''
        : '';
      return (
        foldSearchText(log.origin).includes(q) ||
        foldSearchText(log.destination).includes(q) ||
        foldSearchText(log.purpose).includes(q) ||
        foldSearchText(log.vehicleLabel).includes(q) ||
        foldSearchText(log.notes).includes(q) ||
        foldSearchText(showName).includes(q) ||
        foldSearchText(clientName).includes(q) ||
        foldSearchText(log.dateIso).includes(q)
      );
    });
  }, [mileageLogs, yearFilter, purposeFilter, deferredSearchQuery, showById, clientById]);

  const draftPreviewBreakdown = useMemo(() => {
    const rawMiles = Number.parseFloat(form.miles);
    const miles = Number.isFinite(rawMiles) && rawMiles > 0 ? Number(rawMiles.toFixed(1)) : 0;
    const rate = Number.parseInt(form.rateCentsPerMile, 10);
    return computeMileageLogDeductionCents({
      miles,
      rateCentsPerMile: Number.isFinite(rate) && rate >= 0 ? rate : DEFAULT_IRS_MILEAGE_RATE_CENTS,
      parkingAndTollsCents: parseDollarsToCents(form.parkingAndTolls),
      taxDeductible: form.taxDeductible,
    });
  }, [form.miles, form.rateCentsPerMile, form.parkingAndTolls, form.taxDeductible]);

  const reportHtml = useMemo(() => {
    if (!printOpen) return '';
    return generateAnnualMileageTaxHtml({
      logs: mileageLogs,
      workspaceName: settings.workspaceName || 'Workspace',
      breederName: settings.breederName || '',
      speciesName: speciesProfile.name,
      yearLabel: yearFilter === 'all' ? 'All Years' : yearFilter,
      currencyCode,
      shows,
      clients: clientContacts,
    });
  }, [
    printOpen,
    mileageLogs,
    settings.workspaceName,
    settings.breederName,
    speciesProfile.name,
    yearFilter,
    currencyCode,
    shows,
    clientContacts,
  ]);

  const handleApplyOdometerDelta = useCallback(() => {
    const start = Number.parseFloat(form.odometerStart);
    const end = Number.parseFloat(form.odometerEnd);
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
      setFormError('Enter a valid starting and higher ending odometer reading.');
      return;
    }
    setFormError(null);
    setForm((prev) => ({ ...prev, miles: (end - start).toFixed(1) }));
  }, [form.odometerStart, form.odometerEnd]);

  const submitMileageEntry = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const rawMiles = Number.parseFloat(form.miles);
      const miles = Number.isFinite(rawMiles) ? Number(rawMiles.toFixed(1)) : NaN;
      if (!Number.isFinite(miles) || miles <= 0) {
        setFormError('Please enter miles driven greater than 0.');
        return;
      }
      const rate = Number.parseInt(form.rateCentsPerMile, 10);
      if (!Number.isFinite(rate) || rate < 0) {
        setFormError('Please enter a valid IRS mileage rate in cents per mile.');
        return;
      }
      if (!form.destination.trim()) {
        setFormError('Please enter a trip destination.');
        return;
      }
      const parkingError = moneyInputError(form.parkingAndTolls);
      if (parkingError) {
        setFormError(parkingError);
        return;
      }
      setFormError(null);

      const odoStart = Number.parseFloat(form.odometerStart);
      const odoEnd = Number.parseFloat(form.odometerEnd);
      const normalized = normalizeMileageLog({
        id: form.id || 'temp-draft',
        species: speciesProfile.name,
        dateIso: form.dateIso || todayDateIso(),
        purpose: form.purpose,
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        roundTrip: form.roundTrip,
        miles,
        ...(Number.isFinite(odoStart) && odoStart >= 0 ? { odometerStart: odoStart } : {}),
        ...(Number.isFinite(odoEnd) && odoEnd >= 0 ? { odometerEnd: odoEnd } : {}),
        rateCentsPerMile: rate,
        parkingAndTollsCents: parseDollarsToCents(form.parkingAndTolls),
        ...(form.vehicleLabel.trim() ? { vehicleLabel: form.vehicleLabel.trim() } : {}),
        ...(form.linkedShowId ? { linkedShowId: form.linkedShowId } : {}),
        ...(form.linkedClientId ? { linkedClientId: form.linkedClientId } : {}),
        taxDeductible: form.taxDeductible,
        notes: form.notes.trim(),
      });
      if (!normalized) {
        setFormError('Unable to validate trip entry.');
        return;
      }

      const res = await submitLock.runLocked(async () => {
        const saved = await onSaveMileageLog({
          ...(form.id ? { id: form.id } : {}),
          ...(form._rev !== undefined ? { _rev: form._rev } : {}),
          species: normalized.species,
          dateIso: normalized.dateIso,
          purpose: normalized.purpose,
          origin: normalized.origin,
          destination: normalized.destination,
          roundTrip: normalized.roundTrip,
          miles: normalized.miles,
          ...(normalized.odometerStart !== undefined
            ? { odometerStart: normalized.odometerStart }
            : {}),
          ...(normalized.odometerEnd !== undefined ? { odometerEnd: normalized.odometerEnd } : {}),
          rateCentsPerMile: normalized.rateCentsPerMile,
          ...(normalized.parkingAndTollsCents
            ? { parkingAndTollsCents: normalized.parkingAndTollsCents }
            : {}),
          ...(normalized.vehicleLabel ? { vehicleLabel: normalized.vehicleLabel } : {}),
          ...(normalized.linkedShowId ? { linkedShowId: normalized.linkedShowId } : {}),
          ...(normalized.linkedClientId ? { linkedClientId: normalized.linkedClientId } : {}),
          taxDeductible: normalized.taxDeductible,
          notes: normalized.notes,
        });
        if (saved === false || saved === null) return null;
        return typeof saved === 'string' ? saved : 'saved';
      });
      if (!res.skipped && res.value !== null) {
        setModalOpen(false);
      }
    },
    [
      form,
      speciesProfile.name,
      submitLock,
      onSaveMileageLog,
    ]
  );

  const downloadMileageTaxCsv = useCallback(async () => {
    const csv = exportMileageTaxCsv({
      logs: filteredLogs,
      shows,
      clients: clientContacts,
      currencyCode,
    });
    const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
    const yr = yearFilter === 'all' ? 'all-years' : yearFilter;
    await downloadTextFile(`${slug}-mileage-tax-${yr}.csv`, csv, 'text/csv;charset=utf-8');
  }, [filteredLogs, shows, clientContacts, currencyCode, speciesProfile.name, yearFilter]);

  const yearOptions = useMemo(() => {
    const set = new Set<string>([todayDateIso().slice(0, 4), ...availableYears]);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [availableYears]);

  return {
    activeData,
    settings,
    speciesProfile,
    mileageLogs,
    shows,
    clientContacts,
    currencyCode,
    baseId,
    availableYears,
    yearFilter,
    setYearFilter,
    purposeFilter,
    setPurposeFilter,
    searchQuery,
    setSearchQuery,
    modalOpen,
    setModalOpen,
    form,
    setForm,
    formError,
    setFormError,
    confirmDeleteId,
    setConfirmDeleteId,
    printOpen,
    setPrintOpen,
    submitLock,
    deleteLock,
    dialogRef,
    showById,
    clientById,
    summary,
    deferredSearchQuery,
    filteredLogs,
    draftPreviewBreakdown,
    reportHtml,
    handleApplyOdometerDelta,
    submitMileageEntry,
    downloadMileageTaxCsv,
    onDeleteMileageLog,
    yearOptions,
    MILEAGE_RATE_PRESETS,
    MILEAGE_TRIP_PURPOSES,
    formatCurrencyCents,
    formatReadableDate,
    closeModal,
  };
}


