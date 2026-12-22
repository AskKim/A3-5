// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The hub's leftover arms the other species suites do not touch: the cage-card
 * print buttons (one card for a pen, a sheet for everyone, plain or QR), and a chore form that must
 * not save a blank title or close itself when the save is refused.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual species hub (`src/components/__tests__/speciesDashboardResiduals.render.test.tsx`).
 *
 * `speciesDashboardHub`, `speciesDashboardCageAndShow` and `speciesDashboardScreenFlows` already own
 * the reorder/checkoff flows, cage assignment and the show editor. This file picks up what they leave
 * dark in `SpeciesDashboardScreen.tsx`:
 *   - `handlePrintCageCardsForAnimals` through the three real buttons: a pen's plain card, a pen's QR
 *     card and the header's all-housed QR sheet. Those are the arms that build the single-document
 *     title and filename, the batch title, and the QR switch;
 *   - `submitTask`'s blank-title guard, and the refused-save arm that must leave the form open.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import type { SpeciesDashboardStore } from '../speciesDashboardStoreProps';
import type { ActiveSpeciesData } from '../../hooks/workspaceStore/storeFacades';
import { activeDataFrom } from './activeSpeciesDataFixture';
import type { CageLocation, WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

// The card printers sit in the Cages block and are behind the `qr-codes` and `cage-cards` screens,
// which the shipped build can hide; these cases exercise the buttons, so the switches are forced on here.
vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  const forced = new Set(['qr-codes', 'cage-cards']);
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      forced.has(id) ? true : actual.isModuleEnabled(config, id),
  };
});

// The print buttons write the preview document into screen state; the modal receives that write as
// props. This probe records the props and mount count so each test can wait on the write itself
// instead of on the title text the modal renders.
const previewProbe = vi.hoisted(() => ({
  lastProps: null as null | {
    title?: string;
    filename?: string;
    htmlContent?: string;
    includeCageCardQr?: boolean;
    batchAnimalCount?: number;
    batchPageCount?: number;
    batchPrintOptions?: { layout?: string; includeQrCodes?: boolean };
    headerNotice?: ReactNode;
    onClose?: () => void;
  },
  mounted: 0,
}));

vi.mock('../PrintPreviewModal', async () => {
  const { useEffect } = await import('react');
  return {
    PrintPreviewModal: (props: NonNullable<typeof previewProbe.lastProps>) => {
      previewProbe.lastProps = props;
      useEffect(() => {
        previewProbe.mounted += 1;
        return () => {
          previewProbe.mounted -= 1;
        };
      }, []);
      return (
        <div role="dialog" aria-label="Print preview probe">
          <h2>{props.title}</h2>
          {props.headerNotice}
          <button type="button" onClick={() => props.onClose?.()}>
            Close preview
          </button>
        </div>
      );
    },
  };
});

Object.defineProperty(Element.prototype, 'scrollIntoView', {
  configurable: true,
  writable: true,
  value: vi.fn(),
});

const snapshot = makeCompactSampleSnapshot();
const species = snapshot.speciesProfiles[0];
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
const baseActiveData = activeDataFrom(snapshot, species.name);

type HerdAnimal = ActiveSpeciesData['animals'][number];

function animalFixture(id: string, name: string, cageLocation: string): HerdAnimal {
  return {
    ...baseActiveData.animals[0],
    id,
    name,
    cageLocation,
    tattoo: id.toUpperCase(),
    status: 'Active',
    archived: false,
    offloadedColdKey: undefined,
  };
}

function cageFixture(label: string, capacity: number): CageLocation {
  return {
    id: `cage-${label.replace(/\s+/g, '-').toLowerCase()}`,
    species: species.name,
    label,
    section: 'Barn',
    capacity,
    notes: '',
    ...timestamps,
  };
}

// Cages first, so the print buttons are on screen without scrolling or a mode switch.
const cagesFirstSettings: WorkspaceSnapshot['settings'] = {
  ...snapshot.settings,
  speciesHubBlockOrder: {
    [species.name.trim().toLowerCase()]: ['cages', 'shows', 'tasks', 'breedings', 'feed'],
  },
};

/** One pen with a single occupant (the single-card path) and one with two (the batch path). */
function housedData(): ActiveSpeciesData {
  const solo = animalFixture('animal-solo-doe', 'Solo Doe', 'Cage A');
  const pairOne = animalFixture('animal-pair-doe', 'Pair Doe', 'Cage B');
  const pairTwo = animalFixture('animal-pair-buck', 'Pair Buck', 'Cage B');
  return {
    ...baseActiveData,
    animals: [solo, pairOne, pairTwo],
    activeAnimals: [solo, pairOne, pairTwo],
    herdById: new Map([
      [solo.id, solo],
      [pairOne.id, pairOne],
      [pairTwo.id, pairTwo],
    ]),
    cages: [cageFixture('Cage A', 2), cageFixture('Cage B', 3)],
    breedings: [],
    tasks: [],
    careLogs: [],
    shows: [],
  };
}

