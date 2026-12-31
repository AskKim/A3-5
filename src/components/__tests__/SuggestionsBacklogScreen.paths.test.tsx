// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The suggestions screen's other roads: loading and failed loads, the capture
 * form's limits and errors, copy/export/delete/clear outcomes, search, section tabs and empty or
 * filtered backlogs.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Path-focused suite beside `suggestionsIdeasPort.render.test.tsx`. Drives the real screen through
 * its injected services and mocks only the browser file actions.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IdeasBacklogPort } from '../../app/ports/ideasBacklog';
import { buildAdminSuggestionsServices } from '../../app/adminViewHost';
import {
  MAX_CAPTURED_IDEA_LENGTH,
  type CapturedIdeaEntry,
} from '../../domain/suggestionsBacklog';
import { SuggestionsBacklogScreen } from '../SuggestionsBacklogScreen';

const actions = vi.hoisted(() => ({
  copyTextWithFallback: vi.fn(),
  downloadTextFile: vi.fn(),
}));

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    copyTextWithFallback: actions.copyTextWithFallback,
    downloadTextFile: actions.downloadTextFile,
  };
});

const IDEA: CapturedIdeaEntry = {
  id: 'idea-1',
  text: 'First captured idea',
  createdAtIso: '2026-11-28T00:00:00.000Z',
};
const IDEA_TWO: CapturedIdeaEntry = {
  id: 'idea-2',
  text: 'Second captured idea',
  createdAtIso: '2026-11-29T00:00:00.000Z',
};

const BACKLOG = `# Backlog

> A short audit note.

## Overview

### Priority 1: Critical Safety
*First subtitle.*

1. **Fix crash on save** (\`savePath\`)
- **Impact:** \`save\` can fail
- plain detail text
2. **Second item** (\`tag-two\`)

### Priority 2: Nice To Have
*Second subtitle.*

1. **Third thing** (\`thirdTag\`)
- plain third detail
`;

const buildPort = (over: Partial<IdeasBacklogPort> = {}): IdeasBacklogPort => ({
  load: vi.fn(async () => [IDEA]),
  save: vi.fn(async () => ({ entry: IDEA, ideas: [IDEA], truncated: false })),
  remove: vi.fn(async () => []),
  clear: vi.fn(async () => []),
  ...over,
});

function renderScreen(
  port: IdeasBacklogPort,
  options: {
    backlogMarkdown?: string;
    onBackToAdmin?: () => void;
    onOpenRecoveryBackups?: () => void;
  } = {}
) {
  return render(
    <SuggestionsBacklogScreen
      onBackToAdmin={options.onBackToAdmin ?? (() => {})}
      onOpenRecoveryBackups={options.onOpenRecoveryBackups}
      {...buildAdminSuggestionsServices({ ideasBacklog: port })}
      backlogMarkdown={options.backlogMarkdown ?? BACKLOG}
    />
  );
}

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  cleanup();
});

