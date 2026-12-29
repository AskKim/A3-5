/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared styles, ids and types for the species migration dialog and its parts.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Class table, select id and `SpeciesMigrationModalProps` shared by the modal and its extracted parts.
 */

import type { WorkspaceSnapshot } from '../../domain/models';
import type { SpeciesMigrationOptions } from '../../domain/speciesMigration';

export const CLASSES = {
  SHARED_CLASS_1: 'min-h-[40px] px-5 py-2 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] font-semibold hover:opacity-95 disabled:opacity-45 disabled:pointer-events-none inline-flex items-center gap-1.5',
  SHARED_CLASS_2: 'min-h-[40px] px-4 py-2 rounded-lg border border-[var(--workspace-border)] font-medium hover:bg-[var(--workspace-subtle)]',
  SHARED_CLASS_3: 'text-[var(--workspace-ink)]',
  SHARED_CLASS_4: 'text-[11px] font-medium text-[var(--workspace-sage)] underline',
  SHARED_CLASS_5: 'flex items-center justify-between gap-2',
  SHARED_CLASS_6: 'truncate font-medium text-[var(--workspace-ink)]',
  SHARED_CLASS_7: 'text-[var(--workspace-muted)] font-mono shrink-0',
  SHARED_CLASS_8: 'w-4 h-4 text-[var(--workspace-sage)] shrink-0',
  SHARED_CLASS_9: 'font-semibold text-[var(--workspace-ink)]',
};

export const SHARED_TEXT_1 = 'migration-target-species-select';

export interface SpeciesMigrationModalProps {
  snapshot: WorkspaceSnapshot;
  sourceSpecies: string;
  directAnimalIds: string[];
  mode: 'single' | 'multi-select' | 'bulk-all';
  onConfirmMigrate: (
    animalIds: string[],
    targetSpecies: string,
    options?: SpeciesMigrationOptions
  ) => Promise<void> | void;
  onClose: () => void;
}
