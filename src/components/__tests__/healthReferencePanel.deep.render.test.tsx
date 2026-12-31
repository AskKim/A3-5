// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Health reference, depth. The mount suite proves the wiki list and section
 * split render; this one drives the parts that decide which external guide may
 * be opened, which folders and PDF files get read, and whether the separate
 * folder-backup reminder is configured — all through the app-layer vet-docs
 * port so the storage singleton and the user's real folder never run.
 */

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge, PlatformShellType } from '@engine/bridge/index';
import type {
  PreferredWikiSource,
  RestrictedWikiSource,
  VetDocsBackupReminderEvaluation,
  VetDocsFolderMeta,
  VetDocFileEntry,
} from '@askkim/health-reference/healthReference';
import type { SyncFileHandleLike } from '../../storage/localSyncChannels';
import type { VetDocsFolderStatus } from '../../storage/vetDocsFolder';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { HealthReferenceModal, HealthReferencePanel } from '../HealthReferencePanel';
import {
  resetConnectivityStateForTests,
  setManualOfflineMode,
} from '../../storage/storageProtection';

const speciesName = buildFullPredefinedSampleSnapshot().speciesProfiles[0].name;

const mocks = vi.hoisted(() => {
  const TS = '2026-11-29T10:00:00.000Z';

  const baseMeta = (): VetDocsFolderMeta => ({
    folderName: null,
    folderLocationNote: '',
    configuredAtIso: null,
    pdfCount: null,
    lastScannedAtIso: null,
    lastBackedUpAtIso: '2026-11-20T10:00:00.000Z',
    reminderIntervalDays: 30,
    snoozedUntilMs: 0,
  });

  const baseReminder = (): VetDocsBackupReminderEvaluation => ({
    level: 'up_to_date',
    isConfigured: true,
    needsReminder: false,
    showBanner: false,
    ageDays: 9,
    nextDueAtIso: '2026-12-20T10:00:00.000Z',
    headline: 'External vet PDFs are backed up',
    detail: 'Last copied to your external folder 9 days ago.',
  });

  const state = {
    supported: true,
    hasDirectoryHandle: false,
    permissionState: 'prompt' as 'granted' | 'prompt' | 'denied',
    meta: baseMeta(),
    reminder: baseReminder(),
    entries: [] as VetDocFileEntry[],
    handles: new Map<string, SyncFileHandleLike>(),
    truncated: false,
    languages: ['en-US', 'en'],
    preferred: [] as PreferredWikiSource[],
    restricted: [] as RestrictedWikiSource[],
    openExternal: 'ok' as 'ok' | 'missing',
    reauthFails: false,
  };

  const reset = () => {
    state.supported = true;
    state.hasDirectoryHandle = false;
    state.permissionState = 'prompt';
    state.meta = baseMeta();
    state.reminder = baseReminder();
    state.entries = [];
    state.handles = new Map();
    state.truncated = false;
    state.languages = ['en-US', 'en'];
    state.preferred = [];
    state.restricted = [];
    state.openExternal = 'ok';
    state.reauthFails = false;
  };

  const status = (): VetDocsFolderStatus => ({
    supported: state.supported,
    hasDirectoryHandle: state.hasDirectoryHandle,
    permissionState: state.permissionState,
    meta: state.meta,
    reminder: state.reminder,
  });

  const scan = () => ({
    entries: state.entries,
    fileHandles: state.handles,
    truncated: state.truncated,
    scannedAtIso: TS,
  });

  const openExternalUrl = vi.fn(async (_url: string, _purpose?: string) => true);
  const downloadBlobDirect = vi.fn(async (_name: string, _blob: Blob) => undefined);

  const capabilities = () => ({
    shell: 'web-browser' as const,
    hasNativeBridge: false,
    hasPersistentStorage: true,
    requiresIosStorageBridge: false,
    supportsOpfs: true,
    supportsIndexedDb: true,
    supportsWebSqlite: true,
    supportsWebWorkers: true,
    canPrintDirect: false,
    canShareBinary: false,
    canAccessFileSystem: false,
    hasHardwareBackNavigation: false,
    hasNfc: false,
  });

  const bridge: IPlatformBridge = {
    get shellType(): PlatformShellType {
      return 'web-browser';
    },
    detectCapabilities: async () => capabilities(),
    getCapabilities: () => capabilities(),
    exportBinary: async () => ({ ok: true, handledBy: 'web-download' }),
    printDocument: async () => true,
    registerBackHandler: () => () => true,
    logDiagnostic: () => undefined,
    get openExternalUrl() {
      return state.openExternal === 'missing' ? undefined : openExternalUrl;
    },
  };

  return {
    TS,
    state,
    reset,
    status,
    scan,
    bridge,
    openExternalUrl,
    downloadBlobDirect,
    getStatus: vi.fn(async () => status()),
    connect: vi.fn(async () => {
      state.hasDirectoryHandle = true;
      state.permissionState = 'granted';
      state.meta = {
        ...state.meta,
        folderName: 'Vet PDFs',
        configuredAtIso: TS,
        pdfCount: state.entries.length,
        lastScannedAtIso: TS,
      };
      return { status: status(), scan: scan() };
    }),
    reauthorize: vi.fn(async () => {
      if (state.reauthFails) throw new Error('Permission prompt was dismissed.');
      state.permissionState = 'granted';
      return { status: status(), scan: scan() };
    }),
    refresh: vi.fn(async () => ({ status: status(), scan: scan() })),
    disconnect: vi.fn(async () => {
      state.hasDirectoryHandle = false;
      state.permissionState = 'prompt';
      state.entries = [];
      state.handles = new Map();
      state.meta = { ...state.meta, folderName: null, pdfCount: null };
      return status();
    }),
    saveNote: vi.fn((note: string) => {
      state.meta = { ...state.meta, folderLocationNote: note };
      return state.meta;
    }),
    markBackedUp: vi.fn(() => {
      state.meta = { ...state.meta, lastBackedUpAtIso: '2026-11-29T09:00:00.000Z' };
      return state.meta;
    }),
    snooze: vi.fn((_days = 7) => {
      state.meta = { ...state.meta, snoozedUntilMs: 1_800_000_000_000 };
      return state.meta;
    }),
    setIntervalDays: vi.fn((days: 14 | 30 | 60 | 90) => {
      state.meta = { ...state.meta, reminderIntervalDays: days };
      return state.meta;
    }),
    readPdf: vi.fn(async (_handle: SyncFileHandleLike, name: string) => ({
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      fileName: name,
      sizeBytes: 8,
    })),
    addRestricted: vi.fn((input: { name: string; domain: string; reason: string }) => {
      state.restricted = [
        ...state.restricted,
        {
          id: `restricted-${state.restricted.length + 1}`,
          name: input.name,
          domains: input.domain ? [input.domain] : [],
          reason: input.reason,
          builtIn: false,
        },
      ];
      return state.restricted;
    }),
    removeRestricted: vi.fn((id: string) => {
      state.restricted = state.restricted.filter((source) => source.id !== id);
      return state.restricted;
    }),
    addPreferred: vi.fn(
      (input: { name: string; domain?: string; domainSuffix?: string; description?: string }) => {
        state.preferred = [
          ...state.preferred,
          {
            id: `preferred-${state.preferred.length + 1}`,
            name: input.name,
            category: 'custom',
            categoryLabel: 'Custom',
            domains: input.domain ? [input.domain] : [],
            domainSuffixes: input.domainSuffix ? [input.domainSuffix] : [],
            nameKeywords: [],
            description: input.description ?? '',
            builtIn: false,
          },
        ];
        return state.preferred;
      }
    ),
    removePreferred: vi.fn((id: string) => {
      state.preferred = state.preferred.filter((source) => source.id !== id);
      return state.preferred;
    }),
  };
});

