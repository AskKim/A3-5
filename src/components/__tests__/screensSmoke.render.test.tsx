// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A mount coverage for the five largest workspace screens. These are the files that had zero
 * executable coverage while they carried the bulk of the app's statements: each mount renders the
 * real screen against the full predefined sample workspace, so the tables, summaries and empty-state
 * branches actually run instead of being skipped as unimported modules.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { EconomicsLedgerScreen } from '../EconomicsLedgerScreen';
import { BreedingScreen } from '../BreedingScreen';
import { PedigreeScreen } from '../PedigreeScreen';
import { FeedLedgerScreen } from '../FeedLedgerScreen';
import { JudgeNotebookScreen } from '../JudgeNotebookScreen';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { activeDataFrom } from './activeSpeciesDataFixture';

const snapshot = buildFullPredefinedSampleSnapshot();
const speciesName = snapshot.speciesProfiles[0].name;
const activeData = activeDataFrom(snapshot, speciesName);
const settings = snapshot.settings;
const allAnimals = snapshot.animals;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HerdScreen', () => {
  it('renders the herd against the sample workspace and opens an animal editor', async () => {
    render(
            <HerdScreen
        store={buildHerdStoreStub(snapshot, { selectedAnimalId: null })}
        snapshot={snapshot}
        activeData={activeData}
        onOpenPedigreeForAnimal={vi.fn()}
        onConsumeWithdrawalFocus={vi.fn()}
        onOpenBench={vi.fn()}
                    onOpenHealthReference={vi.fn()}
            />
    );
    expect(screen.getAllByRole('button').length).toBeGreaterThan(5);
    expect(activeData.animals.length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: `Add ${speciesName}` }));
    // The editor mounts through a lazy import; under the full suite's load the default 1 s wait
    // expires before that chunk resolves, so allow the same bound the diagnostics test uses.
    await waitFor(() => expect(screen.getByRole('dialog')).toBeTruthy(), { timeout: 5_000 });
  });
});

describe('SpeciesDashboardScreen', () => {
  it('renders the species hub with real cages, tasks and summaries', () => {
    render(
      <SpeciesDashboardScreen
        store={buildDashboardStoreStub(snapshot)}
        snapshot={snapshot}
        activeData={activeData}
        isPinned={false}
        onNavigate={vi.fn()}
        onOpenAnimal={vi.fn()}
        onOpenSettings={vi.fn()}
        onOpenImportExportHub={vi.fn()}
        onOpenHealthReference={vi.fn()}
      />
    );
    expect(screen.getByText(new RegExp(`${speciesName} Workspace Hub|${speciesName} Hub`))).toBeTruthy();
  });
});

describe('EconomicsLedgerScreen', () => {
  it('renders the economics workspace with ledger and processing sections', () => {
    render(
      <EconomicsLedgerScreen
        activeData={activeData}
        settings={settings}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveLedgerEntry={vi.fn()}
        onDeleteLedgerEntry={vi.fn()}
        onSaveProcessingLog={vi.fn()}
        onDeleteProcessingLog={vi.fn()}
        onSaveYouthProjectBook={vi.fn()}
        onDeleteYouthProjectBook={vi.fn()}
        onSaveMileageLog={vi.fn()}
        onDeleteMileageLog={vi.fn()}
        onLoadFullReceiptPhoto={vi.fn(async () => null)}
      />
    );
    expect(screen.getByText('Rabbit Economics & Yields')).toBeTruthy();
    // The category breakdown only renders when the ledger holds an expense; the sample workspace
    // has none, so this checks the ledger tab's always-on summary strip instead.
    expect(screen.getByText(/Receipt Photos/)).toBeTruthy();
    expect(screen.getByText(/Compressed WebP\/JPEG attachments/)).toBeTruthy();
  });
});

describe('BreedingScreen', () => {
  it('renders the breeding ledger and its analysis panels', () => {
    render(
      <BreedingScreen
        activeData={activeData}
        settings={settings}
        onLogBreeding={vi.fn()}
        onUpdateOutcome={vi.fn()}
        onRecalculatePostBirthTasks={vi.fn(async () => undefined)}
        onDeleteBreeding={vi.fn()}
        onConsumePreselectedGrowthAnimalIds={vi.fn()}
        onSaveTargetWeightCurve={vi.fn()}
        onUpdateSettings={vi.fn()}
      />
    );
    expect(screen.getByText(/Pairing & Cage-Side Logger/)).toBeTruthy();
    expect(screen.queryByText(/Projected Kinship/)).toBeNull();
  });
});

describe('FeedLedgerScreen', () => {
  it('renders feed inventory and lot ledger rows', () => {
    render(
      <FeedLedgerScreen
        snapshot={snapshot}
        activeData={activeData}
        settings={settings}
        onBackToHub={vi.fn()}
        onOpenAnimal={vi.fn()}
        onSaveFeedBatch={vi.fn()}
        onDeleteFeedBatch={vi.fn()}
        onLogFeedAllocation={vi.fn()}
        onDeleteFeedAllocation={vi.fn()}
        onRunBiosecurityPurge={vi.fn()}
        onUpdateSettings={vi.fn()}
        onLoadFullTagPhoto={vi.fn(async () => null)}
      />
    );
    expect(screen.getByText(/Feed Inventory/)).toBeTruthy();
    expect(screen.getAllByRole('button').length).toBeGreaterThan(3);
    expect(screen.getAllByRole('tab').length).toBeGreaterThan(0);
  });
});

describe('JudgeNotebookScreen', () => {
  it('renders the judge notebook workspace', () => {
    render(
      <JudgeNotebookScreen
        activeData={activeData}
        settings={settings}
        onBackToHub={vi.fn()}
        onUpdateSettings={vi.fn()}
        onOpenEconomics={vi.fn()}
        onSaveJudgeClub={vi.fn()}
        onDeleteJudgeClub={vi.fn()}
        onSaveJudgeAssignment={vi.fn()}
        onDeleteJudgeAssignment={vi.fn()}
        onSaveJudgeExpense={vi.fn()}
        onDeleteJudgeExpense={vi.fn()}
      />
    );
    expect(screen.getAllByText(/Judge's Notebook/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button').length).toBeGreaterThan(2);
  });
});

describe('PedigreeScreen', () => {
  it('renders the pedigree chart for a real subject', () => {
    const subject = activeData.animals[0];
    render(
      <PedigreeScreen
        activeData={activeData}
        allAnimals={allAnimals}
        speciesProfiles={snapshot.speciesProfiles}
        settings={settings}
        selectedSubjectId={subject.id}
        generations={3}
        onSelectSubject={vi.fn()}
        onChangeGenerations={vi.fn()}
        onOpenAnimalInHerd={vi.fn()}
        onToggleIncludePhotoOnPedigree={vi.fn()}
        onSaveAnimal={vi.fn()}
        onIgnoreConflicts={vi.fn()}
        onRestoreConflictAlert={vi.fn()}
        onLoadFullPhoto={vi.fn(async () => null)}
        onLoadFullPhotosBatch={vi.fn(async () => ({}))}
        onLoadPedigreeNeighborhood={vi.fn(async () => [])}
        onCheckPedigreeBranchesHaveAncestors={vi.fn(async () => ({}))}
        onUpdateBreederLogo={vi.fn()}
      />
    );
    expect(screen.getAllByRole('button').length).toBeGreaterThan(2);
    expect(document.body.textContent).toContain(subject.name);
  });
});
