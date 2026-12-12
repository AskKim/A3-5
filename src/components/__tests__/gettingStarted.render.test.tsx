// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The three-step Getting Started screen: identity, species, and the start-mode choice.
 */

import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildEmptyShellSnapshot } from '../../domain/models';
import { GettingStartedScreen, type GettingStartedChoice } from '../GettingStartedScreen';

type CompleteFn = (choice: GettingStartedChoice) => void | Promise<void>;

function renderScreen(
  overrides: { onComplete?: CompleteFn & ReturnType<typeof vi.fn>; onOpenImport?: () => void } = {}
) {
  const onComplete: CompleteFn & ReturnType<typeof vi.fn> =
    overrides.onComplete ?? vi.fn(async () => undefined);
  const onOpenImport = overrides.onOpenImport ?? vi.fn();
  render(
    <GettingStartedScreen
      snapshot={buildEmptyShellSnapshot()}
      onComplete={onComplete}
      onOpenImport={onOpenImport}
    />
  );
  return { onComplete, onOpenImport };
}

afterEach(cleanup);

describe('GettingStartedScreen', () => {
  it('starts with an empty workspace-name field, not a pre-filled sample name', () => {
    renderScreen();
    const input = screen.getByLabelText(/Workspace Name/i) as HTMLInputElement;
    expect(input.value).toBe('');
    expect(screen.queryByDisplayValue('Copper Creek')).toBeNull();
  });

  it('walks identity → species → records and finishes with the default sample herd', async () => {
    const { onComplete } = renderScreen();

    fireEvent.change(screen.getByLabelText(/Workspace Name/i), {
      target: { value: 'Copper Creek' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    expect(screen.getByText(/Choose your species/i)).toBeTruthy();
    expect((screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement).checked).toBe(
      true
    );

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByText(/^3\. Records$/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'Copper Creek',
        speciesNames: ['Rabbit'],
        mode: 'sample',
      })
    );
  });

  it('never lets the last selected species be removed', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    const rabbit = screen.getByRole('checkbox', { name: /Rabbit/i }) as HTMLInputElement;
    fireEvent.click(rabbit);
    expect(rabbit.checked).toBe(true);
  });

  it('keeps the sample herd as the recommended default', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      (screen.getByRole('radio', { name: /Start with a sample herd/i }) as HTMLInputElement).checked
    ).toBe(true);
    expect(screen.getByText(/Recommended/i)).toBeTruthy();
  });

  it('counts every selected species and finishes before the records step offers the sample', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('checkbox', { name: /Goat/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));

    // The count is built one species per turn of the event loop, so it is not ready on first paint.
    await waitFor(() =>
      expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull()
    );
    const description = screen.getByText(/sample animals · .* sample records across 2 species/i);
    const animals = Number(description.textContent?.match(/([\d,]+) sample animals/)?.[1].replace(/,/g, ''));
    const records = Number(description.textContent?.match(/([\d,]+) sample records/)?.[1].replace(/,/g, ''));
    expect(animals).toBeGreaterThan(500);
    expect(records).toBeGreaterThan(animals);
    expect((screen.getByRole('radio', { name: /Start with a sample herd/i }) as HTMLInputElement).disabled).toBe(
      false
    );
  });

  it('says what is being saved while the finish write is in flight', async () => {
    let release: () => void = () => undefined;
    const onComplete = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        })
    );
    renderScreen({ onComplete });
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    await waitFor(() =>
      expect(screen.queryByText(/Calculating sample herd size/i)).toBeNull()
    );
    fireEvent.click(screen.getByRole('button', { name: /Finish setup/i }));

    expect(screen.getByRole('button', { name: /Saving/i })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toMatch(
      /Saving 293 animals and 315 records\. This can take a few seconds on a phone/
    );
    release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
  });

  it('hands off to Import / Export when the keeper chooses to import', async () => {
    const onOpenImport = vi.fn();
    const { onComplete } = renderScreen({ onOpenImport });

    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('radio', { name: /Import my records/i }));
    fireEvent.click(screen.getByRole('button', { name: /Finish and open Import/i }));

    await waitFor(() =>
      expect(onComplete).toHaveBeenCalledWith({
        workspaceName: 'My Workspace',
        speciesNames: ['Rabbit'],
        mode: 'import',
      })
    );
    expect(onOpenImport).toHaveBeenCalledTimes(1);
  });
});