vi.mock('@app/PlatformBridgeContext', () => ({
  usePlatformBridge: () => mocks.bridge,
}));

vi.mock('../../app/ports/vetDocsFolder', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/ports/vetDocsFolder')>();
  return {
    ...actual,
    getVetDocsFolderStatus: mocks.getStatus,
    connectVetDocsFolder: mocks.connect,
    reauthorizeVetDocsFolder: mocks.reauthorize,
    refreshVetDocsFolderScan: mocks.refresh,
    disconnectVetDocsFolder: mocks.disconnect,
    saveVetDocsLocationNote: mocks.saveNote,
    markVetDocsBackedUpNow: mocks.markBackedUp,
    snoozeVetDocsBackupReminder: mocks.snooze,
    setVetDocsReminderIntervalDays: mocks.setIntervalDays,
    readVetPdfFromHandle: mocks.readPdf,
    subscribeVetDocsMetaChange: () => () => undefined,
    subscribeRestrictedWikiSourcesChange: () => () => undefined,
    subscribePreferredWikiSourcesChange: () => () => undefined,
    subscribeAllowedWikiLanguagesChange: () => () => undefined,
    readAllowedWikiLanguages: () => mocks.state.languages,
    readPreferredWikiSources: () => mocks.state.preferred,
    readRestrictedWikiSources: () => mocks.state.restricted,
    addCustomRestrictedWikiSource: mocks.addRestricted,
    removeCustomRestrictedWikiSource: mocks.removeRestricted,
    addCustomPreferredWikiSource: mocks.addPreferred,
    removeCustomPreferredWikiSource: mocks.removePreferred,
  };
});

