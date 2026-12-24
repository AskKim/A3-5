// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Suggestion backlog workflows: the bundled backlog's section tabs and search, the New Idea
 * composer's validation and save feedback, the clipboard/export/clear hand-offs and every
 * failure sentence the screen shows when the port or the clipboard refuses.
 */

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IdeasBacklogPortProvider, type IdeasBacklogPort } from '../../app/ports/ideasBacklog';
import type { CapturedIdeaEntry } from '../../domain/suggestionsBacklog';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';

const mocks = vi.hoisted(() => ({
  download: vi.fn(async (..._args: unknown[]) => undefined),
  copy: vi.fn(async (..._args: unknown[]) => 'clipboard' as 'clipboard' | 'unavailable'),
}));

vi.mock('@utils/webFileActions', () => ({
  downloadTextFile: (...args: unknown[]) => mocks.download(...args),
  copyTextWithFallback: (...args: unknown[]) => mocks.copy(...args),
}));

/**
 * The shipped backlog is empty by design (an empty list is its resting state), so the section
 * rendering can only be exercised against a backlog document. This replaces the bundled raw
 * document content, not any screen or parser logic.
 */
vi.mock('/docs/plans/suggestions-backlog.md?raw', () => ({
  default: [
    '# The Free Pedigree Project — Saved Suggestions Backlog',
    '',
    '> Audit note (2026-12-03): fixture backlog for the section and filter tests.',
    '',
    '---',
    '',
    '## Current App Suggestions & Remediation List (2 Remaining)',
    '',
    '### Critical Queue',
    '',
    '1. **First idea title** (`AlphaFeature.tsx`)',
    '   - **Impact:** Blocks the release checks.',
    '',
    '### Later Queue',
    '',
    '1. **Second idea title**',
    '   - Plain detail for the later queue.',
    '',
  ].join('\n'),
}));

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

const renderScreen = (port: IdeasBacklogPort) =>
  render(
    <IdeasBacklogPortProvider value={port}>
      <SuggestionsBacklogScreen onBackToAdmin={() => {}} />
    </IdeasBacklogPortProvider>
  );

const openComposer = () => fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));

const typeIdea = (text: string) =>
  fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
    target: { value: text },
  });

/**
 * Wait for a backlog port write to record its call, then settle the promise that call returned.
 * The screen holds no store: the port call and its answer are the save or clear signal the
 * rendered feedback, list and composer depend on.
 */
async function waitForWrite<T>(
  spy: IdeasBacklogPort['save'] | IdeasBacklogPort['clear'],
  callIndex = 0,
  outcome: 'resolved' | 'rejected' = 'resolved'
): Promise<T | undefined> {
  const mock = (
    spy as unknown as { mock: { calls: unknown[][]; results: Array<{ value?: unknown }> } }
  ).mock;
  await waitFor(() => expect(mock.calls.length).toBeGreaterThan(callIndex));
  const answer = mock.results[callIndex]?.value;
  expect(answer).toBeInstanceOf(Promise);
  let settled: T | undefined;
  let failure: unknown;
  await act(async () => {
    if (outcome === 'resolved') {
      settled = await (answer as Promise<T>);
    } else {
      try {
        await answer;
      } catch (error) {
        failure = error;
      }
    }
  });
  if (outcome === 'rejected') {
    expect(failure).toBeInstanceOf(Error);
  }
  return settled;
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SuggestionsBacklogScreen bundled backlog', () => {
  it('renders both sections, switches by tab and filters by search', async () => {
    renderScreen(buildPort());
    await screen.findByText(IDEA.text);

    expect(screen.getByRole('heading', { name: 'Suggestion Backlog & Idea Capture' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /All Sections \(2\)/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Critical Queue' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Later Queue' })).toBeTruthy();
    expect(screen.getByText('First idea title')).toBeTruthy();
    expect(screen.getByText('Second idea title')).toBeTruthy();
    expect(screen.getByText(/Blocks the release checks/)).toBeTruthy();
    expect(
      screen.getByRole('region', { name: 'Backlog Audit History Note' })
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Later Queue \(1\)/ }));
    expect(screen.queryByRole('heading', { name: 'Critical Queue' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Later Queue' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /All Sections/ }));
    fireEvent.change(screen.getByPlaceholderText('Filter backlog items...'), {
      target: { value: 'second' },
    });
    expect(screen.getByText('Second idea title')).toBeTruthy();
    expect(screen.queryByText('First idea title')).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('Filter backlog items...'), {
      target: { value: 'no-such-item' },
    });
    expect(screen.getByText(/No backlog items match/)).toBeTruthy();
  });

  it('explains that the bundled backlog is empty when it carries no items', async () => {
    vi.resetModules();
    vi.doMock('/docs/plans/suggestions-backlog.md?raw', () => ({ default: '' }));
    const { SuggestionsBacklogScreen: Fresh } = await import('../SuggestionsBacklogScreen');
    render(
      <IdeasBacklogPortProvider value={buildPort({ load: vi.fn(async () => []) })}>
        <Fresh onBackToAdmin={() => {}} />
      </IdeasBacklogPortProvider>
    );

    await screen.findByText(/No Backlog Items Found/);
    expect(screen.getByText(/No pending ideas captured yet/)).toBeTruthy();
    vi.doUnmock('/docs/plans/suggestions-backlog.md?raw');
  });
});

