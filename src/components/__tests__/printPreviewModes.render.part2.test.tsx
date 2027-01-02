/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
// copy summary, printed stage, option rails, guards and cleanup

// @vitest-environment jsdom

import fs from 'node:fs';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BASE_HTML,
  DEFAULT_BATCH,
  DEFAULT_BINDER,
  LOGO_URL,
  PrintPreviewModal,
  UNSAFE_HTML,
  clearSandboxModuleOverrides,
  diagnosticsPort,
  dismissAsyncErrorToast,
  emitAsyncErrorToast,
  isMemoryLikeError,
  logDiagnosticEvent,
  makeOptimizedLogo,
  mocks,
  optimizeImageFile,
  optimizerPort,
  resetDiagnosticsPort,
  resetImageOptimizerPort,
  resetSandboxModuleOverridesCache,
  setDiagnosticsPort,
  setImageOptimizerPort,
  setSandboxModuleOverride,
} from './printPreviewModes.render.helper';
import type { BatchPrintOptions, BinderOptions, PedigreePrintOptions } from './printPreviewModes.render.helper';


type ModalProps = ComponentProps<typeof PrintPreviewModal>;

interface HarnessProps {
  htmlContent?: string;
  initialPedigree?: PedigreePrintOptions;
  initialBinder?: BinderOptions;
  initialBatch?: BatchPrintOptions;
  modalProps?: Partial<ModalProps>;
  extraToolbarContent?: ModalProps['extraToolbarContent'];
}

function ModalHarness({
  htmlContent = BASE_HTML,
  initialPedigree = { showBreederFooter: true },
  initialBinder = DEFAULT_BINDER,
  initialBatch = DEFAULT_BATCH,
  modalProps,
  extraToolbarContent,
}: HarnessProps) {
  const [pedigree, setPedigree] = useState<PedigreePrintOptions>(initialPedigree);
  const [docMode, setDocMode] =
    useState<NonNullable<ModalProps['pedigreeDocMode']>>('formal_certificate');
  const [binder, setBinder] = useState<BinderOptions>(initialBinder);
  const [batch, setBatch] = useState<BatchPrintOptions>(initialBatch);

  return (
    <PrintPreviewModal
      title="Pedigree Preview"
      filename="willow.htm"
      htmlContent={htmlContent}
      onClose={vi.fn()}
      extraToolbarContent={extraToolbarContent}
      {...modalProps}
      pedigreePrintOptions={pedigree}
      onChangePedigreePrintOptions={setPedigree}
      pedigreeDocMode={docMode}
      onChangePedigreeDocMode={setDocMode}
      binderPrintOptions={binder}
      onChangeBinderPrintOptions={setBinder}
      batchPrintOptions={batch}
      onChangeBatchPrintOptions={setBatch}
    />
  );
}

const iframe = () => document.querySelector('iframe') as HTMLIFrameElement;
const viewport = () => iframe().parentElement?.parentElement as HTMLElement;
const sizer = () => iframe().parentElement as HTMLElement;

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function touchEvent(type: string, points: Array<[number, number]>) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = points.map(([clientX, clientY], index) => ({
    identifier: index,
    clientX,
    clientY,
    target: document.body,
  }));
  Object.defineProperty(event, 'touches', { value: touches });
  return event;
}