vi.mock('@utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@utils/webFileActions')>();
  return {
    ...actual,
    downloadBlobDirect: (name: string, blob: Blob) => mocks.downloadBlobDirect(name, blob),
  };
});

function folderEntry(overrides: Partial<VetDocFileEntry> = {}): VetDocFileEntry {
  return {
    id: 'folder:anatomy.pdf',
    name: 'anatomy.pdf',
    relativePath: 'anatomy.pdf',
    sizeBytes: 2048,
    lastModifiedMs: 1_700_000_000_000,
    source: 'folder_handle',
    ...overrides,
  };
}

function pdfFile(name: string, size = 4096): File {
  return new File(['%PDF-1.4 sample'], name, {
    type: 'application/pdf',
    lastModified: 1_700_000_000_000,
  });
}

const handle: SyncFileHandleLike = {
  kind: 'file',
  name: 'anatomy.pdf',
  getFile: async () => new File(['%PDF-1.4'], 'anatomy.pdf', { type: 'application/pdf' }),
};

type RecordedPort = {
  mock: { calls: unknown[][]; results: Array<{ type: string; value?: unknown }> };
};

async function waitForPortSettled<T>(
  port: RecordedPort,
  callIndex: number,
  outcome: 'resolved' | 'rejected' = 'resolved'
): Promise<T> {
  await waitFor(() => expect(port.mock.calls.length).toBeGreaterThan(callIndex));
  const result = port.mock.results[callIndex];
  expect(result?.type).toBe('return');
  const promise = result?.value as Promise<T>;
  if (outcome === 'rejected') {
    let error: unknown;
    await act(async () => {
      try {
        await promise;
      } catch (caught: unknown) {
        error = caught;
      }
    });
    expect(error).toBeInstanceOf(Error);
    return undefined as T;
  }
  let value: T | undefined;
  await act(async () => {
    value = await promise;
  });
  return value as T;
}

function vetDocsPort(): React.ComponentProps<typeof HealthReferencePanel>['vetDocs'] {
  return {
    getVetDocsFolderStatus: mocks.getStatus,
    connectVetDocsFolder: mocks.connect,
    reauthorizeVetDocsFolder: mocks.reauthorize,
    refreshVetDocsFolderScan: mocks.refresh,
    disconnectVetDocsFolder: mocks.disconnect,
    saveVetDocsLocationNote: mocks.saveNote,
    markVetDocsBackedUpNow: mocks.markBackedUp,
    snoozeVetDocsBackupReminder: mocks.snooze,
    setVetDocsReminderIntervalDays: mocks.setIntervalDays,
    readVetPdfFromHandle: mocks.readPdf,
    subscribeVetDocsMetaChange: () => () => undefined,
    subscribeRestrictedWikiSourcesChange: () => () => undefined,
    subscribePreferredWikiSourcesChange: () => () => undefined,
    subscribeAllowedWikiLanguagesChange: () => () => undefined,
    readAllowedWikiLanguages: () => mocks.state.languages,
    readPreferredWikiSources: () => mocks.state.preferred,
    readRestrictedWikiSources: () => mocks.state.restricted,
    addCustomRestrictedWikiSource: mocks.addRestricted,
    removeCustomRestrictedWikiSource: mocks.removeRestricted,
    addCustomPreferredWikiSource: mocks.addPreferred,
    removeCustomPreferredWikiSource: mocks.removePreferred,
  };
}