describe('SuggestionsBacklogScreen loading, load errors and unmount guards', () => {
  it('shows the loading row until the port resolves, then renders one pending idea', async () => {
    let resolveLoad: (ideas: CapturedIdeaEntry[]) => void = () => {};
    const port = buildPort({
      load: vi.fn(
        () =>
          new Promise<CapturedIdeaEntry[]>((resolve) => {
            resolveLoad = resolve;
          })
      ),
    });
    renderScreen(port);
    expect(screen.getByText('Loading offline captured ideas...')).toBeTruthy();
    await act(async () => {
      resolveLoad([IDEA]);
    });
    expect(await screen.findByText(IDEA.text)).toBeTruthy();
    expect(screen.getByText(/pending captured idea/)).toBeTruthy();
  });

  it('shows the generic load failure for a non-Error rejection and retries', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce('offline')
      .mockResolvedValueOnce([IDEA, IDEA_TWO]);
    renderScreen(buildPort({ load }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Could not load offline captured ideas.')
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(IDEA_TWO.text)).toBeTruthy();
  });

  it('ignores a load that settles after unmount', async () => {
    let rejectLoad: (err: unknown) => void = () => {};
    const port = buildPort({
      load: vi.fn(
        () =>
          new Promise<CapturedIdeaEntry[]>((_resolve, reject) => {
            rejectLoad = reject;
          })
      ),
    });
    const view = renderScreen(port);
    view.unmount();
    await act(async () => {
      rejectLoad(new Error('late'));
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('ignores a successful load that settles after unmount', async () => {
    let resolveLoad: (ideas: CapturedIdeaEntry[]) => void = () => {};
    const port = buildPort({
      load: vi.fn(
        () =>
          new Promise<CapturedIdeaEntry[]>((resolve) => {
            resolveLoad = resolve;
          })
      ),
    });
    const view = renderScreen(port);
    view.unmount();
    await act(async () => {
      resolveLoad([IDEA]);
    });
    expect(screen.queryByText(IDEA.text)).toBeNull();
  });

  it('renders the empty backlog message when the markdown has no items', async () => {
    renderScreen(buildPort({ load: vi.fn(async () => []) }), { backlogMarkdown: '' });
    expect(await screen.findByText(/No Backlog Items Found/)).toBeTruthy();
    expect(await screen.findByText(/No pending ideas captured yet/)).toBeTruthy();
  });
});

describe('SuggestionsBacklogScreen search, section tabs and audit note', () => {
  it('filters by title, code tag, detail text, detail lead and section tab, then clears', async () => {
    const onBackToAdmin = vi.fn();
    renderScreen(buildPort(), { onBackToAdmin });
    await screen.findByText(IDEA.text);
    expect(screen.getByText(/Backlog audit note/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(onBackToAdmin).toHaveBeenCalledTimes(1);

    const search = screen.getByLabelText('Filter backlog suggestions');
    fireEvent.change(search, { target: { value: 'savePath' } });
    await waitFor(() => expect(screen.queryByText('Second item')).toBeNull());
    expect(screen.getByText('Fix crash on save')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'impact' } });
    await waitFor(() => expect(screen.getByText('Fix crash on save')).toBeTruthy());

    fireEvent.change(search, { target: { value: 'plain third' } });
    await waitFor(() => expect(screen.getByText('Third thing')).toBeTruthy());
    expect(screen.queryByText('Fix crash on save')).toBeNull();

    fireEvent.change(search, { target: { value: 'no such suggestion' } });
    expect(await screen.findByText(/No backlog items match/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(await screen.findByText('Fix crash on save')).toBeTruthy();
    expect(screen.getByText('Third thing')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Priority 2/ }));
    expect(screen.queryByText('Fix crash on save')).toBeNull();
    expect(screen.getByText('Third thing')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /All Sections/ }));
    expect(screen.getByText('Fix crash on save')).toBeTruthy();
  });

  it('renders sections, items, code tags, details and the audit note', async () => {
    renderScreen(buildPort());
    await screen.findByText(IDEA.text);
    expect(screen.getByRole('heading', { name: 'Priority 1: Critical Safety' })).toBeTruthy();
    expect(screen.getByText('First subtitle.')).toBeTruthy();
    expect(screen.getByText('savePath')).toBeTruthy();
    expect(screen.getByText('plain detail text')).toBeTruthy();
    expect(screen.getByText(/Backlog audit note/)).toBeTruthy();
    expect(screen.getByRole('tab', { name: /^Priority 1/ })).toBeTruthy();
  });

  it('hides the section tabs when the backlog has only one section', async () => {
    renderScreen(buildPort(), {
      backlogMarkdown: '### Only Section\n1. **Alone** (`one`)\n- detail\n',
    });
    await screen.findByText(IDEA.text);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByText('Alone')).toBeTruthy();
  });
});

describe('SuggestionsBacklogScreen composer limits, errors and cancel', () => {
  it('shows length hints, over-limit text, validation errors and clears errors on typing', async () => {
    const port = buildPort();
    renderScreen(port);
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    const textarea = screen.getByLabelText('Describe your suggestion or feature idea');
    expect(screen.getByText(/characters left/)).toBeTruthy();

    fireEvent.change(textarea, { target: { value: 'a'.repeat(MAX_CAPTURED_IDEA_LENGTH + 199) } });
    expect(screen.getByText(/1 character left/)).toBeTruthy();
    fireEvent.change(textarea, { target: { value: 'x'.repeat(MAX_CAPTURED_IDEA_LENGTH + 200) } });
    expect(screen.getByText(/Field is full/)).toBeTruthy();

    fireEvent.change(textarea, { target: { value: '<script>alert(1)</script>' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect((await screen.findByRole('alert')).textContent).toContain('Please enter at least');
    expect(port.save).not.toHaveBeenCalled();
    fireEvent.change(textarea, { target: { value: 'x'.repeat(MAX_CAPTURED_IDEA_LENGTH + 1) } });
    expect(screen.getByText(/will be trimmed cleanly on save/)).toBeTruthy();

    fireEvent.change(textarea, { target: { value: 'A valid idea' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close new idea form' }));
    expect(screen.queryByLabelText('Describe your suggestion or feature idea')).toBeNull();
  });

  it('shows the trimmed save feedback when the port reports truncation', async () => {
    const save = vi.fn(async (_text: string) => ({
      entry: IDEA,
      ideas: [IDEA],
      truncated: true,
    }));
    renderScreen(buildPort({ save }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'A long idea' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect(
      await screen.findByText(`Idea saved offline (trimmed to ${MAX_CAPTURED_IDEA_LENGTH} characters).`)
    ).toBeTruthy();
  });

  it('shows an Error save failure and a non-Error save failure, and ignores a late save after unmount', async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error('disk write refused'));
    const view = renderScreen(buildPort({ save }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    const textarea = screen.getByLabelText('Describe your suggestion or feature idea');
    fireEvent.change(textarea, { target: { value: 'Save me' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('disk write refused')
    );
    view.unmount();
    cleanup();

    const saveNonError = vi.fn().mockRejectedValueOnce('offline');
    renderScreen(buildPort({ save: saveNonError }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'Save me again' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Could not save idea to offline storage')
    );
    cleanup();

    let rejectSave: (err: unknown) => void = () => {};
    const saveLate = vi.fn(
      () =>
        new Promise<{ entry: CapturedIdeaEntry; ideas: CapturedIdeaEntry[]; truncated: boolean }>(
          (_resolve, reject) => {
            rejectSave = reject;
          }
        )
    );
    const lateView = renderScreen(buildPort({ save: saveLate }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'Late idea' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Submit Idea/ }));
    await waitFor(() => expect(saveLate).toHaveBeenCalled());
    lateView.unmount();
    await act(async () => {
      rejectSave(new Error('late failure'));
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('SuggestionsBacklogScreen copy, export, delete and clear outcomes', () => {
  it('copies through clipboard and execCommand, and reports restricted clipboard', async () => {
    actions.copyTextWithFallback.mockResolvedValueOnce('clipboard');
    renderScreen(buildPort({ load: vi.fn(async () => [IDEA, IDEA_TWO]) }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    expect(await screen.findByText(/Copied 2 pending idea\(s\)/)).toBeTruthy();
    await waitFor(() => expect(actions.copyTextWithFallback).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 300));
    actions.copyTextWithFallback.mockResolvedValueOnce('execCommand');
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    await waitFor(() => expect(actions.copyTextWithFallback).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 300));
    actions.copyTextWithFallback.mockResolvedValueOnce('unavailable');
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Clipboard access is restricted')
    );
  });

  it('downloads Markdown and JSON exports and reports each download', async () => {
    actions.copyTextWithFallback.mockResolvedValue('clipboard');
    renderScreen(buildPort());
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Export \.md/ }));
    await waitFor(() => expect(actions.downloadTextFile).toHaveBeenCalledTimes(1));
    expect(actions.downloadTextFile.mock.calls[0]?.[2]).toBe('text/markdown');
    expect(await screen.findByText(/Downloaded pedigree-captured-ideas-.*\.md \(1 idea\(s\)\)/)).toBeTruthy();
    await new Promise((r) => setTimeout(r, 300));
    fireEvent.click(screen.getByRole('button', { name: /Export \.json/ }));
    await waitFor(() => expect(actions.downloadTextFile).toHaveBeenCalledTimes(2));
    expect(actions.downloadTextFile.mock.calls[1]?.[2]).toBe('application/json');
    expect(await screen.findByText(/Downloaded pedigree-captured-ideas-.*\.json \(1 idea\(s\)\)/)).toBeTruthy();
  });

  it('confirms a clear, shows the cleared message, and clears the composer draft on cancel', async () => {
    const clear = vi.fn(async () => [] as CapturedIdeaEntry[]);
    renderScreen(buildPort({ clear }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear All' }));
    await waitFor(() => expect(clear).toHaveBeenCalled());
    expect(
      await screen.findByText('Cleared all pending captured ideas from offline storage.')
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    fireEvent.change(screen.getByLabelText('Describe your suggestion or feature idea'), {
      target: { value: 'Draft idea' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'New Idea' }));
    expect(
      (screen.getByLabelText('Describe your suggestion or feature idea') as HTMLTextAreaElement).value
    ).toBe('');
  });

  it('shows delete errors for Error and non-Error rejections and ignores a late delete', async () => {
    const remove = vi.fn().mockRejectedValueOnce(new Error('delete refused'));
    renderScreen(buildPort({ remove }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Remove captured idea/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Remove' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('delete refused')
    );
    cleanup();

    const removeNonError = vi.fn().mockRejectedValueOnce('gone wrong');
    renderScreen(buildPort({ remove: removeNonError }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Remove captured idea/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Remove' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Could not remove idea.')
    );
    cleanup();

    let rejectRemove: (err: unknown) => void = () => {};
    const removeLate = vi.fn(
      () =>
        new Promise<CapturedIdeaEntry[]>((_resolve, reject) => {
          rejectRemove = reject;
        })
    );
    const view = renderScreen(buildPort({ remove: removeLate }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: /Remove captured idea/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Remove' }));
    await waitFor(() => expect(removeLate).toHaveBeenCalled());
    view.unmount();
    await act(async () => {
      rejectRemove(new Error('late'));
    });
  });

  it('cancels clear confirmation and shows Error and non-Error clear failures', async () => {
    const clear = vi
      .fn()
      .mockRejectedValueOnce(new Error('clear refused'))
      .mockRejectedValueOnce('clear broken');
    renderScreen(buildPort({ clear }));
    await screen.findByText(IDEA.text);
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('button', { name: 'Confirm Clear All' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear All' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('clear refused')
    );
    await new Promise((r) => setTimeout(r, 300));
    fireEvent.click(screen.getByRole('button', { name: 'Clear All' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Clear All' }));
    await waitFor(() => expect(clear).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Could not clear ideas.')
    );
  });
});

describe('SuggestionsBacklogScreen transient feedback timer', () => {
  it('clears the feedback after 4500 ms and clears a previous timer on a new action', async () => {
    vi.useFakeTimers();
    actions.copyTextWithFallback.mockResolvedValue('clipboard');
    renderScreen(buildPort());
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(IDEA.text)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.getByText(/Copied 1 pending idea\(s\)/)).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.click(screen.getByRole('button', { name: /Copy \/ Export Ideas/ }));
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    await act(async () => {
      vi.advanceTimersByTime(4500);
    });
    expect(screen.queryByRole('status')).toBeNull();
  });
});
