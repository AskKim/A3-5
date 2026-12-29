// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Reports screen edge paths: species fallbacks when the active or selected species disappears,
 * printing a searched report and closing its preview, the mobile catalog return, the
 * breed-with subject picker and dismissing a CSV error.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ReportsScreen } from '../ReportsScreen';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { downloadTextFile } from '@utils/webFileActions';

vi.mock('@utils/webFileActions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/webFileActions')>()),
  downloadTextFile: vi.fn(async () => undefined),
}));

afterEach(() => {
  cleanup();
  vi.mocked(downloadTextFile).mockReset().mockResolvedValue(undefined);
  vi.restoreAllMocks();
});

function makeReportSnapshot() {
  return makeEmptySnapshot({
    settings: makeSettings({ workspaceName: 'Path Farm' }),
    speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')],
    animals: [
      makeAnimal('a1', { species: 'Rabbit', name: 'Atlas', sex: 'Male' }),
      makeAnimal('a2', { species: 'Rabbit', name: 'Ruby', sex: 'Female' }),
    ],
  });
}

describe('ReportsScreen paths', () => {
  it('says when no species exist and falls back when the active species is missing', () => {
    const empty = makeEmptySnapshot({ settings: makeSettings(), speciesProfiles: [] });
    const { unmount } = render(
      <ReportsScreen snapshot={empty} activeSpeciesName="Rabbit" speciesProfiles={[]} />
    );
    expect(screen.getByText(/No species have been added yet/)).toBeTruthy();
    unmount();

    const profiles = [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')];
    const snapshot = makeReportSnapshot();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Missing"
        speciesProfiles={profiles}
      />
    );
    expect(screen.getAllByText('Rabbit Only').length).toBeGreaterThan(0);

    cleanup();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Goat"
        speciesProfiles={[makeSpeciesProfile('Goat')]}
      />
    );
    expect(screen.getAllByText('Goat Only').length).toBeGreaterThan(0);
  });

  it('falls back to the first species when neither the selection nor the active name exists', () => {
    const snapshot = makeReportSnapshot();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Not Added"
        speciesProfiles={[makeSpeciesProfile('Rabbit')]}
      />
    );
    expect(screen.getAllByText('Rabbit Only').length).toBeGreaterThan(0);
  });

  it('keeps a surviving selected species when another species is removed', () => {
    const snapshot = makeReportSnapshot();
    const profiles = [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Goat')];
    const { rerender } = render(
      <ReportsScreen snapshot={snapshot} activeSpeciesName="Rabbit" speciesProfiles={profiles} />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Goat' }));
    expect(screen.getAllByText('Goat Only').length).toBeGreaterThan(0);

    rerender(
      <ReportsScreen
        snapshot={makeEmptySnapshot({
          settings: makeSettings(),
          speciesProfiles: [makeSpeciesProfile('Rabbit')],
          animals: snapshot.animals,
        })}
        activeSpeciesName="Rabbit"
        speciesProfiles={[makeSpeciesProfile('Rabbit')]}
      />
    );
    expect(screen.getAllByText('Rabbit Only').length).toBeGreaterThan(0);
  });

  it('prints the searched table and closes the print preview', () => {
    const snapshot = makeReportSnapshot();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Rabbit"
        speciesProfiles={snapshot.speciesProfiles}
      />
    );
    fireEvent.change(screen.getByLabelText('Search report rows'), {
      target: { value: 'Atlas' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/ }));
    expect(screen.getByRole('dialog', { name: 'Rabbit — Rabbit Roster Report' })).toBeTruthy();
    fireEvent.click(screen.getAllByLabelText('Close preview')[0]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('returns from mobile preview to the catalog and changes the breed-with subject', () => {
    const snapshot = makeReportSnapshot();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Rabbit"
        speciesProfiles={snapshot.speciesProfiles}
      />
    );
    fireEvent.click(screen.getAllByText('Breed With Compatibility Report')[0]);
    const select = document.querySelector('#breed-with-subject') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'a1' } });
    expect(select.value).toBe('a1');

    fireEvent.click(screen.getByRole('button', { name: 'All Rabbit Reports' }));
    expect(screen.getByRole('button', { name: 'All Rabbit Reports' })).toBeTruthy();
  });

  it('lets the keeper dismiss a CSV download error', async () => {
    vi.mocked(downloadTextFile).mockRejectedValueOnce(new Error('disk full'));
    const snapshot = makeReportSnapshot();
    render(
      <ReportsScreen
        snapshot={snapshot}
        activeSpeciesName="Rabbit"
        speciesProfiles={snapshot.speciesProfiles}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /Download CSV/ }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not download CSV: disk full');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });
});