function renderHub(options: {
  activeData?: ActiveSpeciesData;
  saveTask?: SpeciesDashboardStore['saveTask'];
} = {}) {
  const saveTask = options.saveTask ?? vi.fn<SpeciesDashboardStore['saveTask']>(async () => true);
  const store = buildDashboardStoreStub(snapshot, {
    activeSpeciesName: species.name,
    saveTask,
  });
  render(
    <SpeciesDashboardScreen
      store={store}
      snapshot={snapshot}
      activeData={options.activeData ?? baseActiveData}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenImportExportHub={vi.fn()}
      onOpenHealthReference={vi.fn()}
    />
  );
  return { saveTask };
}

afterEach(() => {
  cleanup();
  previewProbe.lastProps = null;
  previewProbe.mounted = 0;
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  vi.clearAllMocks();
});

describe('species dashboard residual cage cards', () => {
  beforeEach(() => {
    setSandboxModuleOverride('cages', 'active');
  });

  it('prints the all-housed QR sheet from the cages header', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'QR Cards' }));

    await waitFor(() => expect(previewProbe.lastProps).not.toBeNull());
    // The sheet counts every housed animal, not just the first pen that has one.
    expect(previewProbe.lastProps?.title).toMatch(/^QR Cage Cards — .*\(3\)$/);
    expect(previewProbe.lastProps?.batchAnimalCount).toBe(3);
    expect(previewProbe.lastProps?.batchPrintOptions).toMatchObject({
      layout: 'qr_cards',
      includeQrCodes: true,
    });
    expect(screen.getByText(/^QR Cage Cards — .*\(3\)$/)).toBeTruthy();
  });

  it('prints a plain card for one pen and titles it with the animal, not the pen', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'Print cage cards for Cage A' }));

    await waitFor(() => expect(previewProbe.lastProps).not.toBeNull());
    expect(previewProbe.lastProps?.title).toBe('Cage Card — Solo Doe');
    expect(previewProbe.lastProps?.filename).toBe('animal-solo-doe-cage-card.html');
    expect(screen.getByText('Cage Card — Solo Doe')).toBeTruthy();
  });

  it('prints a QR card for one pen and names the QR variant in the title', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'Print QR cage cards for Cage A' }));

    await waitFor(() => expect(previewProbe.lastProps).not.toBeNull());
    expect(previewProbe.lastProps?.title).toBe('QR Cage Card — Solo Doe');
    expect(previewProbe.lastProps?.filename).toBe('animal-solo-doe-qr-cage-card.html');
    expect(previewProbe.lastProps?.includeCageCardQr).toBe(true);
    expect(screen.getByText('QR Cage Card — Solo Doe')).toBeTruthy();
  });

  it('prints the plain all-cage-cards sheet with its count once in the title (WALK-CAGES-1)', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'Print All Cage Cards' }));

    await waitFor(() => expect(previewProbe.lastProps).not.toBeNull());
    expect(previewProbe.lastProps?.title).toBe('Cage Cards — Rabbit Facility (3)');
    expect(previewProbe.lastProps?.batchAnimalCount).toBe(3);
  });

  it('shows the real page count on the plain all-cage-cards sheet (WALK-CAGES-1)', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'Print All Cage Cards' }));

    await waitFor(() => expect(previewProbe.lastProps).not.toBeNull());
    expect(previewProbe.lastProps?.batchPageCount).toBe(1);
  });

  it('keeps the QR sheet available on the batch preview and closes it again', async () => {
    renderHub({ activeData: housedData() });

    fireEvent.click(screen.getByRole('button', { name: 'QR Cards' }));
    await waitFor(() => expect(previewProbe.mounted).toBe(1));
    expect(previewProbe.lastProps?.title).toMatch(/^QR Cage Cards — .*\(3\)$/);
    const dialog = screen.getByRole('dialog');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close preview' }));
    await waitFor(() => expect(previewProbe.mounted).toBe(0));
    expect(screen.queryByText(/^QR Cage Cards — /)).toBeNull();
  });
});

describe('species dashboard residual chore form', () => {
  it('refuses to save a chore with a blank title', async () => {
    const { saveTask } = renderHub({ activeData: { ...baseActiveData, tasks: [] } });

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    const form = screen.getByLabelText('Task title').closest('form');
    if (!form) throw new Error('No chore form rendered');

    fireEvent.submit(form);

    await Promise.resolve();
    expect(saveTask).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Task title')).toBeTruthy();
  });

  it('keeps the form and the typed title when the save is refused', async () => {
    const saveTask = vi.fn<SpeciesDashboardStore['saveTask']>(async () => false);
    renderHub({ activeData: { ...baseActiveData, tasks: [] }, saveTask });

    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }));
    fireEvent.change(screen.getByLabelText('Task title'), {
      target: { value: 'Fill the water bottles' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Task' }));

    await waitFor(() => expect(saveTask).toHaveBeenCalledTimes(1));
    const saveResult = saveTask.mock.results[0]?.value;
    expect(saveResult).toBeInstanceOf(Promise);
    await act(async () => {
      await saveResult;
    });
    expect((screen.getByLabelText('Task title') as HTMLInputElement).value).toBe(
      'Fill the water bottles'
    );
  });
});