describe('SuggestionsBacklogScreen idea composer', () => {
  it('keeps submit disabled until the idea is long enough, then saves and lists it', async () => {
    const saved: CapturedIdeaEntry = {
      id: 'idea-2',
      text: 'Add a feeding reminder to the herd screen',
      createdAtIso: '2026-12-03T09:00:00.000Z',
    };
    const port = buildPort({
      save: vi.fn(async () => ({ entry: saved, ideas: [saved, IDEA], truncated: false })),
    });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    openComposer();
    const submit = screen.getByRole('button', { name: /Submit Idea/ });
    expect(submit).toHaveProperty('disabled', true);

    typeIdea('a ');
    expect(screen.getByRole('button', { name: /Submit Idea/ })).toHaveProperty(
      'disabled',
      true
    );

    typeIdea(saved.text);
    expect(screen.getByText(`${saved.text.length} / 1,000 chars`)).toBeTruthy();
    const enabled = screen.getByRole('button', { name: /Submit Idea/ });
    expect(enabled).toHaveProperty('disabled', false);
    fireEvent.click(enabled);

    const written = await waitForWrite<{
      entry: CapturedIdeaEntry;
      ideas: CapturedIdeaEntry[];
      truncated: boolean;
    }>(port.save);
    expect(port.save).toHaveBeenCalledWith(saved.text);
    expect(written?.entry).toEqual(saved);
    expect(
      screen.getByText('Idea sanitized and saved to your offline Pending Ideas list.')
    ).toBeTruthy();
    expect(screen.getByText(saved.text)).toBeTruthy();
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
  });

  it('reports a trimmed save and keeps the idea in the pending list', async () => {
    const entry: CapturedIdeaEntry = {
      id: 'idea-long',
      text: 'a'.repeat(1000),
      createdAtIso: '2026-12-03T09:05:00.000Z',
    };
    const port = buildPort({
      save: vi.fn(async () => ({ entry, ideas: [entry], truncated: true })),
    });
    renderScreen(port);

    openComposer();
    typeIdea('b'.repeat(1200));
    expect(screen.getByText(/will be trimmed cleanly on save/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));

    const written = await waitForWrite<{
      entry: CapturedIdeaEntry;
      ideas: CapturedIdeaEntry[];
      truncated: boolean;
    }>(port.save);
    expect(written?.truncated).toBe(true);
    expect(
      screen.getByText('Idea saved offline (trimmed to 1000 characters).')
    ).toBeTruthy();
  });

  it('shows the plain full-storage sentence when a quota error refuses the save', async () => {
    const quota = new Error('QuotaExceededError: storage quota exceeded');
    quota.name = 'QuotaExceededError';
    const port = buildPort({ save: vi.fn(async () => { throw quota; }) });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    openComposer();
    typeIdea('Add a bedding cost column to the economics ledger');
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));

    await waitForWrite(port.save, 0, 'rejected');
    expect(
      screen.getByText("This app's storage in this browser is full. Free some space, or export a backup first.")
    ).toBeTruthy();
  });

  it('keeps the composer open and shows the storage error when the save fails', async () => {
    const port = buildPort({
      save: vi.fn(async () => {
        throw new Error('Offline storage is full.');
      }),
    });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    openComposer();
    typeIdea('Add a bedding cost column to the economics ledger');
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));

    await waitForWrite(port.save, 0, 'rejected');
    expect(screen.getByText('Offline storage is full.')).toBeTruthy();
    expect(
      (screen.getByLabelText('Describe your suggestion or feature idea') as HTMLTextAreaElement)
        .value
    ).toBe('Add a bedding cost column to the economics ledger');
  });

  it('closes the composer without saving when cancelled', async () => {
    const port = buildPort();
    renderScreen(port);
    await screen.findByText(IDEA.text);

    openComposer();
    typeIdea('An idea that is never submitted');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
    expect(port.save).not.toHaveBeenCalled();
  });
});

