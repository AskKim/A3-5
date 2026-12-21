// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: HIDE-CROSSBREED-1: all crossbreeding controls and sentences leave the
 * keeper screens for V3, while an existing species record that carries crossbreed settings still
 * loads, saves, prints and backs up unchanged.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * The crossbreed rules are not a module of their own and are shared by staying screens and stored
 * data, so there is no new module id: the controls and sentences are hidden directly. The dead
 * fraction deduction module (`src/domain/crossbreedFractions.ts`) was deleted; stored crossbreed
 * settings and the backup/storage readers stay untouched.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesEditorModal } from '../SpeciesEditorModal';
import { AnimalEditorModal } from '../AnimalEditorModal';
import type { SpeciesProfile } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  exportWorkspaceBackupJson,
  generateFormalPedigreeHtml,
  parseWorkspaceBackupJson,
} from '../../domain/syncAndExports';
import { buildPedigreePdfBytes } from '../../domain/pdf/pedigreePdf';

const storedCrossbreed = {
  naming: 'mutt-type' as const,
  muttBreed: 'Mutt - Meat Type',
  autoPromote: false,
  pedigreeDepth: 4,
};

const crossProfile: SpeciesProfile = {
  ...makeSpeciesProfile('Rabbit'),
  crossbreed: storedCrossbreed,
};

const sire = makeAnimal('cb-sire', { name: 'Cross Sire', sex: 'Male', breed: 'New Zealand' });
const dam = makeAnimal('cb-dam', { name: 'Cross Dam', sex: 'Female', breed: 'Rex' });
const kid = makeAnimal('cb-kid', {
  name: 'Cross Kid',
  sex: 'Unknown',
  breed: 'New Zealand',
  sireId: sire.id,
  damId: dam.id,
  status: 'Junior',
});
const herd = [sire, dam, kid];

function submitSpeciesForm() {
  const form = screen.getByRole('dialog').querySelector('form');
  if (!form) throw new Error('Species editor form not found');
  fireEvent.submit(form);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HIDE-CROSSBREED-1 — keeper screens carry no crossbreed controls or sentences', () => {
  it('hides every Crossbreed Naming control and keeps the stored block on save', async () => {
    const onSave = vi.fn(async (_profile: SpeciesProfile): Promise<boolean> => true);
    render(
      <SpeciesEditorModal
        initialProfile={crossProfile}
        existingNames={['Rabbit', 'Sheep']}
        onSave={onSave}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByText(/Crossbreed Naming/i)).toBeNull();
    expect(screen.queryByText(/two breeds in its pedigree/i)).toBeNull();
    expect(screen.queryByLabelText(/^Naming$/)).toBeNull();
    expect(screen.queryByLabelText(/Mutt breed name/i)).toBeNull();
    expect(screen.queryByLabelText(/Pedigree generations/i)).toBeNull();
    expect(screen.queryByLabelText(/Promote the offspring into the breed/i)).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/crossbreed/i);

    fireEvent.change(screen.getByLabelText(/Gestation \/ Incubation/), { target: { value: '32' } });
    submitSpeciesForm();

    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const saved = onSave.mock.calls[0][0];
    expect(saved.gestationDays).toBe(32);
    expect(saved.crossbreed).toEqual(storedCrossbreed);
  });

  it('hides the breed split and crossbreed check in the animal editor', () => {
    render(
      <AnimalEditorModal
        initialAnimal={kid}
        speciesProfile={crossProfile}
        speciesAnimals={herd}
        speciesCages={[]}
        animalCareLogs={[]}
        preferredUnit="lbs_oz"
        currencyCode="USD"
        defaultBreederName="Breeder"
        defaultOwnerName="Owner"
        opfsSupported={false}
        autoOffloadRetiredToOpfs={false}
        onSave={vi.fn(async () => 'cb-kid')}
        onDelete={vi.fn(async () => undefined)}
        onClose={vi.fn()}
        onOffloadRetiredAnimal={vi.fn(async () => undefined)}
        onSetAutoOffloadRetired={vi.fn()}
      />
    );

    expect(screen.queryByText(/Crossbreed split/i)).toBeNull();
    expect(screen.queryByText(/Crossbreed check/i)).toBeNull();
    expect(screen.queryByText(/Mutt - Meat Type/i)).toBeNull();
    expect(document.body.textContent ?? '').not.toMatch(/crossbreed/i);
  });

  it('prints the stored breed, not a crossbreed name, in the pedigree HTML and PDF', () => {
    const settings = makeSettings();
    const html = generateFormalPedigreeHtml(kid, herd, [crossProfile], settings, 3);
    expect(html).toContain('Breed &amp; Variety:</strong> New Zealand');
    expect(html).not.toMatch(/Mutt - Meat Type|New Zealand x Rex/);

    const pdf = new TextDecoder('latin1').decode(
      buildPedigreePdfBytes({
        subject: kid,
        allAnimals: herd,
        speciesProfiles: [crossProfile],
        settings,
        generations: 3,
      })
    );
    expect(pdf).toContain('New Zealand');
    expect(pdf).not.toMatch(/Mutt - Meat Type|New Zealand x Rex/);
  });

  it('keeps the stored crossbreed block unchanged through a backup export and restore', () => {
    const snapshot = makeEmptySnapshot({
      settings: makeSettings(),
      speciesProfiles: [crossProfile],
      animals: herd,
    });
    const parsed = parseWorkspaceBackupJson(exportWorkspaceBackupJson(snapshot), makeSettings());
    const restored = parsed.speciesProfiles.find((profile) => profile.name === 'Rabbit');
    expect(restored?.crossbreed).toEqual(storedCrossbreed);
  });
});
