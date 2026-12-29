// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Suggestions Backlog screen paths: section tabs and search filters, the empty backlog notice,
 * copy/export/clear actions, composer validation and failure messages, and loading/error states.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyTextWithFallback, downloadTextFile } from '@utils/webFileActions';
import type { AdminIdeasBacklog, AdminSuggestionsServices } from '../../domain/adminPluginTypes';
import type { CapturedIdeaEntry } from '../../domain/suggestionsBacklog';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';

vi.mock('@utils/webFileActions', () => ({
  copyTextWithFallback: vi.fn(async () => 'clipboard'),
  downloadTextFile: vi.fn(async () => undefined),
}));

const IDEA: CapturedIdeaEntry = {
  id: 'idea-1',
  text: 'Add a feeding reminder to the herd screen',
  createdAtIso: '2026-12-03T09:00:00.000Z',
};

const BACKLOG = `# Test Backlog
## Current list

> History note about this backlog file.

### Priority 1: Critical safety
*Offline safety fixes*
1. **Fix crash on empty snapshot (\`CRASH-1\`)**
- **Lead:** the lead text
- plain detail text
2. **Second safety item**
### Specialized operations
3. **Third item**
`;

function makePort(over: Partial<AdminIdeasBacklog> = {}): AdminIdeasBacklog {
  return {
    load: vi.fn(async () => [IDEA]),
    save: vi.fn(async () => ({ entry: IDEA, ideas: [IDEA], truncated: false })),
    remove: vi.fn(async () => []),
    clear: vi.fn(async () => []),
    ...over,
  };
}

