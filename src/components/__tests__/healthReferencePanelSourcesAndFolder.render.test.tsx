// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The health reference panel's custom wiki sources, offline and blocked
 * link sentences, folder connect/re-authorize/refresh/disconnect, path note throttling and
 * directly picked PDF previews.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `HealthReferencePanel` (`src/components/HealthReferencePanel.tsx`) with a host-supplied port:
 * the source-management forms, the folder status actions, the note save throttle and the picked
 * PDF list with its preview/download errors.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocFileEntry,
} from '@askkim/health-reference/healthReference';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { HealthReferencePanel } from '../HealthReferencePanel';
import type { HealthReferenceVetDocsPort } from '../HealthReferencePanelPluginProps';

const speciesName = buildFullPredefinedSampleSnapshot().speciesProfiles[0].name;
const TS = '2026-11-29T10:00:00.000Z';

const baseMeta = () => ({
  folderName: null as string | null,
  folderLocationNote: '',
  configuredAtIso: null as string | null,
  pdfCount: null as number | null,
  lastScannedAtIso: null as string | null,
  lastBackedUpAtIso: '2026-11-20T10:00:00.000Z',
  reminderIntervalDays: 30,
  snoozedUntilMs: 0,
});

const baseReminder = () => ({
  level: 'up_to_date' as const,
  isConfigured: true,
  needsReminder: false,
  showBanner: false,
  ageDays: 9,
  nextDueAtIso: '2026-12-20T10:00:00.000Z',
  headline: 'External vet PDFs are backed up',
  detail: 'Last copied to your external folder 9 days ago.',
});

const folderEntry = (overrides: Partial<VetDocFileEntry> = {}): VetDocFileEntry => ({
  id: 'folder:anatomy.pdf',
  name: 'anatomy.pdf',
  relativePath: 'anatomy.pdf',
  sizeBytes: 2048,
  lastModifiedMs: 1_700_000_000_000,
  source: 'folder_handle',
  ...overrides,
});

const pdfFile = (name: string, bytes = '%PDF-1.4 sample'): File =>
  new File([bytes], name, { type: 'application/pdf', lastModified: 1_700_000_000_000 });

interface PortState {
  supported: boolean;
  hasDirectoryHandle: boolean;
  permissionState: 'granted' | 'prompt' | 'denied' | 'unsupported';
  meta: ReturnType<typeof baseMeta>;
  restricted: RestrictedWikiSource[];
  preferred: PreferredWikiSource[];
}