beforeEach(() => {
  mocks.state.shellType = 'web-browser';
  mocks.state.nativeBridge = false;
  mocks.state.printDispatched = true;
  mocks.printDocument.mockClear();
  mocks.canShareHtmlDocument.mockReset().mockReturnValue(false);
  mocks.downloadTextFile.mockReset().mockResolvedValue(undefined);
  mocks.shareTextFileOrDownload.mockReset().mockResolvedValue({ ok: true });
  mocks.copyTextWithFallback.mockReset().mockResolvedValue('clipboard');
  optimizeImageFile.mockReset().mockImplementation(async (file: File) => makeOptimizedLogo(file));
  isMemoryLikeError.mockReset().mockReturnValue(false);
  logDiagnosticEvent.mockClear();
  emitAsyncErrorToast.mockClear();
  dismissAsyncErrorToast.mockClear();
  setDiagnosticsPort(diagnosticsPort);
  setImageOptimizerPort(optimizerPort);
  // jsdom has no window.focus(); the print path calls it before window.print().
  vi.spyOn(window, 'focus').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
  resetDiagnosticsPort();
  resetImageOptimizerPort();
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true });
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal copy summary failures', () => {
  it('logs the clipboard error and tells the owner what to use instead', async () => {
    mocks.copyTextWithFallback.mockRejectedValueOnce(new Error('clipboard locked'));
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could Not Copy Summary');
    expect(alert.textContent).toContain('clipboard locked Use Save HTML File or Print');
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not copy print preview summary: clipboard locked',
      })
    );
  });

  it('falls back to a plain denial sentence when the clipboard error is not an Error', async () => {
    mocks.copyTextWithFallback.mockRejectedValueOnce('denied');
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Clipboard permission denied.');
  });
});


