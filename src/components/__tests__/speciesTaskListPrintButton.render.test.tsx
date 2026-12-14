// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the keeper sees a "Print list" button on the species task list, and
 * that pressing it opens the paper copy with the open chore on it.
 * PART 2 — FOR AI / DEVELOPERS: The button's own render test (the sheet's contents are proven in
 * `src/domain/__tests__/taskListPrint.test.ts`). The preview modal is lazy, so the click is read
 * through `findByRole`.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorkspaceTask } from '../../domain/models';
import { makeSettings, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { SpeciesTaskListPrintButton } from '../speciesDashboard/SpeciesTaskListPrintButton';

const TS = '2026-12-01T00:00:00.000Z';

const TASKS: WorkspaceTask[] = [
  {
    id: 'breed',
    species: 'Rabbit',
    title: 'Breed this doe',
    category: 'Care',
    priority: 'High',
    dueDateIso: '2026-12-11',
    linkedAnimalId: 'a1',
    linkedAnimalName: 'Chestnut',
    linkedBreedingId: '',
    completed: false,
    createdAt: TS,
    updatedAt: TS,
  },
  {
    id: 'done',
    species: 'Rabbit',
    title: 'Chore already finished',
    category: 'Care',
    priority: 'Normal',
    dueDateIso: '2026-12-01',
    linkedAnimalId: '',
    linkedAnimalName: '',
    linkedBreedingId: '',
    completed: true,
    createdAt: TS,
    updatedAt: TS,
  },
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeciesTaskListPrintButton', () => {
  it('offers a Print list button and opens the paper copy of the open chores', async () => {
    render(
      <SpeciesTaskListPrintButton
        tasks={TASKS}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        settings={makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })}
      />
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Print list/i }));

    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(dialog.textContent).toContain('Rabbit Master Task List');

    const sheet = await screen.findByTitle('Rabbit Master Task List', {}, { timeout: 5000 });
    const html = sheet.getAttribute('srcdoc') ?? '';
    expect(html).toContain('Breed this doe');
    expect(html).not.toContain('Chore already finished');
  });

  it('tells a keeper to split the job when the list runs past three pages', async () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      ...TASKS[0],
      id: `chore-${index + 1}`,
      title: `Chore ${index + 1}`,
      dueDateIso: '',
      linkedAnimalId: '',
      linkedAnimalName: '',
    }));
    render(
      <SpeciesTaskListPrintButton
        tasks={many}
        speciesProfile={makeSpeciesProfile('Rabbit')}
        settings={makeSettings({ workspaceName: 'Meadowbrook Rabbitry' })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Print list/i }));

    // jsdom does not parse an iframe's srcdoc, so the sentence is read out of the sheet first and
    // then handed to the modal through the document load the browser would do itself.
    const frame = await waitFor<HTMLIFrameElement>(() => {
      const found = document.querySelector<HTMLIFrameElement>('iframe');
      if (!found?.contentDocument) throw new Error('no preview frame yet');
      return found;
    });
    const note = /<meta name="workspace-print-fit-note" content="([^"]+)" \/>/.exec(
      frame.getAttribute('srcdoc') ?? ''
    )?.[1];
    const noteText = note ?? '';
    expect(noteText).toBe(
      'This list runs to 4 pages. Tick chores off and print again for a shorter list to carry to the barn.'
    );
    frame.contentDocument!.head.innerHTML = `<meta name="workspace-print-fit-note" content="${noteText}" />`;
    fireEvent.load(frame);

    expect(await screen.findByText(noteText, {}, { timeout: 5000 })).toBeTruthy();
  });
});
