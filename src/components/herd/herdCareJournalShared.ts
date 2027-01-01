/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared props and class tokens for the herd care journal.
 * PART 2 — FOR AI / DEVELOPERS: Props type and class constants moved from `HerdCareJournalContent.tsx`.
 */
import type React from 'react';
import type {
  Animal,
  CareLog,
  CareLogType,
  UltrasoundResult,
  WeightUnit,
  resolveSpeciesWeightUnit,
} from '../../domain/models';
import type { useAsyncSubmitLock } from '@utils/useAsyncSubmitLock';

export const CLASSES = {
  a: 'min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] font-mono tabular-nums',
  b: 'min-h-[44px] px-3 py-1.5 rounded-lg border border-[var(--workspace-border)] text-xs font-medium hover:bg-[var(--workspace-subtle)] inline-flex items-center gap-1 whitespace-nowrap',
  c: 'block w-full min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)]',
  d: 'min-h-[44px] px-2.5 py-1 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)]',
  e: 'p-3 rounded-lg bg-[var(--workspace-surface)] border border-[var(--workspace-border)] space-y-2',
  f: 'font-semibold text-[var(--workspace-ink)]',
  g: 'text-[11px] text-[var(--workspace-danger)]',
  h: 'text-[11px] text-[var(--workspace-muted)]',
  i: 'w-3.5 h-3.5 text-[var(--workspace-sage)]',
  j: 'block text-xs font-medium text-[var(--workspace-muted)] mb-1',
  k: 'border border-[var(--workspace-border)]',
  l: 'text-[var(--workspace-muted)]',
  m: 'bg-[var(--workspace-canvas)]',
  n: 'bg-[var(--workspace-surface)]',
  o: 'hover:bg-[var(--workspace-subtle)]',
  p: 'text-[var(--workspace-danger)]',
  q: 'min-h-[44px]',
  r: 'min-w-[44px]',
  s: 'text-[11px]',
  t: 'rounded-lg',
  u: 'flex items-center',
  v: 'border-[var(--workspace-border)]',
};

export type ShowLegRecordResult =
  | { ok: true; legCount: number }
  | { ok: false; reason: string };

export interface HerdCareJournalProps {
  activeAnimal: Animal;
  activeAnimalLogs: CareLog[];
  weightPoints: CareLog[];
  effectiveWeightUnit: ReturnType<typeof resolveSpeciesWeightUnit>;
  showLogForm: boolean;
  setShowLogForm: React.Dispatch<React.SetStateAction<boolean>>;
  logType: CareLogType;
  setLogType: React.Dispatch<React.SetStateAction<CareLogType>>;
  logDateIso: string;
  setLogDateIso: React.Dispatch<React.SetStateAction<string>>;
  logWeightInput: string;
  setLogWeightInput: React.Dispatch<React.SetStateAction<string>>;
  logWeightUnit?: WeightUnit;
  setLogWeightUnit?: React.Dispatch<React.SetStateAction<WeightUnit | null>>;
  logTitle: string;
  setLogTitle: React.Dispatch<React.SetStateAction<string>>;
  currentLegCount: number;
  onRecordShowLeg: () => Promise<ShowLegRecordResult>;
  logNotes: string;
  setLogNotes: React.Dispatch<React.SetStateAction<string>>;
  logMedicationName: string;
  setLogMedicationName: React.Dispatch<React.SetStateAction<string>>;
  logDosage: string;
  setLogDosage: React.Dispatch<React.SetStateAction<string>>;
  logAdministrationRoute: string;
  setLogAdministrationRoute: React.Dispatch<React.SetStateAction<string>>;
  logWithdrawalDays: string;
  setLogWithdrawalDays: React.Dispatch<React.SetStateAction<string>>;
  logBodyConditionScore: string;
  setLogBodyConditionScore: React.Dispatch<React.SetStateAction<string>>;
  logFamachaScore: string;
  setLogFamachaScore: React.Dispatch<React.SetStateAction<string>>;
  editingCareLogId?: string | null;
  onEditCareLog?: (log: CareLog) => void;
  logFecalEggCount: string;
  setLogFecalEggCount: React.Dispatch<React.SetStateAction<string>>;
  logUltrasoundResult: UltrasoundResult;
  setLogUltrasoundResult: React.Dispatch<React.SetStateAction<UltrasoundResult>>;
  logUltrasoundFetalCount: string;
  setLogUltrasoundFetalCount: React.Dispatch<React.SetStateAction<string>>;
  careLogSubmitLock: ReturnType<typeof useAsyncSubmitLock>;
  resetLogFields: () => void;
  submitCareLog: (event: React.FormEvent) => Promise<void>;
  visibleCareLogCount: number;
  setVisibleCareLogCount: React.Dispatch<React.SetStateAction<number>>;
  onDeleteCareLog: (id: string) => void;
  onCompareGrowthForAnimals?: (animalIds: string[]) => void;
  onOpenHealthReference?: (section?: 'all' | 'wikis' | 'pdfs') => void;
}
