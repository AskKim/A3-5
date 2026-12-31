// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: WOOL-HIDE-1: the Wool & Fiber harvest panel and its IAGARB scorecard
 * showed on every animal profile even though wool was supposed to be a switchable module. This
 * check renders the real herd screen with a stored wool harvest while `wool` ships hidden and
 * fails if the panel, its heading, controls or IAGARB words are reachable; turning wool on must
 * bring the real panel back. It also checks documents omit wool sections/columns while hidden.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * This render test sits beside the module-hidability checks (`backupExportSurfaces.render.test.tsx`,
 * `moduleGating.render.test.tsx`) rather than inside a gate that moves a threshold. The module
 * registry marks `wool` hidden; the keeper build stubs `WoolHarvestPanel` through
 * `MODULE_MOUNTED_PANELS.wool`, and `ModuleOwned` gates it at runtime.
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HerdScreen } from '../HerdScreen';
import {
  PedigreeStylePanel,
  type PedigreeStylePanelProps,
} from '../print-preview/PedigreeStylePanel';
import { buildHerdStoreStub } from './support/herdStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import {
  clearSandboxModuleOverrides,
  MODULE_STATUS,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import type { IagarbScorecard, ShowEvent, WoolHarvest } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { buildBreederShowcaseResult } from '../../domain/breederShowcase';
import { analyzeWorkspaceDataHealth, repairWorkspaceDataHealth } from '../../domain/dataHealthCheck';
import { buildPedigreePdfBytes } from '../../domain/pdf/pedigreePdf';
import { generateShareablePedigreeCardHtml } from '../../domain/shareablePedigreeCard';
import {
  buildShowEntryPlainTextSummary,
  generateShowEntryFormHtml,
  generateShowRemarkCardsHtml,
} from '@askkim/pedigree-shows/showDocuments';
import { generateFormalPedigreeHtml } from '../../domain/syncAndExports';

const subject = makeAnimal('subject-1', {
  tattoo: 'SUB-1',
  name: 'Snowdrift',
  species: 'Sheep',
  breed: 'German Angora',
  variety: 'White',
  sex: 'Female',
});

const scorecard: IagarbScorecard = {
  weightPts: 19,
  bodyTypePts: 18,
  densityLengthPts: 13.5,
  uniformityPts: 13,
  texturePts: 14,
  furnishingsPts: 8.5,
  conditionPts: 4.5,
  totalPts: 90.5,
  evaluatorName: 'E. Registrar',
  evaluationDateIso: '2026-11-10',
};

const harvest: WoolHarvest = {
  id: 'wh-1',
  species: 'Sheep',
  animalId: subject.id,
  harvestDateIso: '2026-11-10',
  shearingIntervalDays: 90,
  primeWeightGrams: 280,
  gradeWeightGrams: 80,
  harvestMethod: 'Shear',
  stapleLengthMm: 78,
  iagarbScore: scorecard,
  witnessedBy: 'E. Registrar',
  notes: 'Spring clip',
  createdAt: '2026-11-10T12:00:00.000Z',
  updatedAt: '2026-11-10T12:00:00.000Z',
};

const snapshot = makeEmptySnapshot({
  settings: makeSettings({ defaultSpecies: 'Sheep' }),
  speciesProfiles: [makeSpeciesProfile('Sheep')],
  animals: [subject],
  woolHarvests: [harvest],
});
const speciesProfile = snapshot.speciesProfiles[0];

const show: ShowEvent = {
  id: 'show-1',
  species: 'Sheep',
  name: 'County Fair',
  location: 'Exhibit Hall',
  sanctioningBody: 'ARBA',
  eventDateIso: '2026-11-20',
  entryDeadlineIso: '2026-11-10',
  enteredAnimalIds: [subject.id],
  results: [],
  notes: '',
  createdAt: '2026-11-01T12:00:00.000Z',
  updatedAt: '2026-11-01T12:00:00.000Z',
};

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.byteLength; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

