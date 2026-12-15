// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A save that fails while the keeper is scrolled down the species dashboard
 * must still say so next to the control they tapped. This checks the short line in the hutch card
 * and that a later save clears it.
 * PART 2 — FOR AI / DEVELOPERS: The store records the failure; the hutch card draws the line. The
 * page banner is out of view on a long screen, so the line has to be inside the card itself.
 */
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import type { SpeciesHubBlockId } from '../../domain/models';
import { clearSaveFailureNotice, recordSaveFailure } from '../../app/saveFailureNoticeStore';
import { setSandboxModuleOverride } from '../../app/moduleHiderIds';

const baseSnapshot = makeCompactSampleSnapshot();
const species = baseSnapshot.speciesProfiles[0];
// Cages first, so the hutch card is rendered and its id is on screen.
const blockOrder: SpeciesHubBlockId[] = ['cages', 'tasks', 'breedings'];
const snapshot = {
  ...baseSnapshot,
  settings: {
    ...baseSnapshot.settings,
    speciesHubBlockOrder: {
      [species.name.trim().toLowerCase()]: blockOrder,
    },
  },
};
const activeData = activeDataFrom(snapshot);

function renderHub() {
  render(
    <SpeciesDashboardScreen
      store={buildDashboardStoreStub(snapshot, { activeSpeciesName: species.name })}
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
}

afterEach(() => {
  act(() => clearSaveFailureNotice());
  // HIDE-CAGES-1 (b7933d269): the hutch card is behind the hidden cages module, so switch it on.
  setSandboxModuleOverride('cages', null);
  cleanup();
  vi.clearAllMocks();
});

it('species dashboard: a failed hutch save shows the short line by the hutch controls and a later save clears it', () => {
  setSandboxModuleOverride('cages', 'active');
  renderHub();
  const cagesSection = document.getElementById('species-cages-block');
  expect(cagesSection).not.toBeNull();
  expect(within(cagesSection!).queryByText(/Not saved\./)).toBeNull();

  act(() => recordSaveFailure('save location R-04'));

  // The line is drawn inside the hutch card, right under the controls that save, and announced.
  const line = within(cagesSection!).getByText(/Not saved\./);
  expect(line.closest('[role="alert"]')).not.toBeNull();
  expect(document.body.textContent).toContain('Open the warning');
  // One short line only: the same failure is not drawn a second time elsewhere on the screen.
  expect(screen.getAllByText(/Not saved\./)).toHaveLength(1);

  act(() => clearSaveFailureNotice());

  expect(within(cagesSection!).queryByText(/Not saved\./)).toBeNull();
});
