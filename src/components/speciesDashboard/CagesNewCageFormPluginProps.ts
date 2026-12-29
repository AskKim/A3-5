/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Add Location form takes from the species hub.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `cages` plugin package. Only
 * types cross the boundary, so no host module is loaded at runtime.
 */

import type { FormEvent } from 'react';
import type { HousingUnitType } from '../../domain/models';

export interface CagesNewCageFormProps {
  cageLabel: string;
  cageCapacity: string;
  cageSection: string;
  cageUnitType: HousingUnitType | '';
  showCageAdvancedFields: boolean;
  cageFeedLotName: string;
  cageDailyRationNote: string;
  cageFeedStockRemaining: string;
  cageFeedStockUnit: string;
  cageFeedLowThreshold: string;
  cageMaintLabel: string;
  cageMaintIntervalDays: string;
  setCageLabel: (value: string) => void;
  setCageCapacity: (value: string) => void;
  setCageSection: (value: string) => void;
  setCageUnitType: (value: HousingUnitType | '') => void;
  setCageFeedLotName: (value: string) => void;
  setCageDailyRationNote: (value: string) => void;
  setCageFeedStockRemaining: (value: string) => void;
  setCageFeedStockUnit: (value: string) => void;
  setCageFeedLowThreshold: (value: string) => void;
  setCageMaintLabel: (value: string) => void;
  setCageMaintIntervalDays: (value: string) => void;
  onToggleAdvanced: () => void;
  cageSubmitLock: { isSubmitting: boolean };
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
  feedEnabled: boolean;
}
