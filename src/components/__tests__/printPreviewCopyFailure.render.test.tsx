// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When the browser refuses the clipboard with an error instead of a plain
 * "unsupported" answer, the preview used to sit there looking as if nothing happened. This case
 * forces that rejection and proves the screen says the copy failed, why, and what to do instead.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `PrintPreviewModal` (`src/components/PrintPreviewModal.tsx`) — the copy-summary handler's catch.
 * `copyTextWithFallback` is mocked at `utils/webFileActions` so the throw is produced where the
 * component calls it; the assertion covers the recorded diagnostic and the rendered alert, not a
 * snapshot.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ComponentProps, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  browserDiagnosticsPort,
  resetDiagnosticsPort,
  setDiagnosticsPort,
  type DiagnosticsPort,
} from '../../app/ports/diagnostics';
import { PrintPreviewModal } from '../PrintPreviewModal';

const mocks = vi.hoisted(() => ({
  copyTextWithFallback: vi.fn(
    async (): Promise<'clipboard' | 'execCommand' | 'unsupported'> => 'clipboard'
  ),
}));

vi.mock('../../utils/webFileActions', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/webFileActions')>();
  return {
    ...actual,
    copyTextWithFallback: mocks.copyTextWithFallback,
  };
});

const logDiagnosticEvent = vi.fn();

const diagnosticsPort: DiagnosticsPort = {
  ...browserDiagnosticsPort,
  logDiagnosticEvent,
};

type ModalProps = ComponentProps<typeof PrintPreviewModal>;

function ModalHarness({ modalProps }: { modalProps?: Partial<ModalProps> }) {
  const [pedigree] = useState<ModalProps['pedigreePrintOptions']>({});
  return (
    <PrintPreviewModal
      title="Pedigree Preview"
      filename="willow.htm"
      htmlContent="<html><body><h1>Willow</h1></body></html>"
      onClose={vi.fn()}
      {...modalProps}
      pedigreePrintOptions={pedigree}
      onChangePedigreePrintOptions={vi.fn()}
    />
  );
}

beforeEach(() => {
  mocks.copyTextWithFallback.mockReset().mockResolvedValue('clipboard');
  logDiagnosticEvent.mockClear();
  setDiagnosticsPort(diagnosticsPort);
});

afterEach(() => {
  cleanup();
  resetDiagnosticsPort();
  vi.restoreAllMocks();
});

describe('PrintPreviewModal — summary copy rejection', () => {
  it('reports a clipboard error instead of confirming the copy', async () => {
    mocks.copyTextWithFallback.mockRejectedValue(new Error('Clipboard permission denied'));
    render(<ModalHarness modalProps={{ plainTextSummary: 'Willow — 2.5 lb' }} />);

    fireEvent.click(screen.getByRole('button', { name: /Copy Text/ }));

    expect(await screen.findByText('Could Not Copy Summary')).toBeTruthy();
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Clipboard permission denied');
    expect(alert.textContent).toContain('Use Download .HTM or Print / Save PDF instead.');
    expect(screen.queryByText('Copied Summary')).toBeNull();
    expect(logDiagnosticEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not copy print preview summary: Clipboard permission denied',
      })
    );
  });
});
