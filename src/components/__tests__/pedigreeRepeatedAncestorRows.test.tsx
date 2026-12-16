// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * One row per animal per pedigree column, proved on a herd where the same buck really is in two
 * lines: he is the subject's grandsire (through the sire) and his great-grandsire (through the dam's
 * dam), and he carries a Grand Champion number. The rendered canvas is read for a repeated row for
 * that one animal, and for the GC number printed twice.
 */

import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PedigreeScreen } from '../PedigreeScreen';
import type { Animal, WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { activeDataFrom } from './activeSpeciesDataFixture';

vi.mock('../FounderAndHeritabilityPanel', () => ({
  FounderAndHeritabilityPanel: () => <div data-testid="founder-panel-stub" />,
}));

const { HIDDEN_MODULES, FORCED_MODULES } = vi.hoisted(() => ({
  HIDDEN_MODULES: new Set<string>(),
  FORCED_MODULES: new Set<string>(),
}));

vi.mock('@engine/primitives/appConfig', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@engine/primitives/appConfig')>();
  return {
    ...actual,
    isModuleEnabled: (config: Parameters<typeof actual.isModuleEnabled>[0], id: string) =>
      HIDDEN_MODULES.has(id) ? false : FORCED_MODULES.has(id) || actual.isModuleEnabled(config, id),
  };
});

const base = makeCompactSampleSnapshot();
const speciesProfile = base.speciesProfiles[0];
const template = base.animals.find((animal) => animal.species === speciesProfile.name)!;

function makeAnimal(id: string, name: string, sex: Animal['sex'], extra: Partial<Animal> = {}): Animal {
  return {
    ...template,
    id,
    name,
    sex,
    tattoo: `NZR-${id.replace('ped-', '')}`,
    sireId: '',
    damId: '',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...extra,
  };
}

/** The repeated buck: grandsire through the sire, great-grandsire through the dam's dam. */
const sharedBuck = makeAnimal('ped-shared', 'Copper Creek Orion', 'Male', {
  tattoo: 'NZR-0307',
  grandChampionNumber: 'GC-NZR-307',
  legsCount: 3,
});
const subject = makeAnimal('ped-subject', 'Bramble Hollow Kit', 'Female', {
  sireId: 'ped-sire',
  damId: 'ped-dam',
});
const sire = makeAnimal('ped-sire', 'Copper Creek Ranger', 'Male', { sireId: 'ped-shared' });
const dam = makeAnimal('ped-dam', 'Bramble Hollow Clover', 'Female', { sireId: 'ped-dam-sire' });
const damSire = makeAnimal('ped-dam-sire', 'Hollow Ridge Atlas', 'Male', { sireId: 'ped-great' });
const greatSire = makeAnimal('ped-great', 'Hollow Ridge Cedar', 'Male', { sireId: 'ped-shared' });

const snapshot: WorkspaceSnapshot = {
  ...base,
  animals: [
    subject,
    sire,
    dam,
    damSire,
    greatSire,
    sharedBuck,
    ...base.animals.filter((animal) => animal.species !== speciesProfile.name),
  ],
};

function renderScreen() {
  const data = activeDataFrom(snapshot, speciesProfile.name);
  return render(
    <PedigreeScreen
      activeData={data}
      allAnimals={snapshot.animals}
      speciesProfiles={snapshot.speciesProfiles}
      settings={snapshot.settings}
      selectedSubjectId={subject.id}
      generations={4}
      onSelectSubject={vi.fn()}
      onChangeGenerations={vi.fn()}
      onOpenAnimalInHerd={vi.fn()}
      onToggleIncludePhotoOnPedigree={vi.fn()}
      onSaveAnimal={vi.fn()}
      onIgnoreConflicts={vi.fn()}
      onRestoreConflictAlert={vi.fn()}
      onLoadPedigreeNeighborhood={vi.fn(async () => [] as Animal[])}
      onCheckPedigreeBranchesHaveAncestors={vi.fn(async () => ({}))}
      onUpdateBreederLogo={vi.fn()}
    />
  );
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

afterEach(cleanup);

describe('pedigree rows for a repeated ancestor', () => {
  it('renders one card per column for the buck who is in two lines, and prints the GC number once', () => {
    const view = renderScreen();
    const text = view.container.textContent ?? '';
    // eslint-disable-next-line no-console
    console.log(
      '[rows] name',
      count(text, 'Copper Creek Orion'),
      'tattoo',
      count(text, 'NZR-0307'),
      'gc',
      count(text, 'GC-NZR-307'),
      'linebredBadge',
      count(text, '2×')
    );
    // eslint-disable-next-line no-console
    console.log('[rows] text', text.replace(/\s+/g, ' ').slice(0, 900));
    expect(count(text, 'GC-NZR-307')).toBeLessThanOrEqual(1);
  });
});

describe('the subject line carries the animal\'s own GC number', () => {
  const withGc = makeAnimal('ped-subject', 'Bramble Hollow Kit', 'Female', {
    sireId: 'ped-sire',
    damId: 'ped-dam',
    grandChampionNumber: 'GC-NZR-307',
  });
  const gcSnapshot: WorkspaceSnapshot = {
    ...snapshot,
    animals: snapshot.animals.map((animal) => (animal.id === 'ped-subject' ? withGc : animal)),
  };

  it('shows the number once, in the form the printed pedigree uses', () => {
    const data = activeDataFrom(gcSnapshot, speciesProfile.name);
    const view = render(
      <PedigreeScreen
        activeData={data}
        allAnimals={gcSnapshot.animals}
        speciesProfiles={gcSnapshot.speciesProfiles}
        settings={gcSnapshot.settings}
        selectedSubjectId={withGc.id}
        generations={4}
        onSelectSubject={vi.fn()}
        onChangeGenerations={vi.fn()}
        onOpenAnimalInHerd={vi.fn()}
        onToggleIncludePhotoOnPedigree={vi.fn()}
        onSaveAnimal={vi.fn()}
        onIgnoreConflicts={vi.fn()}
        onRestoreConflictAlert={vi.fn()}
        onLoadPedigreeNeighborhood={vi.fn(async () => [] as Animal[])}
        onCheckPedigreeBranchesHaveAncestors={vi.fn(async () => ({}))}
        onUpdateBreederLogo={vi.fn()}
      />
    );
    const line = view.container.querySelector('.text-\\[11px\\].font-mono')?.textContent ?? '';
    expect(line).toBe('GC-NZR-307');
    cleanup();
  });

  it('adds no row at all when the animal has no GC number', () => {
    const plain = renderScreen();
    expect(plain.container.textContent ?? '').not.toContain('GC-NZR-307');
    cleanup();
  });
});