function renderHerd() {
  const activeData = activeDataFrom(snapshot, speciesProfile.name);
  render(
    <HerdScreen
      store={buildHerdStoreStub(snapshot, { selectedAnimalId: subject.id })}
      snapshot={snapshot}
      activeData={activeData}
      onOpenPedigreeForAnimal={vi.fn()}
      onConsumeWithdrawalFocus={vi.fn()}
      onOpenBench={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return activeData;
}

const originalScrollIntoView = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

afterAll(() => {
  if (originalScrollIntoView) {
    Object.defineProperty(Element.prototype, 'scrollIntoView', originalScrollIntoView);
  } else {
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  }
});

beforeEach(() => {
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('WOOL-HIDE-1 — wool activity behind its own hidden module', () => {
  it('renders no Wool panel, heading, controls or IAGARB words while wool ships hidden', async () => {
    expect(MODULE_STATUS.wool).toBe('hidden');

    const activeData = renderHerd();
    // Let any lazy chunk settle: on the old tree the real panel mounted here.
    await act(async () => {
      for (let tick = 0; tick < 5; tick += 1) await Promise.resolve();
    });

    expect(screen.queryByText(/Wool \/ Fiber Harvests/i)).toBeNull();
    expect(screen.queryByText(/IAGARB/i)).toBeNull();
    expect(screen.queryByText(/Wool \/ Fiber/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Log Wool Harvest/i })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Harvest' })).toBeNull();
    expect(screen.queryByRole('button', { name: /Delete wool harvest/i })).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/\bwool\b|iagarb/i);

    // Hiding is display-only: the stored harvest is untouched.
    expect(activeData.woolHarvests).toEqual([harvest]);
    expect(JSON.stringify(snapshot.woolHarvests)).toBe(JSON.stringify([harvest]));
  });

  it('shows the real panel, its controls and IAGARB scorecard when wool is turned on', async () => {
    setSandboxModuleOverride('wool', 'active');
    renderHerd();

    expect(await screen.findByText('Wool / Fiber Harvests & IAGARB Scoring')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Log Wool Harvest/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Delete wool harvest/i })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Log Wool Harvest/i }));
    expect(screen.getByRole('button', { name: 'Save Harvest' })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Add IAGARB 7-Position Judging Scorecard/i })
    ).toBeTruthy();
  });
});

