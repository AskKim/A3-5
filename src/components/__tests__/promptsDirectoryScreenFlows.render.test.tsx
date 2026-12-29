// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Prompts directory: the bundled catalogue's totals and cards, the search over filename/title/
 * summary/when-to-use, the source preview toggle, the folder-scan refresh in its added, removed,
 * unchanged, rejected, invalid and offline arms, and the empty results each section shows.
 */

import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAdminPromptsServices } from '../../app/adminViewHost';
import { PromptsDirectoryScreen } from '../PromptsDirectoryScreen';
import type { PromptCatalogEntry, PromptsCatalogManifest } from '../../domain/promptsCatalog';

const TS = '2026-01-15T12:00:00.000Z';

function makeEntry(overrides: Partial<PromptCatalogEntry> = {}): PromptCatalogEntry {
  return {
    filename: 'extra_prompt.md',
    relativePath: 'prompts/extra_prompt.md',
    title: 'Extra Prompt',
    summary: 'A small fixture prompt used by the directory suite.',
    whenToUse: 'Never in production; only the directory tests read it.',
    status: 'active',
    protectedDoNotRemove: true,
    protectionFlag: 'DO_NOT_REMOVE_WITHOUT_CONFIRMATION',
    lastEdited: null,
    lineCount: 4,
    byteLength: 64,
    rawContent: '# Extra Prompt\n\nFixture body for the source preview.',
    ...overrides,
  };
}

function manifestOf(entries: PromptCatalogEntry[]): PromptsCatalogManifest {
  return { folderPath: '/prompts', scannedAtIso: TS, entries };
}

function stubDeferredFetch() {
  let resolve!: (value: Response) => void;
  let reject!: (error: Error) => void;
  const responsePromise = new Promise<Response>((next, fail) => {
    resolve = next;
    reject = fail;
  });
  const fetchMock = vi.fn((_url?: string) => responsePromise);
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, responsePromise, resolve, reject };
}