function renderScreen(port: AdminIdeasBacklog, backlogMarkdown = BACKLOG, onBackToAdmin = () => {}) {
  const services: AdminSuggestionsServices = {
    ideasBacklog: port,
    backlogMarkdown,
    storageFullBannerMessage: 'STORAGE FULL',
    isQuotaExceededError: () => false,
    reportStorageWriteFailure: vi.fn(),
  };
  return render(
    <SuggestionsBacklogScreen
      onBackToAdmin={onBackToAdmin}
      onOpenRecoveryBackups={vi.fn()}
      {...services}
    />
  );
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('SuggestionsBacklogScreen backlog view', () => {
  it('renders sections, items, code tags, details and the audit note', async () => {
    renderScreen(makePort());
    expect(await screen.findByText(IDEA.text)).toBeTruthy();

    expect(screen.getByRole('heading', { name: 'Priority 1: Critical safety' })).toBeTruthy();
    expect(screen.getByText('Offline safety fixes')).toBeTruthy();
    expect(screen.getByText('CRASH-1')).toBeTruthy();
    expect(screen.getByText('the lead text')).toBeTruthy();
    expect(screen.getByText('plain detail text')).toBeTruthy();
    expect(screen.getByText('Specialized operations')).toBeTruthy();
    const audit = screen.getByRole('region', { name: 'Backlog Audit History Note' });
    expect(audit.textContent).toContain('History note about this backlog file.');
    expect(screen.getByRole('tab', { name: /^Priority 1/ })).toBeTruthy();
  });

  it('filters by section tab and by title, code tag and detail text, then clears search', async () => {
    renderScreen(makePort());
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('tab', { name: /^Specialized operations/ }));
    expect(screen.getByText('Third item')).toBeTruthy();
    expect(screen.queryByText('Second safety item')).toBeNull();
    expect(screen.getByRole('tab', { name: /^Specialized operations/ }).getAttribute('aria-selected')).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: /All Sections/ }));
    const search = screen.getByLabelText('Filter backlog suggestions');

    fireEvent.change(search, { target: { value: 'crash-1' } });
    await waitFor(() => expect(screen.getByText('Fix crash on empty snapshot')).toBeTruthy());
    expect(screen.queryByText('Third item')).toBeNull();

    fireEvent.change(search, { target: { value: 'plain detail' } });
    await waitFor(() => expect(screen.getByText('Fix crash on empty snapshot')).toBeTruthy());

    fireEvent.change(search, { target: { value: 'the lead' } });
    await waitFor(() => expect(screen.getByText('Fix crash on empty snapshot')).toBeTruthy());

    fireEvent.change(search, { target: { value: 'zzzz-no-match' } });
    expect(
      await screen.findByText('No backlog items match “zzzz-no-match”.')
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByText('Third item')).toBeTruthy();
    expect((search as HTMLInputElement).value).toBe('');
  });

  it('shows the empty backlog notice when the document has no items', async () => {
    renderScreen(makePort(), '');
    expect(
      await screen.findByText('No Backlog Items Found in /docs/plans/suggestions-backlog.md')
    ).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
  });

  it('calls onBackToAdmin from the Back to Admin button', async () => {
    const onBack = vi.fn();
    renderScreen(makePort(), BACKLOG, onBack);
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('SuggestionsBacklogScreen captured idea actions', () => {
  it('copies ideas, exports Markdown and JSON, and cancels a clear', async () => {
    vi.mocked(copyTextWithFallback).mockResolvedValue('clipboard');
    vi.mocked(downloadTextFile).mockResolvedValue(undefined);
    const port = makePort();
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    expect(
      await screen.findByText('Copied 1 pending idea(s) as Markdown to clipboard.')
    ).toBeTruthy();
    await wait(300);

    fireEvent.click(screen.getByRole('button', { name: /Export \.MD/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalled());
    expect(vi.mocked(downloadTextFile).mock.calls[0][0]).toMatch(/^pedigree-captured-ideas-.*\.md$/);
    expect(vi.mocked(downloadTextFile).mock.calls[0][2]).toBe('text/markdown');
    await screen.findByText(/Downloaded pedigree-captured-ideas-.*\.md \(1 idea\(s\)\)\./);
    await wait(300);

    fireEvent.click(screen.getByRole('button', { name: /Export \.JSON/ }));
    await waitFor(() => expect(downloadTextFile).toHaveBeenCalledTimes(2));
    expect(vi.mocked(downloadTextFile).mock.calls[1][0]).toMatch(/^pedigree-captured-ideas-.*\.json$/);
    expect(vi.mocked(downloadTextFile).mock.calls[1][2]).toBe('application/json');
    await screen.findByText(/Downloaded pedigree-captured-ideas-.*\.json \(1 idea\(s\)\)\./);
    await wait(300);

    fireEvent.click(screen.getByRole('button', { name: /Clear All/ }));
    expect(screen.getByRole('group', { name: 'Confirm clearing captured ideas' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('group', { name: 'Confirm clearing captured ideas' })).toBeNull();
    expect(port.clear).not.toHaveBeenCalled();
  });

  it('confirms a clear and reports a clear or delete failure', async () => {
    const clear = vi.fn(async () => [] as CapturedIdeaEntry[]);
    const remove = vi.fn(async () => {
      throw new Error('Cannot remove');
    });
    const port = makePort({ clear, remove });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Remove captured idea/ }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe('Cannot remove');

    fireEvent.click(screen.getByRole('button', { name: /Clear All/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear All' }));
    await waitFor(() => expect(clear).toHaveBeenCalled());
    expect(await screen.findByText('Cleared all pending captured ideas from offline storage.')).toBeTruthy();
  });

  it('shows the fallback delete and clear messages for a non-Error rejection', async () => {
    const remove = vi.fn(async () => {
      throw 'plain failure';
    });
    const port = makePort({ remove });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Remove captured idea/ }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Could not remove idea.'));
  });

  it('reports a restricted clipboard and accepts execCommand as a copy', async () => {
    vi.mocked(copyTextWithFallback).mockResolvedValueOnce('unsupported');
    renderScreen(makePort());
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(
      'Clipboard access is restricted here. Use Export .MD or Export .JSON instead.'
    );
    cleanup();

    vi.mocked(copyTextWithFallback).mockResolvedValueOnce('execCommand');
    renderScreen(makePort());
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    expect(
      await screen.findByText('Copied 1 pending idea(s) as Markdown to clipboard.')
    ).toBeTruthy();
  });

  it('shows loading text while the ideas load is pending and Retry on a non-Error load failure', async () => {
    const pending = new Promise<CapturedIdeaEntry[]>(() => {});
    const load = vi.fn(() => pending);
    const { unmount } = renderScreen(makePort({ load }));
    expect(screen.getByText('Loading offline captured ideas...')).toBeTruthy();
    unmount();

    const failing = vi
      .fn()
      .mockRejectedValueOnce('offline storage unavailable')
      .mockResolvedValueOnce([IDEA]);
    const port = makePort({ load: failing });
    renderScreen(port);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load offline captured ideas/);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(IDEA.text)).toBeTruthy();
    expect(failing).toHaveBeenCalledTimes(2);
  });
});

describe('SuggestionsBacklogScreen capture composer', () => {
  it('validates text, trims an over-limit idea, and reports save errors', async () => {
    const save = vi
      .fn()
      .mockResolvedValueOnce({
        entry: { ...IDEA, text: 'x'.repeat(1000) },
        ideas: [{ ...IDEA, text: 'x'.repeat(1000) }],
        truncated: true,
      })
      .mockRejectedValueOnce(new Error('Disk offline'))
      .mockRejectedValueOnce('not an error');
    const port = makePort({ save });
    renderScreen(port);
    await screen.findByText(IDEA.text);

    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    expect(screen.getByRole('button', { name: 'New Idea' }).getAttribute('aria-expanded')).toBe('true');
    const textarea = screen.getByLabelText('Describe your suggestion or feature idea') as HTMLTextAreaElement;

    // Whitespace only: the button stays disabled and a forced submit reports the minimum length.
    fireEvent.change(textarea, { target: { value: '   ' } });
    expect((screen.getByRole('button', { name: /Submit Idea/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.submit(textarea.closest('form') as HTMLFormElement);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toBe(
      'Please enter at least 3 characters for your idea.'
    );
    expect(save).not.toHaveBeenCalled();

    // Over the limit: the counter warns and the truncated save is reported.
    fireEvent.change(textarea, { target: { value: 'x'.repeat(1050) } });
    expect(screen.getByText(/will be trimmed cleanly on save/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    await waitFor(() => expect(save).toHaveBeenCalledWith('x'.repeat(1050)));
    expect(
      await screen.findByText('Idea saved offline (trimmed to 1000 characters).')
    ).toBeTruthy();
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
    await wait(250);

    // Save fails with an Error: its message is shown.
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'A real idea' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect(await screen.findByText('Disk offline')).toBeTruthy();
    await wait(250);

    // Save fails with a non-Error value: the fallback sentence is shown.
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect(
      await screen.findByText(
        'Could not save idea to offline storage. Try freeing space or exporting existing ideas.'
      )
    ).toBeTruthy();
  });

  it('cancels and closes the composer, clearing the draft', async () => {
    renderScreen(makePort());
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    const textarea = screen.getByLabelText('Describe your suggestion or feature idea');
    fireEvent.change(textarea, { target: { value: 'Draft idea' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    const reopened = screen.getByLabelText('Describe your suggestion or feature idea') as HTMLTextAreaElement;
    expect(reopened.value).toBe('');
    fireEvent.change(reopened, { target: { value: 'Another draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Close new idea form' }));
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
  });
});