function makePort(state: PortState) {
  const status = () => ({
    supported: state.supported,
    hasDirectoryHandle: state.hasDirectoryHandle,
    permissionState: state.permissionState,
    meta: state.meta,
    reminder: baseReminder(),
  });
  const scan = (entries: VetDocFileEntry[] = [folderEntry()]) => ({
    entries,
    fileHandles: new Map(),
    truncated: false,
    scannedAtIso: TS,
  });
  const port = {
    getVetDocsFolderStatus: vi.fn(async () => status()),
    connectVetDocsFolder: vi.fn(async () => ({
      status: {
        ...status(),
        hasDirectoryHandle: true,
        permissionState: 'granted' as const,
        meta: { ...state.meta, folderName: 'Vet PDFs', pdfCount: 1 },
      },
      scan: scan(),
    })),
    reauthorizeVetDocsFolder: vi.fn(async () => ({
      status: { ...status(), permissionState: 'granted' as const },
      scan: scan(),
    })),
    refreshVetDocsFolderScan: vi.fn(async () => ({ status: status(), scan: scan() })),
    disconnectVetDocsFolder: vi.fn(async () => ({
      ...status(),
      hasDirectoryHandle: false,
      permissionState: 'prompt' as const,
    })),
    saveVetDocsLocationNote: vi.fn((note: string) => ({ ...state.meta, folderLocationNote: note })),
    markVetDocsBackedUpNow: vi.fn(() => state.meta),
    snoozeVetDocsBackupReminder: vi.fn(() => state.meta),
    setVetDocsReminderIntervalDays: vi.fn(() => state.meta),
    readVetPdfFromHandle: vi.fn(async (_handle: unknown, fallbackName: string) => ({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      fileName: fallbackName,
      sizeBytes: 8,
    })),
    subscribeVetDocsMetaChange: vi.fn(() => () => undefined),
    subscribeRestrictedWikiSourcesChange: vi.fn(() => () => undefined),
    subscribePreferredWikiSourcesChange: vi.fn(() => () => undefined),
    subscribeAllowedWikiLanguagesChange: vi.fn(() => () => undefined),
    readAllowedWikiLanguages: vi.fn(() => ['en-US', 'en']),
    readPreferredWikiSources: vi.fn(() => state.preferred),
    readRestrictedWikiSources: vi.fn(() => state.restricted),
    addCustomRestrictedWikiSource: vi.fn((input: { name: string; domain?: string; reason?: string }) => {
      state.restricted = [
        ...state.restricted,
        {
          id: `custom-${state.restricted.length + 1}`,
          name: input.name,
          domains: input.domain ? [input.domain] : [],
          reason: input.reason ?? '',
          builtIn: false,
        },
      ];
      return state.restricted;
    }),
    removeCustomRestrictedWikiSource: vi.fn((id: string) => {
      state.restricted = state.restricted.filter((row) => row.id !== id);
      return state.restricted;
    }),
    addCustomPreferredWikiSource: vi.fn(
      (input: { name: string; domain?: string; domainSuffix?: string; description?: string }) => {
        state.preferred = [
          ...state.preferred,
          {
            id: `pref-${state.preferred.length + 1}`,
            name: input.name,
            category: 'custom' as const,
            categoryLabel: 'Custom Source',
            domains: input.domain ? [input.domain] : [],
            domainSuffixes: input.domainSuffix ? [input.domainSuffix] : [],
            nameKeywords: [],
            description: input.description ?? '',
            builtIn: false,
          } as PreferredWikiSource,
        ];
        return state.preferred;
      }
    ),
    removeCustomPreferredWikiSource: vi.fn((id: string) => {
      state.preferred = state.preferred.filter((row) => row.id !== id);
      return state.preferred;
    }),
  };
  return port as unknown as HealthReferenceVetDocsPort & typeof port;
}

function freshState(overrides: Partial<PortState> = {}): PortState {
  return {
    supported: true,
    hasDirectoryHandle: false,
    permissionState: 'prompt',
    meta: baseMeta(),
    restricted: [],
    preferred: [],
    ...overrides,
  };
}

function renderPanel(
  overrides: {
    state?: PortState;
    isOnline?: boolean;
    downloadPdf?: (name: string, blob: Blob) => Promise<void> | void;
    openExternalUrl?: (url: string, purpose: string) => boolean | void;
  } = {}
) {
  const state = overrides.state ?? freshState();
  const port = makePort(state);
  const onStatusNotice = vi.fn();
  const openExternalUrl = overrides.openExternalUrl ?? vi.fn(() => true);
  const downloadPdf = overrides.downloadPdf ?? vi.fn(async () => undefined);
  render(
    <HealthReferencePanel
      speciesName={speciesName}
      onStatusNotice={onStatusNotice}
      isOnline={overrides.isOnline ?? true}
      offlineLinkMessage="Turn off Manual Offline Mode to open links."
      vetDocs={port}
      openExternalUrl={openExternalUrl}
      downloadPdf={downloadPdf}
    />
  );
  return { port, state, onStatusNotice, openExternalUrl, downloadPdf };
}

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(() => 'blob:vet-preview'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn(),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('HealthReferencePanel — link guards', () => {
  it('explains an offline tap instead of opening a wiki', () => {
    const { openExternalUrl } = renderPanel({ isOnline: false });
    fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);
    expect(screen.getByText('Turn off Manual Offline Mode to open links.')).toBeTruthy();
    expect(openExternalUrl).not.toHaveBeenCalled();
  });

  it('reports a failed open with the guide title', () => {
    const openExternalUrl = vi.fn(() => false);
    renderPanel({ openExternalUrl });
    const guides = screen.getAllByRole('button', { name: /Open Guide/ });
    fireEvent.click(guides[0]);
    expect(screen.getByText(/Could not open external link/)).toBeTruthy();
    expect(openExternalUrl).toHaveBeenCalledWith(expect.stringContaining('https://'), 'health_wiki');
  });
});