function hostProps() {
  return {
    isOnline: navigator.onLine !== false,
    offlineLinkMessage: 'Turn off Manual Offline Mode to open links.',
    vetDocs: vetDocsPort(),
    openExternalUrl: (url: string, purpose: string) =>
      Boolean(mocks.bridge.openExternalUrl?.(url, purpose)),
    downloadPdf: (name: string, blob: Blob) => mocks.downloadBlobDirect(name, blob),
  };
}

function renderPanel(
  props: Partial<React.ComponentProps<typeof HealthReferencePanel>> = {}
) {
  const onStatusNotice = vi.fn();
  render(
    <HealthReferencePanel
      speciesName={speciesName}
      onStatusNotice={onStatusNotice}
      {...hostProps()}
      {...props}
    />
  );
  return { onStatusNotice };
}

beforeEach(() => {
  mocks.reset();
  mocks.getStatus.mockClear();
  mocks.connect.mockClear();
  mocks.reauthorize.mockClear();
  mocks.refresh.mockClear();
  mocks.disconnect.mockClear();
  mocks.saveNote.mockClear();
  mocks.markBackedUp.mockClear();
  mocks.snooze.mockClear();
  mocks.setIntervalDays.mockClear();
  mocks.readPdf.mockClear();
  mocks.addRestricted.mockClear();
  mocks.removeRestricted.mockClear();
  mocks.addPreferred.mockClear();
  mocks.removePreferred.mockClear();
  mocks.openExternalUrl.mockClear();
  mocks.downloadBlobDirect.mockClear();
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
  resetConnectivityStateForTests();
  vi.restoreAllMocks();
  Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
});

