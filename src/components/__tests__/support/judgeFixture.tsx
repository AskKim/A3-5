// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: One shared judge-notebook workspace and screen renderer, so each extracted
 * panel has its own test file without nine copies of the fixture.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Moved here verbatim from `judgeNotebook.render.test.tsx` on 2026-12-02 (IMP-574); the builders and
 * their defaults are unchanged, only exported.
 */

import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { JudgeNotebookScreen } from '../../JudgeNotebookScreen';
import type { ActiveSpeciesData } from '../../../hooks/workspaceStore/storeFacades';
import type {
  WorkspaceSnapshot,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
} from '../../../domain/models';
import { makeAnimal, makeEmptySnapshot, makeSettings, makeSpeciesProfile } from '../../../domain/__tests__/testFixtures';
import { activeDataFrom } from '../activeSpeciesDataFixture';

const TS = '2026-01-15T12:00:00.000Z';

export const club = (overrides: Partial<JudgeClubContact> & Pick<JudgeClubContact, 'id'>): JudgeClubContact => ({
  species: 'Rabbit',
  clubName: 'Tri-County Club',
  sanctioningBody: 'ARBA',
  contactPerson: 'Dana Reed',
  roleTitle: 'Show Secretary',
  email: 'dana@example.com',
  phone: '555-0100',
  cityState: 'Springfield, IL',
  venueName: 'Fairgrounds Hall',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

export const assignment = (
  overrides: Partial<JudgeAssignment> & Pick<JudgeAssignment, 'id'>
): JudgeAssignment => ({
  species: 'Rabbit',
  showName: 'Tri-County Spring',
  clubName: 'Tri-County Club',
  sanctioningBody: 'ARBA',
  showDateIso: '2026-12-15',
  endDateIso: '',
  location: 'Springfield, IL',
  venueAddress: '100 Fair Way',
  assignmentRole: 'All-Breed Open & Youth',
  breedsAssigned: 'Holland Lop',
  bidStatus: 'Bid Submitted',
  bidSubmittedDateIso: '2026-09-01',
  bidResponseDueIso: '',
  contractStatus: 'Sent to Club',
  contractNumber: '',
  contractSignedDateIso: '',
  judgingFeeCents: 50000,
  perDiemCents: 10000,
  hotelProvided: false,
  mileageReimbursementRateCents: 0,
  estimatedMiles: 120,
  actualMiles: 0,
  feePaid: false,
  feePaidDateIso: '',
  contractTermsSummary: '',
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

export const expense = (overrides: Partial<JudgeExpense> & Pick<JudgeExpense, 'id'>): JudgeExpense => ({
  species: 'Rabbit',
  dateIso: '2026-10-01',
  category: 'Lodging / Hotel',
  description: 'Hotel stay',
  vendor: 'Fairfield Inn',
  amountCents: 18000,
  reimbursable: true,
  reimbursed: false,
  reimbursedDateIso: '',
  taxDeductible: true,
  notes: '',
  createdAt: TS,
  updatedAt: TS,
  ...overrides,
});

export function buildWorkspace(overrides: {
  judgeAssignments?: JudgeAssignment[];
  judgeClubs?: JudgeClubContact[];
  judgeExpenses?: JudgeExpense[];
  enableJudgeNotebook?: boolean;
} = {}) {
  const settings = makeSettings({
    enableJudgeNotebook: overrides.enableJudgeNotebook ?? true,
  });
  const speciesProfile = makeSpeciesProfile('Rabbit');
  const animals = [makeAnimal('a-doe', { name: 'Willow', sex: 'Female' })];
  const judgeClubs = overrides.judgeClubs ?? [club({ id: 'club-1' })];
  const judgeAssignments = overrides.judgeAssignments ?? [
    assignment({ id: 'a1', clubId: 'club-1' }),
    assignment({
      id: 'a2',
      showName: 'Autumn Harvest Show',
      showDateIso: '2026-10-01',
      endDateIso: '2026-10-02',
      actualMiles: 90,
      bidStatus: 'Completed',
      contractStatus: 'Signed by Both',
      judgingFeeCents: 40000,
      perDiemCents: 0,
    }),
    assignment({
      id: 'a3',
      showName: 'Autumn Harvest Double',
      showDateIso: '2026-10-01',
      endDateIso: '2026-10-02',
      actualMiles: 90,
      bidStatus: 'Completed',
      contractStatus: 'Signed by Both',
      judgingFeeCents: 40000,
      perDiemCents: 0,
    }),
  ];
  const judgeExpenses = overrides.judgeExpenses ?? [
    expense({ id: 'e1', assignmentId: 'a2' }),
    expense({
      id: 'e2',
      dateIso: '2026-09-20',
      category: 'Supplies / Coat',
      description: 'Judging coat',
      vendor: 'ShowTogs',
      amountCents: 9000,
      reimbursable: false,
      taxDeductible: false,
    }),
  ];
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    settings,
    speciesProfiles: [speciesProfile],
    animals,
    judgeClubs,
    judgeAssignments,
    judgeExpenses,
  });
  const activeData: ActiveSpeciesData = activeDataFrom(snapshot);;
  return { activeData, snapshot, settings };
}

export function renderJudge() {
  const { activeData, settings } = buildWorkspace();
  const spies = {
    onBackToHub: vi.fn(),
    onUpdateSettings: vi.fn(),
    onOpenEconomics: vi.fn(),
    onSaveJudgeClub: vi.fn(async () => true),
    onDeleteJudgeClub: vi.fn(),
    onSaveJudgeAssignment: vi.fn(async () => true),
    onDeleteJudgeAssignment: vi.fn(),
    onSaveJudgeExpense: vi.fn(async () => true),
    onDeleteJudgeExpense: vi.fn(),
  };
  const view = render(
    <JudgeNotebookScreen
      activeData={activeData}
      settings={settings}
      onBackToHub={spies.onBackToHub}
      onUpdateSettings={spies.onUpdateSettings}
      onOpenEconomics={spies.onOpenEconomics}
      onSaveJudgeClub={spies.onSaveJudgeClub}
      onDeleteJudgeClub={spies.onDeleteJudgeClub}
      onSaveJudgeAssignment={spies.onSaveJudgeAssignment}
      onDeleteJudgeAssignment={spies.onDeleteJudgeAssignment}
      onSaveJudgeExpense={spies.onSaveJudgeExpense}
      onDeleteJudgeExpense={spies.onDeleteJudgeExpense}
    />
  );
  return { ...spies, ...view };
}
