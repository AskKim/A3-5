// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Tests the Today's Wrap-Up quiet-day empty state on the species hub, and its
 * Close next step.
 * PART 2 — FOR AI / DEVELOPERS: Renders `SpeciesDashboardScreen` with an empty snapshot, opens the
 * lazy sheet from its launcher, and asserts the quiet-day sentence and Close action.
 */

import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesDashboardScreen } from '../SpeciesDashboardScreen';
import { activeDataFrom } from './activeSpeciesDataFixture';
import { buildDashboardStoreStub } from './support/dashboardStoreStub';
import { makeEmptySnapshot } from '../../domain/__tests__/testFixtures';

afterEach(cleanup);

function renderEmptyHub() {
  const snapshot = makeEmptySnapshot();
  render(
    <SpeciesDashboardScreen
      store={buildDashboardStoreStub(snapshot)}
      snapshot={snapshot}
      activeData={activeDataFrom(snapshot)}
      isPinned={false}
      onNavigate={vi.fn()}
      onOpenAnimal={vi.fn()}
      onOpenSettings={vi.fn()}
    />
  );
}

describe('Today’s Wrap-Up quiet-day empty state', () => {
  it('shows a next step and closes the sheet from the empty state', async () => {
    renderEmptyHub();

    fireEvent.click(screen.getByRole('button', { name: "Today's Wrap-Up" }));
    const dialog = await screen.findByRole('dialog', { name: "Today's Wrap-Up" });
    const emptyState = within(dialog).getByText(/Quiet day in the barn\. Close this sheet, then add or open an animal in Herd to log today's care\./).closest('div');
    expect(emptyState).toBeTruthy();

    fireEvent.click(within(emptyState as HTMLElement).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog', { name: "Today's Wrap-Up" })).toBeNull();
  });
});