describe('HealthReferencePanel wiki sources', () => {
  it('widens the wiki scope to every species and narrows it back', () => {
    renderPanel();
    expect(screen.getByText(`${speciesName} & General (4)`)).toBeTruthy();
    const speciesCount = screen.getAllByRole('button', { name: /Open Guide/ }).length;
    expect(speciesCount).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'All Species (16)' }));
    expect(screen.getAllByRole('button', { name: /Open Guide/ }).length).toBeGreaterThan(
      speciesCount
    );
    fireEvent.click(screen.getByRole('button', { name: `${speciesName} & General (4)` }));
    expect(screen.getAllByRole('button', { name: /Open Guide/ }).length).toBe(speciesCount);
  });

  it('opens a curated guide through the platform bridge and reports a failed launch', async () => {
    renderPanel();
    fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);
    expect(mocks.openExternalUrl).toHaveBeenCalledWith(
      expect.stringContaining('merckvetmanual.com'),
      'health_wiki'
    );
    expect(screen.queryByRole('alert')).toBeNull();

    mocks.state.openExternal = 'missing';
    fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);
    expect(screen.getByRole('alert').textContent).toMatch(/Could not open external link/);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss error' }));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('opens a guide while Manual Offline Mode is on and the browser is online', () => {
    setManualOfflineMode(true);
    renderPanel();
    expect(screen.getByText('Online links ready')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);

    expect(mocks.openExternalUrl).toHaveBeenCalledWith(
      expect.stringContaining('merckvetmanual.com'),
      'health_wiki'
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps a guide closed with the old sentence while the browser is offline', () => {
    setManualOfflineMode(true);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    try {
      renderPanel();
      fireEvent.click(screen.getAllByRole('button', { name: /Open Guide/ })[0]);

      expect(mocks.openExternalUrl).not.toHaveBeenCalled();
      expect(screen.getByRole('alert').textContent).toContain(
        'Turn off Manual Offline Mode to open links.'
      );
    } finally {
      Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    }
  });

  it('never offers a guide whose domain is on the restricted list', () => {
    mocks.state.restricted = [
      {
        id: 'restricted-merck',
        name: 'Merck reposts',
        domains: ['merckvetmanual.com'],
        reason: 'Mirror of the manual',
        builtIn: false,
      },
    ];
    renderPanel();
    for (const button of screen.queryAllByRole('button', { name: /Open Guide/ })) {
      fireEvent.click(button);
    }
    expect(mocks.openExternalUrl).not.toHaveBeenCalledWith(
      expect.stringContaining('merckvetmanual.com'),
      'health_wiki'
    );
  });

  it('blocks links to a restricted source and removes the restriction again', async () => {
    const { onStatusNotice } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Restricted Wiki Sources/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Restrict' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Enter a restricted source name/);

    fireEvent.change(screen.getByLabelText('Source Name'), {
      target: { value: 'Merck reposts' },
    });
    fireEvent.change(screen.getByLabelText('Domain (optional)'), {
      target: { value: 'merckvetmanual.com' },
    });
    fireEvent.change(screen.getByLabelText('Reason (optional)'), {
      target: { value: 'Mirror of the manual' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Restrict' }));
    expect(mocks.addRestricted).toHaveBeenCalledWith({
      name: 'Merck reposts',
      domain: 'merckvetmanual.com',
      reason: 'Mirror of the manual',
    });
    expect(onStatusNotice).toHaveBeenCalledWith('Restricted wiki source "Merck reposts" added.');

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Merck reposts from restricted wiki sources',
      })
    );
    expect(mocks.removeRestricted).toHaveBeenCalledWith('restricted-1');
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Removed "Merck reposts" from custom restricted wiki sources.'
    );
    expect(
      screen.queryByRole('button', { name: 'Remove Merck reposts from restricted wiki sources' })
    ).toBeNull();
  });

  it('adds a preferred source as a domain suffix and removes it again', () => {
    const { onStatusNotice } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: /Preferred Wiki Sources/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Prefer' }));
    expect(screen.getByRole('alert').textContent).toMatch(/Enter a preferred source name/);

    fireEvent.change(screen.getByLabelText('Preferred Source Name'), {
      target: { value: 'Cooperative Extension' },
    });
    fireEvent.change(screen.getByLabelText('Domain or Suffix (optional)'), {
      target: { value: '.edu' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prefer' }));
    expect(mocks.addPreferred).toHaveBeenCalledWith({
      name: 'Cooperative Extension',
      domain: undefined,
      domainSuffix: '.edu',
      description: '',
    });
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Preferred wiki source "Cooperative Extension" added.'
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Remove Cooperative Extension from preferred wiki sources',
      })
    );
    expect(mocks.removePreferred).toHaveBeenCalledWith('preferred-1');
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Removed "Cooperative Extension" from custom preferred wiki sources.'
    );
  });

  it('shows the offline notice instead of pretending external guides are reachable', async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    renderPanel();
    expect(screen.getByText('Offline mode · local PDFs ready')).toBeTruthy();
    expect(
      screen.getByText(/You appear offline\. External wiki links require an internet connection/)
    ).toBeTruthy();
  });
});

