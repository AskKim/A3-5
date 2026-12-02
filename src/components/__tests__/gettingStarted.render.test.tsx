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

  it('walks identity → species → records and finishes with the default empty workspace', async () => {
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
        mode: 'empty',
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

  it('keeps the empty workspace as the recommended default', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(
      (screen.getByRole('radio', { name: /Start with an empty workspace/i }) as HTMLInputElement)
        .checked
    ).toBe(true);
    expect(screen.getByText(/Recommended/i)).toBeTruthy();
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