function stubManifestFetch(body: unknown, ok = true, status = 200) {
  let markJsonRead!: () => void;
  const manifestRead = new Promise<void>((next) => {
    markJsonRead = next;
  });
  const fetchMock = vi.fn(async (_url?: string) => ({
    ok,
    status,
    json: async () => {
      markJsonRead();
      return body;
    },
  }));
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, manifestRead };
}

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as unknown as Response;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PromptsDirectoryScreen — catalogue, search and source preview', () => {
  it('renders the header, breadcrumb, totals and both sections from the bundled snapshot', () => {
    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);

    expect(screen.getByRole('heading', { name: 'Repository Prompts Directory' })).toBeTruthy();
    expect(screen.getByLabelText('Prompt folder file structure breadcrumb')).toBeTruthy();
    // Owned by Admin since IMP-296: the crumb and the back control both name Admin.
    expect(within(screen.getByRole('banner')).getByText('Admin')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Back to Development/i })).toBeNull();
    expect(screen.getByText('Bundled snapshot', { exact: false })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Active Prompts' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { name: /Old & Archived Prompts \(Reference Only\)/ })
    ).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Prompts Relocation Documentation Note' })).toBeTruthy();

    // The real /prompts tree is catalogued, so the active section lists the master prompt.
    expect(screen.getByText('Master System Prompt (Active)')).toBeTruthy();
    expect(screen.getByText('prompts/master_system_prompt.md')).toBeTruthy();
    expect(screen.getAllByText('Active Prompt').length).toBeGreaterThan(0);
  });

  it('calls back when the breeder leaves the directory', () => {
    const onBack = vi.fn();
    render(<PromptsDirectoryScreen onBackToAdmin={onBack} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Back to Admin/ }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('filters by filename, title, summary and when-to-use, and reports the shown count', () => {
    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    const search = screen.getByLabelText('Filter prompts by filename or description');

    fireEvent.change(search, { target: { value: 'master_system_prompt_old_v1' } });
    expect(screen.getByText('prompts/master_system_prompt_old_v1.md')).toBeTruthy();
    expect(screen.queryByText('prompts/master_system_prompt.md', { exact: true })).toBeNull();

    fireEvent.change(search, { target: { value: 'root-cause' } });
    expect(
      screen.getByText('Automated Crash Diagnostic & Code Remediation Prompt')
    ).toBeTruthy();

    fireEvent.change(search, { target: { value: 'historical audit and provenance' } });
    expect(screen.getByText('Master System Prompt (Archived v1)')).toBeTruthy();
  });

  it('shows a no-match sentence in each section when the search matches nothing', () => {
    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    const search = screen.getByLabelText('Filter prompts by filename or description');
    fireEvent.change(search, { target: { value: 'zzz-no-such-prompt' } });

    expect(screen.getByText('No active prompts match "zzz-no-such-prompt".')).toBeTruthy();
    expect(screen.getByText('No archived prompts match "zzz-no-such-prompt".')).toBeTruthy();
  });

  it('opens and closes a prompt source preview from its own toggle', () => {
    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    const viewButtons = screen.getAllByRole('button', { name: /View Source/ });
    expect(viewButtons.length).toBeGreaterThan(0);

    const first = viewButtons[0];
    expect(first.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(first);

    const hide = screen.getAllByRole('button', { name: /Hide Source/ })[0];
    expect(hide.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getAllByText(/\*\*Last-Edited|^#/).length).toBeGreaterThan(0);

    fireEvent.click(hide);
    expect(screen.queryAllByRole('button', { name: /Hide Source/ })).toHaveLength(0);
  });

  it('labels an archived card and its protection state', () => {
    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    expect(screen.getAllByText('Archived (Reference Only)').length).toBeGreaterThan(0);
    expect(
      screen.getAllByText('DO_NOT_REMOVE_WITHOUT_CONFIRMATION').length
    ).toBeGreaterThan(0);
  });
});

describe('PromptsDirectoryScreen — folder scan refresh', () => {
  it('shows the scanning state while the manifest request is in flight', async () => {
    const { fetchMock, responsePromise, resolve } = stubDeferredFetch();

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    const busy = screen.getByRole('button', { name: /Scanning \/prompts/ });
    expect(busy.getAttribute('aria-busy')).toBe('true');
    expect((busy as HTMLButtonElement).disabled).toBe(true);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('assets/prompts-manifest.json');
    resolve(jsonResponse(manifestOf([makeEntry()])));
    await responsePromise;
    await waitFor(() => expect(screen.getByText('Extra Prompt')).toBeTruthy());
    expect(screen.getByText(/Live \/prompts\/ scan/)).toBeTruthy();
  });

  it('reports newly detected files and switches the source to the live scan', async () => {
    const { fetchMock, manifestRead } = stubManifestFetch(
      manifestOf([
        makeEntry({ filename: 'alpha.md', relativePath: 'prompts/alpha.md', title: 'Alpha Prompt' }),
        makeEntry({ filename: 'new_prompt.md', relativePath: 'prompts/new_prompt.md' }),
      ])
    );

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('assets/prompts-manifest.json');
    await manifestRead;

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Newly detected:');
    expect(status.textContent).toContain('prompts/new_prompt.md');
    expect(status.textContent).toContain('/prompts');
    expect(screen.getByText(/Live \/prompts\/ scan/)).toBeTruthy();
    expect(screen.getByText('Alpha Prompt')).toBeTruthy();
  });

  it('reports files that are no longer present after a rescan', async () => {
    // A path the bundled snapshot already lists, so nothing counts as newly detected and every
    // other bundled file is reported as no longer present.
    const { fetchMock, manifestRead } = stubManifestFetch(
      manifestOf([
        makeEntry({
          title: 'Master Prompt Survivor',
          filename: 'master_system_prompt.md',
          relativePath: 'prompts/master_system_prompt.md',
        }),
      ])
    );

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await manifestRead;

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('No longer present:');
    expect(status.textContent).toContain('prompts/master_system_prompt_old_v1.md');
    expect(screen.getByText('Master Prompt Survivor')).toBeTruthy();
  });

  it('reports an unchanged scan on a second identical refresh', async () => {
    const entries = [makeEntry({ title: 'Stable Prompt', filename: 'stable.md', relativePath: 'prompts/stable.md' })];
    const { fetchMock, manifestRead } = stubManifestFetch(manifestOf(entries));

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await manifestRead;
    await screen.findByText('Stable Prompt');
    await waitFor(() => expect(screen.queryByRole('status')).toBeTruthy());

    // The refresh lock holds a 250 ms cooldown; wait for it to re-enable the button, not the clock.
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }) as HTMLButtonElement)
          .disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('No new scripts found.')
    );
    expect(screen.getByRole('status').textContent).toContain('1 active, 0 archived');
  });

  it('falls back to the bundled snapshot when the endpoint answers non-OK', async () => {
    const { fetchMock } = stubManifestFetch({}, false, 404);

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('The prompts folder could not be found. Check the folder path.');
    expect(screen.getByText(/Bundled snapshot/)).toBeTruthy();
    expect(screen.getByText('Master System Prompt (Active)')).toBeTruthy();
  });

  it('falls back when the manifest body is not a manifest at all', async () => {
    const { fetchMock, manifestRead } = stubManifestFetch({ nope: true });

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await manifestRead;

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Live folder endpoint unavailable');
  });

  it('falls back when the request itself rejects', async () => {
    const { fetchMock, responsePromise, reject } = stubDeferredFetch();

    render(<PromptsDirectoryScreen onBackToAdmin={vi.fn()} {...buildAdminPromptsServices()} />);
    fireEvent.click(screen.getByRole('button', { name: /Refresh \/ Check for New Prompts/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('assets/prompts-manifest.json');
    reject(new Error('offline'));
    await expect(responsePromise).rejects.toThrow('offline');

    const status = await screen.findByRole('status');
    expect(status.textContent).toContain('Live folder endpoint unavailable');
    expect(screen.getByText(/Bundled snapshot/)).toBeTruthy();
  });
});
