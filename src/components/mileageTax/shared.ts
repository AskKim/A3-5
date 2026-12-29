/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props, form state and form helpers for the Mileage & Tax panel parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Defines `MileageTaxPanelProps`, `MileageFormState`, `makeEmptyForm` and `logToFormState`.
 */
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import {
  WorkspaceSettings,
  DEFAULT_IRS_MILEAGE_RATE_CENTS,
  MileageLog,
  MileageTripPurpose,
} from '../../domain/models';
import { createMileageLogDraft } from '../../domain/mileageTaxLog';

export interface MileageTaxPanelProps {
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
  onSaveMileageLog: (
    draft: Omit<MileageLog, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => Promise<string | null> | Promise<boolean> | void;
  onDeleteMileageLog: (id: string) => Promise<void> | void;
}
export interface MileageFormState {
  id?: string;
  _rev?: number;
  dateIso: string;
  purpose: MileageTripPurpose;
  origin: string;
  destination: string;
  roundTrip: boolean;
  miles: string;
  odometerStart: string;
  odometerEnd: string;
  rateCentsPerMile: string;
  parkingAndTolls: string;
  vehicleLabel: string;
  linkedShowId: string;
  linkedClientId: string;
  taxDeductible: boolean;
  notes: string;
}
export function makeEmptyForm(): MileageFormState {
  const draft = createMileageLogDraft('Rabbit');
  return {
    dateIso: draft.dateIso,
    purpose: draft.purpose,
    origin: '',
    destination: '',
    roundTrip: true,
    miles: '',
    odometerStart: '',
    odometerEnd: '',
    rateCentsPerMile: String(DEFAULT_IRS_MILEAGE_RATE_CENTS),
    parkingAndTolls: '',
    vehicleLabel: '',
    linkedShowId: '',
    linkedClientId: '',
    taxDeductible: true,
    notes: '',
  };
}
export function logToFormState(log: MileageLog): MileageFormState {
  return {
    id: log.id,
    ...(log._rev !== undefined ? { _rev: log._rev } : {}),
    dateIso: log.dateIso,
    purpose: log.purpose,
    origin: log.origin,
    destination: log.destination,
    roundTrip: log.roundTrip,
    miles: log.miles > 0 ? String(log.miles) : '',
    odometerStart: log.odometerStart !== undefined ? String(log.odometerStart) : '',
    odometerEnd: log.odometerEnd !== undefined ? String(log.odometerEnd) : '',
    rateCentsPerMile: String(log.rateCentsPerMile),
    parkingAndTolls:
      log.parkingAndTollsCents && log.parkingAndTollsCents > 0
        ? (log.parkingAndTollsCents / 100).toFixed(2)
        : '',
    vehicleLabel: log.vehicleLabel || '',
    linkedShowId: log.linkedShowId || '',
    linkedClientId: log.linkedClientId || '',
    taxDeductible: log.taxDeductible !== false,
    notes: log.notes || '',
  };
}