describe('SuggestionsBacklogScreen pending-idea actions', () => {
  it('copies the pending ideas as markdown and reports the clipboard result', async () => {
    mocks.copy.mockResolvedValue('clipboard');
    const port = buildPort();
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));

    await waitFor(() => expect(mocks.copy).toHaveBeenCalledTimes(1));
    expect(String(mocks.copy.mock.calls[0][0])).toContain(IDEA.text);
    expect(
      await screen.findByText('Copied 1 pending idea(s) as Markdown to clipboard.')
    ).toBeTruthy();
  });

  it('explains that the clipboard is blocked and points at the exports', async () => {
    mocks.copy.mockResolvedValue('unavailable');
    renderScreen(buildPort());
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));

    expect(
      await screen.findByText(
        'Clipboard access is restricted here. Use Export .MD or Export .JSON instead.'
      )
    ).toBeTruthy();
  });

  it('exports markdown and JSON files named with the backup slug', async () => {
    renderScreen(buildPort());
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: 'Export .MD' }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(1));
    const [mdName, mdBody, mdMime] = mocks.download.mock.calls[0] as unknown as string[];
    expect(mdName).toMatch(/^pedigree-captured-ideas-.*\.md$/);
    expect(mdMime).toBe('text/markdown');
    expect(mdBody).toContain(IDEA.text);
    expect(
      await screen.findByText(new RegExp(`Downloaded ${mdName.replace(/\./g, '\\.')}`))
    ).toBeTruthy();

    // The export lock holds a short post-settle cooldown between downloads; wait for the lock to
    // release the button instead of sleeping past it.
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Export .JSON' }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Export .JSON' }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledTimes(2));
    const [jsonName, jsonBody, jsonMime] = mocks.download.mock.calls[1] as unknown as string[];
    expect(jsonName).toMatch(/^pedigree-captured-ideas-.*\.json$/);
    expect(jsonMime).toBe('application/json');
    expect(jsonBody).toContain(IDEA.text);
    expect(() => JSON.parse(jsonBody)).not.toThrow();
  });

  it('clears every pending idea through the port', async () => {
    const port = buildPort();
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    expect(port.clear).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear All' }));

    const cleared = await waitForWrite<CapturedIdeaEntry[]>(port.clear);
    expect(port.clear).toHaveBeenCalledTimes(1);
    expect(cleared).toEqual([]);
    expect(
      screen.getByText('Cleared all pending captured ideas from offline storage.')
    ).toBeTruthy();
    expect(screen.getByText(/No pending ideas captured yet/)).toBeTruthy();
  });

  it('shows the port error when the pending list cannot load', async () => {
    renderScreen(
      buildPort({
        load: vi.fn(async () => {
          throw new Error('IndexedDB is unavailable in this browser.');
        }),
      })
    );

    expect(await screen.findByText('IndexedDB is unavailable in this browser.')).toBeTruthy();
    expect(screen.getByText(/No pending ideas captured yet/)).toBeTruthy();
  });

  it('returns to the admin room from the header', async () => {
    const onBack = vi.fn();
    render(
      <IdeasBacklogPortProvider value={buildPort()}>
        <SuggestionsBacklogScreen onBackToAdmin={onBack} />
      </IdeasBacklogPortProvider>
    );
    await screen.findByText(IDEA.text);

    // Owned by Admin since IMP-296: the crumb and the back control both name Admin.
    expect(within(screen.getByRole('banner')).getByText('Admin')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Back to Development/i })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(within(screen.getByRole('banner')).getAllByText(/Suggestion Backlog/).length).toBeGreaterThan(
      0
    );
  });
});
