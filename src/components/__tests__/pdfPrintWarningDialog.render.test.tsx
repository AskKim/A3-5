// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The warning that stands between a download and a name the font cannot print: it names the field
 * and the characters, it blocks the build until answered, and both answers resolve the request.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { PdfPrintWarningDialog } from '../PdfPrintWarningDialog';
import {
  getPendingPdfPrintWarning,
  requestPdfPrintConfirmation,
  resolvePdfPrintWarning,
} from '../../app/pdfPrintWarningStore';

const issues = [
  {
    field: 'Dam name',
    value: 'Иван Петров',
    characters: ['И', 'в', 'а', 'н', 'о'],
    kind: 'unsupported' as const,
  },
  {
    field: 'Ancestor name (Gen 6)',
    value: 'Łukasz Żółć',
    characters: ['Ł', 'Ż'],
    kind: 'folded' as const,
  },
];

afterEach(() => {
  resolvePdfPrintWarning(false);
  cleanup();
});

describe('PdfPrintWarningDialog', () => {
  it('names the field, the name and the characters, and waits for an answer', async () => {
    render(<PdfPrintWarningDialog />);
    const answer = requestPdfPrintConfirmation(issues);

    expect(await screen.findByText(/Some characters in this file cannot print/)).toBeTruthy();
    expect(screen.getByText(/Dam name “Иван Петров”/)).toBeTruthy();
    expect(screen.getByText(/Ancestor name \(Gen 6\) “Łukasz Żółć”/)).toBeTruthy();
    expect(screen.getByText(/each one prints as “\?”/)).toBeTruthy();
    expect(screen.getByText(/the letter prints without it/)).toBeTruthy();
    expect(screen.getByText(/2 fields need a change/)).toBeTruthy();
    expect(getPendingPdfPrintWarning()).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Print anyway/ }));
    await expect(answer).resolves.toBe(true);
    expect(getPendingPdfPrintWarning()).toBeNull();
  });

  it('goes back without building, and treats Escape as going back', async () => {
    render(<PdfPrintWarningDialog />);
    const answer = requestPdfPrintConfirmation(issues);
    await screen.findByText(/Some characters in this file cannot print/);

    fireEvent.click(screen.getByRole('button', { name: /Go back and fix the name/ }));
    await expect(answer).resolves.toBe(false);

    const again = requestPdfPrintConfirmation(issues);
    await screen.findByText(/Some characters in this file cannot print/);
    fireEvent.keyDown(document, { key: 'Escape' });
    await expect(again).resolves.toBe(false);
  });

  it('asks nothing when every character prints', async () => {
    render(<PdfPrintWarningDialog />);
    await expect(requestPdfPrintConfirmation([])).resolves.toBe(true);
    expect(getPendingPdfPrintWarning()).toBeNull();
  });

  it('refuses instead of printing in silence when no dialog is mounted', async () => {
    // cleanup() in afterEach unmounted the dialog, so the store has no listener and must say no.
    cleanup();
    await expect(requestPdfPrintConfirmation(issues)).resolves.toBe(false);
  });
});