describe('PrintPreviewModal printed stage', () => {
  it('prints a sanitised copy, restores the title and removes the stage afterwards', () => {
    const print = vi
      .spyOn(window, 'print')
      .mockImplementation(() => window.dispatchEvent(new Event('beforeprint')));
    render(<ModalHarness htmlContent={UNSAFE_HTML} />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    expect(stage).not.toBeNull();
    expect(stage.getAttribute('data-preserve-accent-ink')).toBe('true');
    expect(stage.querySelector('script')).toBeNull();
    expect(stage.querySelector('iframe')).toBeNull();
    const link = stage.querySelector('a') as HTMLAnchorElement;
    expect(link.hasAttribute('onclick')).toBe(false);
    expect(link.hasAttribute('href')).toBe(false);
    expect(stage.textContent).toContain('Willow');
    expect(document.title).toBe('Willow Docs');
    expect(document.querySelector('#workspace-print-stage-style')?.textContent).toContain(
      '@media print'
    );

    window.dispatchEvent(new Event('afterprint'));

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('desktop-tauri removes the print stage, style and title as soon as the print call returns', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    const dispatched = deferred<boolean>();
    mocks.printDocument.mockReturnValueOnce(dispatched.promise);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(mocks.printDocument).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Willow Docs', orientation: 'landscape' })
    );
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();
    expect(document.title).toBe('Willow Docs');

    await act(async () => {
      dispatched.resolve(true);
    });

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('desktop-tauri removes the stage and reports a print window that could not open', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    mocks.printDocument.mockResolvedValueOnce(false);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('desktop-tauri removes the stage when the print call rejects', async () => {
    mocks.state.shellType = 'desktop-tauri';
    mocks.state.nativeBridge = true;
    mocks.printDocument.mockRejectedValueOnce(new Error('print window failed'));
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
    expect(document.title).toBe('');
  });

  it('keeps the stage mounted for a native print manager and reports a refusal', async () => {
    mocks.state.shellType = 'desktop-electron';
    mocks.state.nativeBridge = true;
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    expect(mocks.printDocument).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Willow Docs', orientation: 'landscape' })
    );
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    mocks.state.printDispatched = false;
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect((await screen.findByRole('status')).textContent).toContain(
      'Native print could not be started'
    );
    await waitFor(() => expect(document.querySelector('#workspace-print-stage')).toBeNull());
  });

  it('reports a print dialog that never opened instead of leaving the stage behind', () => {
    vi.useFakeTimers();
    vi.spyOn(window, 'print').mockImplementation(() => undefined);
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(500);
    });

    const status = screen.getByRole('status');
    expect(status.textContent).toContain('This embedded preview frame blocked the system print dialog');
    expect(document.querySelector('#workspace-print-stage')).toBeNull();

    fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss print notice' })[0]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('clears a previous blocked notice before printing again', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(screen.getByRole('status').textContent).toContain('blocked the print dialog');

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(screen.getByRole('status').textContent).toContain('blocked the print dialog');
  });
});


describe('PrintPreviewModal remaining option rails', () => {
  it('returns a shareable card to the formal certificate and back to landscape', () => {
    render(<ModalHarness initialPedigree={{ orientation: 'portrait', showBreederFooter: true }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Shareable Card (.HTML)' }));
    expect(screen.queryByRole('group', { name: 'Page orientation' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Formal Certificate' }));
    const orientation = screen.getByRole('group', { name: 'Page orientation' });
    fireEvent.click(within(orientation).getByRole('button', { name: /Landscape/ }));
    expect(
      within(orientation).getByRole('button', { name: /Landscape/ }).getAttribute('aria-pressed')
    ).toBe('true');
  });

  it('toggles the workspace logo and re-opens the picker from Change Logo', () => {
    const onUpdateBreederLogo = vi.fn();
    render(
      <ModalHarness
        initialPedigree={{ breederLogoDataUrl: LOGO_URL, showBreederLogo: true }}
        modalProps={{ onUpdateBreederLogo }}
      />
    );

    const showLogo = screen.getByLabelText('Show Farm Logo') as HTMLInputElement;
    fireEvent.click(showLogo);
    expect(showLogo.checked).toBe(false);
    fireEvent.click(showLogo);
    expect(showLogo.checked).toBe(true);

    const picker = screen.getByLabelText('Upload breeder logo for pedigree header');
    const pickerClick = vi.spyOn(picker as HTMLInputElement, 'click');
    fireEvent.click(screen.getByRole('button', { name: 'Change Logo' }));
    expect(pickerClick).toHaveBeenCalled();
  });

  it('uses the upload button in place of Change/Clear when no logo is set yet', () => {
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    const upload = screen.getByRole('button', { name: 'Upload Farm Logo' });
    const picker = screen.getByLabelText('Upload breeder logo for pedigree header');
    const pickerClick = vi.spyOn(picker as HTMLInputElement, 'click');
    fireEvent.click(upload);
    expect(pickerClick).toHaveBeenCalled();
  });

  it('reports a logo the optimiser could not turn into a usable image', async () => {
    optimizeImageFile.mockResolvedValueOnce({ ...makeOptimizedLogo(new File(['x'], 'x.png')), thumbnailDataUrl: '', dataUrl: '' });
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    fireEvent.change(screen.getByLabelText('Upload breeder logo for pedigree header'), {
      target: { files: [new File(['bad'], 'logo.png', { type: 'image/png' })] },
    });

    expect(await screen.findByText('Could Not Load Farm Logo')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toContain(
      'Choose a JPG or PNG logo image.'
    );
  });

  it('switches the binder back to colour and toggles every section switch', () => {
    setSandboxModuleOverride('binder', 'active');
    setSandboxModuleOverride('cages', 'active');
    render(<ModalHarness initialBinder={{ ...DEFAULT_BINDER, colorMode: 'ink_saver' }} />);

    const colorMode = screen.getByRole('button', { name: 'Farm Colors (White Paper)' });
    fireEvent.click(colorMode);
    expect(colorMode.getAttribute('aria-pressed')).toBe('true');

    const overview = screen.getByLabelText('Index, Schedule, Cages & Memo') as HTMLInputElement;
    fireEvent.click(overview);
    expect(overview.checked).toBe(false);

    const medical = screen.getByLabelText('Medical & Litters') as HTMLInputElement;
    fireEvent.click(medical);
    expect(medical.checked).toBe(false);

    const shows = screen.getByLabelText('Shows, Reg # & Relatives') as HTMLInputElement;
    fireEvent.click(shows);
    expect(shows.checked).toBe(false);
  });

  it('returns photo cards to the letter sheet and restores its cut guides', () => {
    render(
      <ModalHarness
        initialBatch={{
          ...DEFAULT_BATCH,
          layout: 'photo_cards_4x6',
          photoCardPaperMode: 'photo_4x6',
        }}
      />
    );
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    expect(within(toolbar).queryByLabelText('Cut Guides')).toBeNull();
    fireEvent.click(within(toolbar).getByRole('button', { name: '2-Up Letter Sheet' }));
    expect(within(toolbar).getByLabelText('Cut Guides')).toBeTruthy();
  });

  it('hides the scannable QR codes toggle on the cage cards sheet when qr-codes is hidden', () => {
    render(<ModalHarness />);
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    expect(within(toolbar).queryByLabelText('QR Profile Codes')).toBeNull();
  });

  it('adds the breeder footer note and genotypes to a mini pedigree sheet', () => {
    render(
      <ModalHarness
        initialBatch={{
          ...DEFAULT_BATCH,
          layout: 'mini_pedigree_4up',
          showBreederFooter: false,
        }}
      />
    );
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    const footer = within(toolbar).getByLabelText('Breeder Footer') as HTMLInputElement;
    expect(within(toolbar).queryByLabelText('Optional breeder website or contact footer line')).toBeNull();
    fireEvent.click(footer);
    expect(footer.checked).toBe(true);

    const contact = within(toolbar).getByLabelText(
      'Optional breeder website or contact footer line'
    ) as HTMLInputElement;
    fireEvent.change(contact, { target: { value: 'willow.example' } });
    expect(contact.value).toBe('willow.example');

    expect(
      within(toolbar).queryByLabelText('Include Coat Genotypes (Unverified · Under Dev)')
    ).toBeNull();
  });

  it('shows caller toolbar content, a header notice and the email entry link', () => {
    render(
      <ModalHarness
        extraToolbarContent={<span>Show entry #44</span>}
        modalProps={{
          headerNotice: <span>Draft preview</span>,
          mailtoUrl: 'mailto:judge@example.test?subject=Entry',
        }}
      />
    );

    expect(screen.getByText('Show entry #44')).toBeTruthy();
    expect(screen.getByText('Draft preview')).toBeTruthy();
    const email = screen.getByRole('link', { name: 'Email Entry' });
    expect(email.getAttribute('href')).toContain('mailto:judge@example.test');
  });
});

const ENTITY_HTML =
  '<html><head><title>Willow Docs</title></head><body><h1>Willow</h1><a href="&#106;avascript:alert(1)">open</a></body></html>';


describe('PrintPreviewModal guards and cleanup', () => {
  it('removes an entity-encoded javascript: link the string stripper cannot see', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    render(<ModalHarness htmlContent={ENTITY_HTML} />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));

    const stage = document.querySelector('#workspace-print-stage') as HTMLElement;
    const link = stage.querySelector('a') as HTMLAnchorElement;
    expect(link.hasAttribute('href')).toBe(false);
    expect(stage.textContent).toContain('open');
  });

  it('treats a repeated afterprint as harmless', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    window.dispatchEvent(new Event('afterprint'));
    window.dispatchEvent(new Event('afterprint'));

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.title).toBe('');
  });

  it('unmounts after a print without leaving the stage or its timer behind', () => {
    vi.spyOn(window, 'print').mockImplementation(() =>
      window.dispatchEvent(new Event('beforeprint'))
    );
    const view = render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(document.querySelector('#workspace-print-stage')).not.toBeNull();

    view.unmount();

    expect(document.querySelector('#workspace-print-stage')).toBeNull();
    expect(document.querySelector('#workspace-print-stage-style')).toBeNull();
  });

  it('unmounts while a wheel zoom is still settling', async () => {
    // The commit the unmount races is the modal's own 120 ms `setTimeout`, so fake that timer alone
    // and advance it after unmount, instead of sleeping 150 ms and hoping it had fired.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const view = render(<ModalHarness />);
      viewport().dispatchEvent(
        new WheelEvent('wheel', { ctrlKey: true, deltaY: -40, clientX: 5, clientY: 5 })
      );

      view.unmount();
      await act(async () => {
        vi.advanceTimersByTime(200);
      });

      expect(screen.queryByRole('button', { name: /%/ })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('zooms from a ctrl+wheel inside the preview document', async () => {
    render(<ModalHarness />);
    fireEvent.load(iframe());

    const doc = iframe().contentDocument as Document;
    doc.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -80, clientX: 8, clientY: 8 }));
    await waitFor(() => expect(screen.queryByRole('button', { name: '100%' })).toBeNull());

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: `${Math.round(zoom * 100)}%` })).toBeTruthy()
    );
  });

  it('stops at the zoom ceiling instead of overshooting it', () => {
    render(<ModalHarness />);

    for (let i = 0; i < 11; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    }
    expect(screen.getByRole('button', { name: '250%' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Zoom in preview' }));
    expect(screen.getByRole('button', { name: '250%' })).toBeTruthy();
  });

  it('zooms out from the toolbar', () => {
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Zoom out preview' }));
    expect(screen.getByRole('button', { name: '85%' })).toBeTruthy();
  });

  it('toggles the primary-photo and cage-card QR overrides', () => {
    const onToggleIncludePrimaryPhoto = vi.fn();
    const onToggleIncludeCageCardQr = vi.fn();
    render(
      <ModalHarness
        modalProps={{ includePrimaryPhoto: false, onToggleIncludePrimaryPhoto, includeCageCardQr: false, onToggleIncludeCageCardQr }}
      />
    );

    fireEvent.click(screen.getByLabelText('Include primary photo'));
    expect(onToggleIncludePrimaryPhoto).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByLabelText('QR Profile Code'));
    expect(onToggleIncludeCageCardQr).toHaveBeenCalledWith(true);
  });

  it('turns the cage-card cut guides off', () => {
    render(<ModalHarness />);
    const toolbar = screen.getByRole('group', { name: 'Batch print layout' }).parentElement
      ?.parentElement as HTMLElement;

    const cutGuides = within(toolbar).getByLabelText('Cut Guides') as HTMLInputElement;
    fireEvent.click(cutGuides);
    expect(cutGuides.checked).toBe(false);
  });

  it('dismisses the blocked-print notice from the wide-screen control', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('blocked');
    });
    render(<ModalHarness />);

    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    const dismiss = screen.getAllByRole('button', { name: 'Dismiss print notice' });
    expect(dismiss.length).toBeGreaterThan(1);

    fireEvent.click(dismiss[1]);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('ignores a second file action while one is still in flight', async () => {
    const download = deferred<void>();
    mocks.downloadTextFile.mockReturnValue(download.promise);
    render(<ModalHarness />);

    const button = screen.getByRole('button', { name: /Save HTML File/ });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(mocks.downloadTextFile).toHaveBeenCalledTimes(1);

    await act(async () => {
      download.resolve(undefined);
    });
    expect(await screen.findByRole('button', { name: /Save HTML File/ })).toBeTruthy();
  });

  it('ignores a logo picker that was dismissed without a file', () => {
    render(<ModalHarness modalProps={{ onUpdateBreederLogo: vi.fn() }} />);

    fireEvent.change(screen.getByLabelText('Upload breeder logo for pedigree header'), {
      target: { files: [] },
    });

    expect(optimizeImageFile).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('re-copies the summary and lets the confirmation expire', async () => {
    // The toolbar's confirmation lives in its own 1,800 ms `window.setTimeout`, so the test advances
    // that timer instead of sleeping through it: same assertion, no 1.9 s of wall clock. Only the
    // timeout pair is faked, so the modal's animation frames still run for real.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

      fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByRole('button', { name: 'Copied Summary' })).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'Copied Summary' }));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
      expect(mocks.copyTextWithFallback).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1800);
      });
      expect(screen.getByRole('button', { name: /Copy Text/ })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('abandons a pinch released before its animation frame runs', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[0, 40], [440, 40]]));
    frame.dispatchEvent(touchEvent('touchend', []));

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
  });

  it('clears the pinch state for a one-finger touch', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchstart', [[40, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[40, 40]]));

    expect(screen.getByRole('button', { name: '100%' })).toBeTruthy();
  });

  it('cancels a pinch that the browser interrupts', () => {
    render(<ModalHarness />);
    const frame = viewport();

    frame.dispatchEvent(touchEvent('touchstart', [[40, 40], [400, 40]]));
    frame.dispatchEvent(touchEvent('touchmove', [[0, 40], [440, 40]]));
    frame.dispatchEvent(touchEvent('touchcancel', []));

    const zoom = Number(iframe().style.transform.replace(/[^0-9.]/g, ''));
    expect(zoom).toBeGreaterThan(1);
  });
});
