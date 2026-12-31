// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Captured-ideas port: the suggestions screen must load, save and clear offline ideas through the
 * injected capability instead of importing the storage module itself.
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { IdeasBacklogPort } from '../../app/ports/ideasBacklog';
import { buildAdminSuggestionsServices } from '../../app/adminViewHost';
import type { CapturedIdeaEntry } from '../../domain/suggestionsBacklog';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';

const IDEA: CapturedIdeaEntry = {
  id: 'idea-1',
  text: 'Port the diagnostics panel off the storage singletons',
  createdAtIso: '2026-11-28T00:00:00.000Z',
};

const buildPort = (over: Partial<IdeasBacklogPort> = {}): IdeasBacklogPort => ({
  load: vi.fn(async () => [IDEA]),
  save: vi.fn(async () => ({ entry: IDEA, ideas: [IDEA], truncated: false })),
  remove: vi.fn(async () => []),
  clear: vi.fn(async () => []),
  ...over,
});

const renderScreen = (port: IdeasBacklogPort, onOpenRecoveryBackups?: () => void) =>
  render(
    <SuggestionsBacklogScreen
      onBackToAdmin={() => {}}
      onOpenRecoveryBackups={onOpenRecoveryBackups}
      {...buildAdminSuggestionsServices({ ideasBacklog: port })}
    />
  );

afterEach(cleanup);

/** Waits for the port's recorded call and settles the promise that call returned. */
const waitForPortSettled = async <T,>(fn: Mock, ...args: unknown[]): Promise<T> => {
  await waitFor(() => {
    expect(fn).toHaveBeenCalled();
    if (args.length > 0) {
      expect(fn).toHaveBeenCalledWith(...args);
    }
  });
  const last = fn.mock.results[fn.mock.results.length - 1];
  if (last.type !== 'return') {
    throw new Error('The port call did not return a promise.');
  }
  return (await last.value) as T;
};

describe('captured ideas port', () => {
  it('renders the offline pending list from the injected load', async () => {
    const port = buildPort();
    renderScreen(port);

    expect(await screen.findByText(IDEA.text)).toBeTruthy();
    expect(port.load).toHaveBeenCalledTimes(1);
  });

  it('saves a new idea through the injected port and waits on the written idea', async () => {
    const saved: CapturedIdeaEntry = {
      id: 'idea-2',
      text: 'Add a feeding reminder to the herd screen',
      createdAtIso: '2026-12-03T09:00:00.000Z',
    };
    const save = vi.fn(async (_rawText: string) => ({
      entry: saved,
      ideas: [saved, IDEA],
      truncated: false,
    }));
    const port = buildPort({ save });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: saved.text },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));

    const result = await waitForPortSettled<{
      entry: CapturedIdeaEntry;
      ideas: CapturedIdeaEntry[];
      truncated: boolean;
    }>(save, saved.text);
    expect(result.entry).toEqual(saved);
    expect(await screen.findByText(saved.text)).toBeTruthy();
    expect(
      await screen.findByText('Idea sanitized and saved to your offline Pending Ideas list.')
    ).toBeTruthy();
  });

  it('removes an idea through the injected port', async () => {
    const remove = vi.fn(async () => [] as CapturedIdeaEntry[]);
    const port = buildPort({ remove });
    renderScreen(port);

    fireEvent.click(await screen.findByRole('button', { name: /remove captured idea/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Remove' }));

    const written = await waitForPortSettled<CapturedIdeaEntry[]>(remove, IDEA.id);
    expect(written).toEqual([]);
    expect(await screen.findByText(/removed idea from offline pending list/i)).toBeTruthy();
  });

  it('removes an idea through the current port after the provider changes', async () => {
    const oldRemove = vi.fn(async () => [IDEA]);
    const newRemove = vi.fn(async () => [] as CapturedIdeaEntry[]);
    const oldPort = buildPort({ remove: oldRemove });
    const newPort = buildPort({ remove: newRemove });
    const view = render(
      <SuggestionsBacklogScreen
        onBackToAdmin={() => {}}
        {...buildAdminSuggestionsServices({ ideasBacklog: oldPort })}
      />
    );
    await screen.findByText(IDEA.text);

    view.rerender(
      <SuggestionsBacklogScreen
        onBackToAdmin={() => {}}
        {...buildAdminSuggestionsServices({ ideasBacklog: newPort })}
      />
    );
    await waitFor(() => expect(newPort.load).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: /remove captured idea/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Remove' }));

    const written = await waitForPortSettled<CapturedIdeaEntry[]>(newRemove, IDEA.id);
    expect(written).toEqual([]);
    expect(oldRemove).not.toHaveBeenCalled();
  });

  it('clears the list through the injected port', async () => {
    const clear = vi.fn(async () => [] as CapturedIdeaEntry[]);
    const port = buildPort({ clear });
    renderScreen(port);

    fireEvent.click(await screen.findByRole('button', { name: /clear all|captured ideas/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Confirm Clear All' }));

    const written = await waitForPortSettled<CapturedIdeaEntry[]>(clear);
    expect(written).toEqual([]);
    expect(
      await screen.findByText('Cleared all pending captured ideas from offline storage.')
    ).toBeTruthy();
  });

  it('shows Retry after a failed ideas load and hides the empty-list sentence', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Could not load offline captured ideas.'))
      .mockResolvedValueOnce([IDEA]);
    const port = buildPort({ load });
    renderScreen(port);

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Could not load offline captured ideas.'
    );
    expect(screen.queryByText(/No pending ideas captured yet/i)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(IDEA.text)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('opens Recovery & Backups from the composer storage-full alert', async () => {
    const save = vi.fn(async () => {
      throw new Error('QuotaExceededError: browser storage is full');
    });
    const onOpenRecoveryBackups = vi.fn();
    const port = buildPort({ save });
    renderScreen(port, onOpenRecoveryBackups);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'Add a feeding reminder to the herd screen' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain("This app's storage in this browser is full.");
    fireEvent.click(screen.getByRole('button', { name: 'Open Recovery & Backups' }));
    expect(onOpenRecoveryBackups).toHaveBeenCalledTimes(1);
  });
});
