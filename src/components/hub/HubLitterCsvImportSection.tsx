/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 2D Litter Records Spreadsheet (.CSV) import card inside Import/Export → Imports,
 * including a blank template download and clear column guidance.
 * PART 2 — FOR AI / DEVELOPERS: Wraps `KindlingCsvImportCard` (embedded mode) in the Hub card style.
 */
import type { Animal, BreedingRecord } from '../../domain/models';
import { KindlingCsvImportCard } from '../breeding/KindlingCsvImportCard';
import { CLASSES } from './hubClasses';
import { HUB_CLASS_11, HUB_CLASS_7 } from './hubImportsClasses';

export interface HubLitterCsvImportSectionProps {
  animals: Animal[];
  breedings: BreedingRecord[];
  onSaveImportedBreedings: (records: BreedingRecord[]) => Promise<void>;
  onOpenBackupSection?: () => void;
}

export function HubLitterCsvImportSection({
  animals,
  breedings,
  onSaveImportedBreedings,
  onOpenBackupSection,
}: HubLitterCsvImportSectionProps) {
  return (
    <div className={`bg-[var(--workspace-surface)] ${CLASSES.a} rounded-2xl p-5 sm:p-6 space-y-3`}>
      <div className="space-y-1">
        <div className={HUB_CLASS_7}>
          2D · Litter Records Spreadsheet (CSV)
        </div>
        <h3 className={HUB_CLASS_11}>
          Import multiple breedings &amp; litters from a spreadsheet
        </h3>
      </div>
      <KindlingCsvImportCard
        animals={animals}
        breedings={breedings}
        onSave={onSaveImportedBreedings}
        onOpenRecoveryBackups={onOpenBackupSection}
        embedded
      />
    </div>
  );
}
