/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Save, delete, filter and print actions for the Mileage & Tax panel.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Builds the action handlers over the panel state and props.
 */
import { FormEvent, useCallback } from 'react';
import { foldSearchText } from '../../domain/inputSanitization';
import { SLUG_NON_ALNUM_PATTERN } from '../../domain/inputSanitization';
import {
  exportMileageTaxCsv,
} from '../../domain/mileageTaxLog';
import {
  parseDollarsToCents,
  moneyInputError,
  todayDateIso,
} from '../../domain/models';
import { normalizeMileageLog } from '../../domain/mileageTaxLog';
import { downloadTextFile } from '@utils/webFileActions';
import type { MileageTaxPanelProps } from './shared';
import type { MileageTaxPanelState } from './useMileageTaxPanelState';
export function useMileageTaxPanelActions(
  props: MileageTaxPanelProps,
  state: MileageTaxPanelState
) {
  const {
    activeData,
    settings,
    onSaveMileageLog,
  } = props;
  const { speciesProfile, mileageLogs, shows, clientContacts } = activeData;
  const {
    form,
    setForm,
    formError: _formError,
    setFormError,
    setModalOpen,
    submitLock,
    currencyCode,
    yearFilter,
    filteredLogs,
    showById,
    clientById,
  } = state;
  void _formError;
  void foldSearchText;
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
        setFormError(
          'The trip entry is missing a detail or has a wrong value. Check the date, miles, rate, destination, odometer and parking or tolls, then try again.'
        );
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
  // Resolves to a plain sentence when the file could not be saved, so the toolbar can show it
  // next to the button instead of letting the failure reach the global error toast.
  const downloadMileageTaxCsv = useCallback(async (): Promise<string | null> => {
    try {
      const csv = exportMileageTaxCsv({
        logs: filteredLogs,
        shows,
        clients: clientContacts,
        currencyCode,
      });
      const slug = speciesProfile.name.toLowerCase().replace(SLUG_NON_ALNUM_PATTERN, '-');
      const yr = yearFilter === 'all' ? 'all-years' : yearFilter;
      await downloadTextFile(`${slug}-mileage-tax-${yr}.csv`, csv, 'text/csv;charset=utf-8');
      return null;
    } catch {
      // Shown by the toolbar under the button; nothing else is logged here.
      return 'Could not save the mileage CSV file. Free some device storage, then try again.';
    }
  }, [filteredLogs, shows, clientContacts, currencyCode, speciesProfile.name, yearFilter]);
  return { submitMileageEntry, downloadMileageTaxCsv };
}