describe('WOOL-HIDE-1 — documents omit wool while the module is hidden', () => {
  it('omits wool lines, IAGARB panels and wool CSS from formal pedigrees and the PDF while hidden', () => {
    const hiddenHtml = generateFormalPedigreeHtml(
      subject,
      [subject],
      snapshot.speciesProfiles,
      snapshot.settings,
      3,
      undefined,
      { layoutPreset: 'iagarb_angora', woolHarvests: [harvest] }
    );
    expect(hiddenHtml).not.toMatch(/wool|iagarb|fiber/i);

    const shownHtml = generateFormalPedigreeHtml(
      subject,
      [subject],
      snapshot.speciesProfiles,
      snapshot.settings,
      3,
      undefined,
      { layoutPreset: 'iagarb_angora', woolHarvests: [harvest], woolModuleVisible: true }
    );
    expect(shownHtml).toContain('IAGARB German Angora Wool &amp; Evaluation Standard');
    expect(shownHtml).toContain('90.5 / 100 pts');

    const hiddenPdf = bytesToLatin1(
      buildPedigreePdfBytes({
        subject,
        allAnimals: [subject],
        speciesProfiles: snapshot.speciesProfiles,
        settings: snapshot.settings,
        generations: 3,
        printOptions: { layoutPreset: 'iagarb_angora', woolHarvests: [harvest] },
      })
    );
    expect(hiddenPdf).not.toMatch(/Wool \/ Fiber|IAGARB|Wool Pedigree/i);

    const shownPdf = bytesToLatin1(
      buildPedigreePdfBytes({
        subject,
        allAnimals: [subject],
        speciesProfiles: snapshot.speciesProfiles,
        settings: snapshot.settings,
        generations: 3,
        printOptions: {
          layoutPreset: 'iagarb_angora',
          woolHarvests: [harvest],
          woolModuleVisible: true,
        },
      })
    );
    expect(shownPdf).toContain('IAGARB German Angora');
    expect(shownPdf).toContain('Wool / Fiber:');
  });

  it('omits wool from the shareable card and breeder showcase while hidden', () => {
    const hiddenCard = generateShareablePedigreeCardHtml(
      subject,
      [subject],
      snapshot.speciesProfiles,
      snapshot.settings,
      3,
      undefined,
      { woolHarvests: [harvest] }
    );
    expect(hiddenCard).not.toMatch(/wool|iagarb|fiber/i);

    const shownCard = generateShareablePedigreeCardHtml(
      subject,
      [subject],
      snapshot.speciesProfiles,
      snapshot.settings,
      3,
      undefined,
      { woolHarvests: [harvest], woolModuleVisible: true }
    );
    expect(shownCard).toContain('Wool / Fiber:');

    const saleSubject = { ...subject, forSale: true, askingPriceCents: 10_000 };
    const saleSnapshot = makeEmptySnapshot({
      settings: snapshot.settings,
      speciesProfiles: snapshot.speciesProfiles,
      animals: [saleSubject],
      woolHarvests: [harvest],
    });
    const hiddenShowcase = buildBreederShowcaseResult(saleSnapshot, { todayIso: '2026-11-15' });
    expect(hiddenShowcase.html).not.toMatch(/wool|iagarb|fiber/i);

    const shownShowcase = buildBreederShowcaseResult(saleSnapshot, {
      todayIso: '2026-11-15',
      woolModuleVisible: true,
    });
    expect(shownShowcase.html).toContain('Wool / Fiber:');
  });

  it('omits the Fur/Wool column, totals and rubric line from show documents while hidden', () => {
    const options = {
      defaultEnterFurWool: true,
      furWoolFeePerAnimal: '2.00',
      furWoolOverrideByAnimalId: { [subject.id]: true },
    };
    const hiddenForm = generateShowEntryFormHtml(
      show,
      [subject],
      speciesProfile,
      snapshot.settings,
      options
    );
    expect(hiddenForm).not.toContain('Fur/Wool');
    expect(hiddenForm).not.toContain('Fur / Wool');

    const shownForm = generateShowEntryFormHtml(
      show,
      [subject],
      speciesProfile,
      snapshot.settings,
      { ...options, woolModuleVisible: true }
    );
    expect(shownForm).toContain('Fur/Wool');
    expect(shownForm).toContain('Fur / Wool Entries: <strong>1</strong>');

    const hiddenText = buildShowEntryPlainTextSummary(
      show,
      [subject],
      speciesProfile,
      snapshot.settings,
      options
    );
    expect(hiddenText).not.toMatch(/fur\/wool|fur \/ wool/i);

    const hiddenRemarks = generateShowRemarkCardsHtml(
      show,
      [subject],
      speciesProfile,
      snapshot.settings,
      { woolModuleVisible: false }
    );
    expect(hiddenRemarks).not.toContain('Fur / Wool Quality');

    const shownRemarks = generateShowRemarkCardsHtml(
      show,
      [subject],
      speciesProfile,
      snapshot.settings,
      { woolModuleVisible: true }
    );
    expect(shownRemarks).toContain('Fur / Wool Quality');
  });

  it('keeps stored wool harvests untouched and raises no wool health warning', () => {
    const before = JSON.stringify(snapshot);
    const report = analyzeWorkspaceDataHealth(snapshot);
    expect(
      report.issues.filter((issue) =>
        /wool/i.test(`${issue.code} ${issue.title}`)
      )
    ).toEqual([]);

    const repaired = repairWorkspaceDataHealth(snapshot);
    expect(repaired.nextSnapshot.woolHarvests).toEqual([harvest]);
    expect(JSON.stringify(snapshot)).toBe(before);
  });
});

describe('WOOL-HIDE-1 — print style panel hides the IAGARB layout', () => {
  function styleProps(): PedigreeStylePanelProps {
    return {
      breederLogoDataUrl: '',
      effectiveBreederLogoUrl: '',
      handleUploadPreviewLogo: vi.fn(),
      logoInputRef: { current: null },
      logoUploading: false,
      onChangePedigreeDocMode: vi.fn(),
      onChangePedigreePrintOptions: vi.fn(),
      onUpdateBreederLogo: vi.fn(),
      pedigreeDocMode: 'formal_certificate',
      pedigreePrintOptions: { layoutPreset: 'iagarb_angora' },
    };
  }

  it('omits the IAGARB preset and falls back to the classic layout while hidden', () => {
    render(<PedigreeStylePanel {...styleProps()} />);
    expect(document.body.textContent ?? '').not.toMatch(/iagarb/i);
    expect(
      (screen.getByLabelText('Pedigree layout preset') as HTMLSelectElement).value
    ).toBe('classic_standard');
  });

  it('offers the IAGARB preset again when wool is turned on', () => {
    setSandboxModuleOverride('wool', 'active');
    render(<PedigreeStylePanel {...styleProps()} />);
    expect(document.body.textContent ?? '').toMatch(/IAGARB German Angora/i);
  });
});