describe('HealthReferencePanel veterinary PDF folder', () => {
  it('keeps the folder picker disabled with an explanation where the browser lacks it', async () => {
    mocks.state.supported = false;
    renderPanel();
    expect(
      await screen.findByText(/This browser cannot keep a folder link for vet PDFs/)
    ).toBeTruthy();
    const connect = screen.getByRole('button', {
      name: 'Connect Vet PDF Folder',
    }) as HTMLButtonElement;
    expect(connect.disabled).toBe(true);
    fireEvent.click(connect);
    expect(mocks.connect).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Open PDF File(s)' })).toBeTruthy();
  });

  it('connects a folder, lists its PDFs and reports the scan', async () => {
    mocks.state.entries = [
      folderEntry(),
      folderEntry({
        id: 'folder:nested/labs.pdf',
        name: 'labs.pdf',
        relativePath: 'nested/labs.pdf',
        sizeBytes: 1024,
      }),
    ];
    const { onStatusNotice } = renderPanel();
    await waitFor(() =>
      expect(
        screen.getByText(/Point Pedigree to a local device folder holding/)
      ).toBeTruthy()
    );
    fireEvent.click(screen.getByRole('button', { name: 'Connect Vet PDF Folder' }));

    await waitForPortSettled(mocks.connect, 0);
    expect(await screen.findByText(/Connected read-only to "Vet PDFs"/)).toBeTruthy();
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Connected local vet PDF folder "Vet PDFs" (2 PDFs).'
    );
    expect(screen.getByText('Showing 2 PDFs')).toBeTruthy();
    expect(screen.getByText(/nested\/labs\.pdf/)).toBeTruthy();
  });

  it('surfaces a folder-picker failure and stays silent on a cancelled picker', async () => {
    renderPanel();
    await waitForPortSettled(mocks.getStatus, 0);
    mocks.connect.mockRejectedValueOnce(new Error('Picker could not open'));
    fireEvent.click(screen.getByRole('button', { name: 'Connect Vet PDF Folder' }));
    await waitForPortSettled(mocks.connect, 0, 'rejected');
    expect(
      await screen.findByText(
        'Could not connect the vet PDF folder. Choose the folder again and allow read access, or open PDF files directly instead.'
      )
    ).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss error' }));
    const abort = Object.assign(new Error('cancelled'), { name: 'AbortError' });
    mocks.connect.mockRejectedValueOnce(abort);
    fireEvent.click(screen.getByRole('button', { name: 'Connect Vet PDF Folder' }));
    await waitForPortSettled(mocks.connect, 1, 'rejected');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('re-authorizes a lapsed folder and reports a refused permission request', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'prompt';
    mocks.state.meta = {
      ...mocks.state.meta,
      folderName: 'Vet PDFs',
      pdfCount: 3,
      lastScannedAtIso: mocks.TS,
    };
    renderPanel();
    expect(await screen.findByText(/Needs re-authorization/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Read Access' }));
    await waitForPortSettled(mocks.reauthorize, 0);
    expect(await screen.findByText(/Ready \(read-only\)/)).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Re-authorize Read Access' })
    ).toBeNull();
    cleanup();

    mocks.state.reauthFails = true;
    mocks.state.permissionState = 'prompt';
    mocks.state.hasDirectoryHandle = true;
    renderPanel();
    await screen.findByText(/Needs re-authorization/);
    fireEvent.click(screen.getByRole('button', { name: 'Re-authorize Read Access' }));
    await waitForPortSettled(mocks.reauthorize, 1, 'rejected');
    expect(
      await screen.findByText(
        'Could not allow read access to the vet PDF folder. Choose the folder again, or open PDF files directly instead.'
      )
    ).toBeTruthy();
  });

  it('refreshes the scan with the truncation cap, filters PDFs and disconnects', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'granted';
    mocks.state.entries = [folderEntry(), folderEntry({ id: 'folder:labs.pdf', name: 'labs.pdf' })];
    mocks.state.meta = { ...mocks.state.meta, folderName: 'Vet PDFs', pdfCount: 2 };
    const { onStatusNotice } = renderPanel();
    await waitForPortSettled(mocks.getStatus, 0);
    await waitForPortSettled(mocks.refresh, 0);
    expect(screen.getByText('Showing 2 PDFs')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter local veterinary PDFs'), {
      target: { value: 'labs' },
    });
    expect(screen.getByText('Showing 1 PDF')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Filter local veterinary PDFs'), {
      target: { value: 'zzz' },
    });
    expect(screen.getByText(/No PDF filenames matched/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(screen.getByText('Showing 2 PDFs')).toBeTruthy());
    expect(screen.queryByText(/No PDF filenames matched/)).toBeNull();
    expect(
      (screen.getByLabelText('Filter local veterinary PDFs') as HTMLInputElement).value
    ).toBe('');

    mocks.state.truncated = true;
    fireEvent.click(screen.getByRole('button', { name: 'Refresh List' }));
    await waitForPortSettled(mocks.refresh, 1);
    expect(screen.getByText(/capped at 250 files/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    await waitForPortSettled(mocks.disconnect, 0);
    expect(
      await screen.findByText(/Point Pedigree to a local device folder holding/)
    ).toBeTruthy();
    expect(onStatusNotice).toHaveBeenCalledWith('Disconnected local veterinary PDF folder pointer.');
  });

  it('previews a folder PDF, saves a copy and revokes the URL on close', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'granted';
    mocks.state.entries = [folderEntry()];
    mocks.state.handles = new Map([['folder:anatomy.pdf', handle]]);
    mocks.state.meta = { ...mocks.state.meta, folderName: 'Vet PDFs', pdfCount: 1 };
    renderPanel();
    await waitForPortSettled(mocks.getStatus, 0);
    await waitForPortSettled(mocks.refresh, 0);
    expect(await screen.findByRole('button', { name: 'Open PDF' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    await waitForPortSettled(mocks.readPdf, 0);
    expect(await screen.findByTitle('PDF preview: anatomy.pdf')).toBeTruthy();
    expect(mocks.readPdf).toHaveBeenCalledWith(handle, 'anatomy.pdf');
    expect(screen.getByText('Viewing')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save / Share Copy' }));
    await waitForPortSettled(mocks.downloadBlobDirect, 0);
    expect(mocks.downloadBlobDirect.mock.calls[0][0]).toBe('anatomy.pdf');

    fireEvent.click(screen.getByRole('button', { name: 'Close PDF preview' }));
    expect(screen.queryByTitle('PDF preview: anatomy.pdf')).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:vet-preview');
  });

  it('explains a missing file handle instead of opening an empty preview', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'granted';
    mocks.state.entries = [folderEntry()];
    mocks.state.meta = { ...mocks.state.meta, folderName: 'Vet PDFs', pdfCount: 1 };
    renderPanel();
    fireEvent.click(await screen.findByRole('button', { name: 'Open PDF' }));
    expect(await screen.findByText(/This PDF is not in the folder list any more/)).toBeTruthy();
    expect(screen.queryByTitle(/PDF preview/)).toBeNull();
  });

  it('adds picked PDF files, skips non-PDFs and previews the cached file', async () => {
    renderPanel();
    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    expect(input.getAttribute('accept')).toBe('application/pdf,.pdf');
    const tooBig = pdfFile('huge.pdf');
    Object.defineProperty(tooBig, 'size', { value: 60 * 1024 * 1024 });
    fireEvent.change(input, {
      target: {
        files: [
          pdfFile('picked.pdf'),
          new File(['notes'], 'notes.txt', { type: 'text/plain' }),
          tooBig,
        ],
      },
    });
    await waitFor(() => expect(screen.getByText('Showing 1 PDF')).toBeTruthy());
    expect(screen.getByRole('alert').textContent).toMatch(/notes\.txt \(not a PDF\)/);

    fireEvent.click(screen.getByRole('button', { name: 'Open PDF' }));
    expect(await screen.findByTitle('PDF preview: picked.pdf')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close PDF preview' }));
  });

  it('refuses a .pdf without %PDF bytes and sanitizes the skipped name', async () => {
    renderPanel();
    const input = screen.getByLabelText('Open local veterinary PDF files directly');
    fireEvent.change(input, {
      target: {
        files: [new File(['not a pdf'], 'C:\\secret\\notes.pdf', { type: 'application/pdf' })],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('alert').textContent).toContain('C:secretnotes.pdf (not a PDF)')
    );
    expect(screen.queryByText('Showing 1 PDF')).toBeNull();
  });

  it('saves and clears the cross-browser folder location note', async () => {
    const { onStatusNotice } = renderPanel();
    await screen.findByText(/Point Pedigree to a local device folder holding/);
    const note = screen.getByLabelText('Device Folder Path / Location Note (cross-browser reference)');
    fireEvent.change(note, { target: { value: 'D:\\Livestock\\Vet-Guides' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Path Note' }));
    expect(mocks.saveNote).toHaveBeenCalledWith('D:\\Livestock\\Vet-Guides');
    expect(onStatusNotice).toHaveBeenCalledWith('Saved local veterinary PDF folder location note.');
    expect((note as HTMLInputElement).value).toBe('D:\\Livestock\\Vet-Guides');

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(mocks.saveNote).toHaveBeenLastCalledWith('');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save Path Note' }));
    expect(onStatusNotice).toHaveBeenLastCalledWith(
      'Cleared local veterinary PDF folder location note.'
    );
  });

  it('records a backup, snoozes the banner and changes the reminder cadence', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'granted';
    mocks.state.meta = { ...mocks.state.meta, folderName: 'Vet PDFs', pdfCount: 1 };
    mocks.state.reminder = {
      ...mocks.state.reminder,
      needsReminder: true,
      showBanner: true,
      level: 'overdue',
      headline: 'Back up the vet PDF folder',
      detail: 'Overdue by 4 days.',
    };
    const { onStatusNotice } = renderPanel();
    expect(await screen.findByText('Back up the vet PDF folder')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Snooze 7d' }));
    expect(mocks.snooze).toHaveBeenCalledWith(7);

    fireEvent.click(screen.getByRole('button', { name: 'Mark Backed Up Today' }));
    expect(mocks.markBackedUp).toHaveBeenCalledTimes(1);
    expect(onStatusNotice).toHaveBeenCalledWith(
      'Recorded external veterinary PDF folder backup date.'
    );

    fireEvent.click(screen.getByRole('button', { name: '90d' }));
    expect(mocks.setIntervalDays).toHaveBeenCalledWith(90);
    expect(
      screen.getByRole('button', { name: '90d' }).getAttribute('aria-pressed')
    ).toBe('true');
  });

  it('disables the backup action until a cadence is configured', async () => {
    mocks.state.hasDirectoryHandle = true;
    mocks.state.permissionState = 'granted';
    mocks.state.meta = { ...mocks.state.meta, folderName: 'Vet PDFs' };
    mocks.state.reminder = {
      ...mocks.state.reminder,
      isConfigured: false,
      level: 'unconfigured',
      headline: 'Set a reminder cadence',
      detail: 'Pick how often to back up external PDFs.',
    };
    renderPanel();
    expect(await screen.findByText('Set a reminder cadence')).toBeTruthy();
    expect(
      (screen.getByRole('button', { name: 'Mark Backed Up Today' }) as HTMLButtonElement).disabled
    ).toBe(true);
    expect(screen.queryByRole('button', { name: 'Snooze 7d' })).toBeNull();
  });

  it('reports a failed folder status check and keeps the checking copy', async () => {
    mocks.getStatus.mockRejectedValueOnce(new Error('Vault is locked'));
    renderPanel();
    expect(await screen.findByText('Vault is locked')).toBeTruthy();
    expect(screen.getByText('Checking folder pointer availability...')).toBeTruthy();
  });

  it('renders only the requested section in the modal and closes by button and backdrop', () => {
    const onClose = vi.fn();
    const { unmount } = render(
      <HealthReferenceModal speciesName={speciesName} initialSection="pdfs" onClose={onClose} />
    );
    expect(
      screen.getByRole('dialog', {
        name: `Health Reference Wikis & Veterinary PDFs for ${speciesName}`,
      })
    ).toBeTruthy();
    expect(screen.getByText('Local Veterinary PDF Folder Pointer (Offline)')).toBeTruthy();
    expect(screen.queryByText('Curated Health Reference Wikis')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Close health reference modal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();

    render(<HealthReferenceModal speciesName={speciesName} onClose={onClose} />);
    const dialog = screen.getByRole('dialog');
    fireEvent.mouseDown(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