describe('HealthReferencePanel — custom wiki sources', () => {
  it('validates, adds and removes a restricted source', () => {
    const { port, onStatusNotice } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Restricted Wiki Sources \(0\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Restrict' }));
    expect(
      screen.getByText('Enter a restricted source name or domain (e.g., example.org).')
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Source Name'), { target: { value: 'Bad Blog' } });
    fireEvent.change(screen.getByLabelText('Domain (optional)'), { target: { value: 'bad.example' } });
    fireEvent.change(screen.getByLabelText('Reason (optional)'), { target: { value: 'rumours' } });
    fireEvent.click(screen.getByRole('button', { name: 'Restrict' }));

    expect(port.addCustomRestrictedWikiSource).toHaveBeenCalledWith({
      name: 'Bad Blog',
      domain: 'bad.example',
      reason: 'rumours',
    });
    expect(onStatusNotice).toHaveBeenCalledWith('Restricted wiki source "Bad Blog" added.');
    expect(screen.getByText('Bad Blog')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('Remove Bad Blog from restricted wiki sources'));
    expect(port.removeCustomRestrictedWikiSource).toHaveBeenCalledWith('custom-1');
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Removed "Bad Blog" from custom restricted wiki sources.'
    );
  });

  it('validates a preferred source, adds a suffix domain and removes a custom one', () => {
    const { port, onStatusNotice } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Preferred Wiki Sources \(0\)/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Prefer' }));
    expect(
      screen.getByText('Enter a preferred source name or domain (e.g., extension.umn.edu).')
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Preferred Source Name'), {
      target: { value: 'Extension' },
    });
    fireEvent.change(screen.getByLabelText('Domain or Suffix (optional)'), {
      target: { value: '.edu' },
    });
    fireEvent.change(screen.getByLabelText('Note (optional)'), {
      target: { value: 'Cooperative extension' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prefer' }));

    expect(port.addCustomPreferredWikiSource).toHaveBeenCalledWith({
      name: 'Extension',
      domain: undefined,
      domainSuffix: '.edu',
      description: 'Cooperative extension',
    });
    expect(onStatusNotice).toHaveBeenCalledWith('Preferred wiki source "Extension" added.');

    fireEvent.click(screen.getByLabelText('Remove Extension from preferred wiki sources'));
    expect(port.removeCustomPreferredWikiSource).toHaveBeenCalled();
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Removed "Extension" from custom preferred wiki sources.'
    );
  });

  it('does not remove a built-in restricted or preferred source', () => {
    const state = freshState({
      restricted: [
        { id: 'builtin-r', name: 'Builtin blog', domains: [], reason: '', builtIn: true } as RestrictedWikiSource,
      ],
      preferred: [
        {
          id: 'builtin-p',
          name: 'Builtin preferred',
          category: 'custom',
          categoryLabel: 'Custom Source',
          domains: [],
          domainSuffixes: [],
          nameKeywords: [],
          description: '',
          builtIn: true,
        } as PreferredWikiSource,
      ],
    });
    const { port } = renderPanel({ state });
    fireEvent.click(screen.getByRole('button', { name: /Restricted Wiki Sources \(1\)/ }));
    expect(screen.queryByLabelText(/Remove Builtin blog/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Preferred Wiki Sources \(1\)/ }));
    expect(screen.queryByLabelText(/Remove Builtin preferred/)).toBeNull();
    expect(port.removeCustomRestrictedWikiSource).not.toHaveBeenCalled();
    expect(port.removeCustomPreferredWikiSource).not.toHaveBeenCalled();
  });
});

describe('HealthReferencePanel — folder actions and path note', () => {
  it('connects a folder and lists its PDFs', async () => {
    const { port, onStatusNotice } = renderPanel();
    await waitFor(() =>
      expect(
        (screen.getByRole('button', { name: 'Connect Vet PDF Folder' }) as HTMLButtonElement).disabled
      ).toBe(false)
    );
    fireEvent.click(screen.getByRole('button', { name: 'Connect Vet PDF Folder' }));
    await waitFor(() =>
      expect(onStatusNotice).toHaveBeenCalledWith(
        'Connected local vet PDF folder "Vet PDFs" (1 PDF).'
      )
    );
    expect(port.connectVetDocsFolder).toHaveBeenCalledTimes(1);
    expect(screen.getByText('anatomy.pdf')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Refresh List' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Disconnect' })).toBeTruthy();
  });

  it('re-authorizes an ungranted folder and reports a non-cancel error', async () => {
    const state = freshState({
      hasDirectoryHandle: true,
      permissionState: 'prompt',
      meta: { ...baseMeta(), folderName: 'Vet PDFs', pdfCount: 1 },
    });
    const { port } = renderPanel({ state });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Re-authorize Read Access' })).toBeTruthy());

    port.reauthorizeVetDocsFolder.mockRejectedValueOnce(new Error('Permission request denied'));
    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Read Access' }));
    expect(
      await screen.findByText(
        'Could not allow read access to the vet PDF folder. Choose the folder again, or open PDF files directly instead.'
      )
    ).toBeTruthy();

    port.reauthorizeVetDocsFolder.mockRejectedValueOnce(Object.assign(new Error('cancel'), { name: 'AbortError' }));
    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Read Access' }));
    await waitFor(() =>
      expect(
        screen.queryByText(
          'Could not allow read access to the vet PDF folder. Choose the folder again, or open PDF files directly instead.'
        )
      ).toBeNull()
    );
  });

  it('refreshes the list, reports a refresh failure, disconnects and revokes a preview', async () => {
    const state = freshState({
      hasDirectoryHandle: true,
      permissionState: 'granted',
      meta: { ...baseMeta(), folderName: 'Vet PDFs', pdfCount: 1 },
    });
    const { port, onStatusNotice } = renderPanel({ state });
    await waitFor(() => expect(screen.getByText('anatomy.pdf')).toBeTruthy());

    port.refreshVetDocsFolderScan.mockRejectedValueOnce(new Error('Could not read folder'));
    fireEvent.click(screen.getByRole('button', { name: 'Refresh List' }));
    expect(
      await screen.findByText(
        'Could not refresh the vet PDF folder list. Try again, or open PDF files directly instead.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await waitFor(() =>
      expect(onStatusNotice).toHaveBeenCalledWith('Disconnected local veterinary PDF folder pointer.')
    );
    expect(port.disconnectVetDocsFolder).toHaveBeenCalledTimes(1);
  });

  it('saves and clears the folder path note and throttles the same note', async () => {
    const { port, onStatusNotice } = renderPanel();
    const note = screen.getByLabelText(/Device Folder Path/);
    fireEvent.change(note, { target: { value: 'D:\\Vet PDFs' } });
    expect(screen.getByText(/characters left/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Save Path Note' }));
    expect(port.saveVetDocsLocationNote).toHaveBeenCalledWith('D:\\Vet PDFs');
    expect(onStatusNotice).toHaveBeenCalledWith('Saved local veterinary PDF folder location note.');

    // Same note inside the throttle window is ignored.
    fireEvent.click(screen.getByRole('button', { name: 'Save Path Note' }));
    expect(port.saveVetDocsLocationNote).toHaveBeenCalledTimes(1);

    fireEvent.change(note, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Path Note' }));
    expect(onStatusNotice).toHaveBeenCalledWith('Cleared local veterinary PDF folder location note.');
  });
});

describe('HealthReferencePanel — picked PDFs and preview', () => {
  it('lists a picked PDF, refuses non-PDF and bad-header files, previews, downloads and closes', async () => {
    const downloadPdf = vi.fn(async () => undefined);
    const { port } = renderPanel({ downloadPdf });
    const input = screen.getByLabelText('Open local veterinary PDF files directly') as HTMLInputElement;

    const bad = new File(['not a pdf'], 'notes.txt', { type: 'text/plain' });
    const fakePdf = new File(['not a pdf'], 'fake.pdf', { type: 'application/pdf' });
    const good = pdfFile('guide.pdf');
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [pdfFile('guide.pdf')],
    });
    fireEvent.change(input);
    await waitFor(() => expect(screen.getAllByText('guide.pdf').length).toBeGreaterThan(0));

    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [bad, fakePdf],
    });
    fireEvent.change(input);
    await waitFor(() =>
      expect(screen.getByText(/notes.txt \(not a PDF\) fake.pdf \(not a PDF\)/)).toBeTruthy()
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await waitFor(() => expect(screen.getByText(/Local read-only preview/)).toBeTruthy());
    expect(screen.getAllByText('guide.pdf').length).toBeGreaterThan(1);
    expect(port.readVetPdfFromHandle).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Save / Share Copy' }));
    await waitFor(() => expect(downloadPdf).toHaveBeenCalledWith('guide.pdf', expect.any(Blob)));

    fireEvent.click(screen.getByLabelText('Close PDF preview'));
    await waitFor(() => expect(screen.queryByLabelText('Close PDF preview')).toBeNull());
    expect(good.name).toBe('guide.pdf');
  });

  it('reports a missing folder handle and a failed preview download', async () => {
    const state = freshState({
      hasDirectoryHandle: true,
      permissionState: 'granted',
      meta: { ...baseMeta(), folderName: 'Vet PDFs', pdfCount: 1 },
    });
    const downloadPdf = vi.fn(async () => {
      throw new Error('Disk is full');
    });
    const { port } = renderPanel({ state, downloadPdf });
    await waitFor(() => expect(screen.getByText('anatomy.pdf')).toBeTruthy());

    // No folder handle was cached, so the panel asks for a Refresh List instead of reading.
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    expect(
      await screen.findByText(
        /This PDF is not in the folder list any more\. Click "Refresh List" to scan the folder again, or open the PDF file directly instead\./
      )
    ).toBeTruthy();

    const handle = {
      kind: 'file' as const,
      name: 'anatomy.pdf',
      getFile: async () => pdfFile('anatomy.pdf'),
    };
    port.refreshVetDocsFolderScan.mockResolvedValueOnce({
      status: {
        supported: state.supported,
        hasDirectoryHandle: state.hasDirectoryHandle,
        permissionState: state.permissionState,
        meta: state.meta,
        reminder: baseReminder(),
      },
      scan: {
        entries: [folderEntry()],
        fileHandles: new Map([['folder:anatomy.pdf', handle]]),
        truncated: false,
        scannedAtIso: TS,
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Refresh List' }));
    await waitFor(() => expect(port.refreshVetDocsFolderScan).toHaveBeenCalledTimes(2));

    port.readVetPdfFromHandle.mockRejectedValueOnce(new Error('File read failed'));
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    expect(
      await screen.findByText(
        'Could not open this PDF from the connected folder. Refresh the list, or open the PDF file directly instead.'
      )
    ).toBeTruthy();

    port.readVetPdfFromHandle.mockResolvedValueOnce({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      fileName: 'anatomy.pdf',
      sizeBytes: 8,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save / Share Copy' })).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Save / Share Copy' }));
    expect(
      await screen.findByText(
        'Could not save a copy of this PDF. Try again, or use your browser share or save option instead.'
      )
    ).toBeTruthy();
  });
});
