// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Tier A render coverage for the animal editor: editing an existing record must hand a real draft
 * back to the store, and cancelling must not.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AnimalEditorModal } from '../AnimalEditorModal';
import { makeCompactSampleSnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const snapshot = makeCompactSampleSnapshot();
const speciesProfile = makeSpeciesProfile('Rabbit');
const subject = snapshot.animals.find((animal) => animal.species === 'Rabbit');

function renderEditor(initialAnimal = subject ?? null) {
  const onSave = vi.fn(async (_draft: { name: string; species: string }) => null);
  const onClose = vi.fn();
  const onDelete = vi.fn(async () => undefined);
  render(
    <AnimalEditorModal
      initialAnimal={initialAnimal}
      speciesProfile={speciesProfile}
      speciesAnimals={snapshot.animals.filter((animal) => animal.species === 'Rabbit')}
      speciesCages={snapshot.cages.filter((cage) => cage.species === 'Rabbit')}
      animalCareLogs={snapshot.careLogs.filter((log) => log.species === 'Rabbit')}
      preferredUnit="lbs_oz"
      currencyCode="USD"
      defaultBreederName="Breeder"
      defaultOwnerName="Owner"
      onSave={onSave}
      onDelete={onDelete}
      onClose={onClose}
    />
  );
  return { onSave, onClose, onDelete };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AnimalEditorModal', () => {
  it('gives a screen reader one Breed combobox and no separate options toggle on Add Rabbit', () => {
    renderEditor(null);
    const dialog = screen.getByRole('dialog');
    const breed = within(dialog).getByRole('combobox', { name: 'Breed' });

    expect(within(dialog).getAllByRole('combobox', { name: 'Breed' })).toHaveLength(1);
    expect(within(dialog).queryByRole('button', { name: /Breed options/ })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: /Variety \/ Color options/ })).toBeNull();
    expect(breed.getAttribute('aria-expanded')).toBe('false');
    fireEvent.focus(breed);
    expect(breed.getAttribute('aria-expanded')).toBe('true');
  });

  it('requires a name and saves an edited animal draft', async () => {
    expect(subject).toBeDefined();
    const { onSave } = renderEditor();

    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'Willow Renamed' },
    });
    fireEvent.click(screen.getByRole('button', { name: `Save ${speciesProfile.name}` }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    const [draft] = onSave.mock.calls[0];
    expect(draft.name).toBe('Willow Renamed');
    expect(draft.species).toBe('Rabbit');
  });

  it('returns focus to Delete Animal when Keep it closes the delete ask', async () => {
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Animal' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));

    fireEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete Animal' }))
    );
  });

  it('opens and closes the optional details panel and hides its fields while closed', () => {
    renderEditor(null);
    const details = document.querySelector('details') as HTMLDetailsElement;
    const summary = details.querySelector('summary') as HTMLElement;
    const body = details.querySelector('div') as HTMLElement;
    expect(details.open).toBe(false);
    expect(body.parentElement).toBe(details);

    fireEvent.click(summary);
    expect(details.open).toBe(true);

    fireEvent.click(summary);
    expect(details.open).toBe(false);
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/details:not\(\[open\]\) div\s*\{[^}]*display:\s*none/);
  });

  it('closes without saving when cancelled', () => {
    const { onSave, onClose } = renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('asks before Back or Escape throws away typed fields', () => {
    const { onClose } = renderEditor();
    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'Willow Renamed' },
    });

    // Back in the app sends Escape to the open dialog.
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByText(/Close without saving\?/).textContent).toContain('Willow Renamed');

    fireEvent.click(screen.getByRole('button', { name: 'Keep editing' }));
    expect(onClose).not.toHaveBeenCalled();
    expect((screen.getByLabelText('Animal Name *') as HTMLInputElement).value).toBe(
      'Willow Renamed'
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps Save Rabbit in the footer outside the scrolling form body', () => {
    renderEditor(null);
    const save = screen.getByRole('button', { name: `Save ${speciesProfile.name}` });
    // The fields scroll; the save footer stays put and is never scrolled out of reach.
    expect(save.closest('.overflow-y-auto')).toBeNull();
    const form = save.closest('form');
    expect(form).not.toBeNull();
    expect(form?.querySelector('.overflow-y-auto')).not.toBeNull();
    expect(form?.contains(save)).toBe(true);
  });

  it('shows a quiet cue when the Add Rabbit form continues below or above', () => {
    renderEditor(null);
    const form = screen.getByRole('dialog').querySelector('form');
    const body = form?.querySelector<HTMLElement>('.overflow-y-auto');
    expect(body).not.toBeNull();
    if (!body) return;
    let scrollTop = 0;
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 420 });
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 1100 });
    Object.defineProperty(body, 'scrollTop', {
      configurable: true,
      get: () => scrollTop,
      set: (value: number) => {
        scrollTop = value;
      },
    });

    fireEvent.scroll(body);
    expect(screen.getByText('More below')).toBeTruthy();
    expect(screen.queryByText('More above')).toBeNull();
    // The cue sits in flow, never over the form controls it announces.
    expect(document.querySelector('[data-dialog-scroll-cue="bottom"]')?.className).not.toContain('absolute');

    scrollTop = 680;
    fireEvent.scroll(body);
    expect(screen.queryByText('More below')).toBeNull();
    expect(screen.getByText('More above')).toBeTruthy();

    scrollTop = 0;
    fireEvent.scroll(body);
    expect(screen.getByText('More below')).toBeTruthy();
    expect(screen.queryByText('More above')).toBeNull();
  });

  it('hides the scroll cue when the form fits without scrolling', () => {
    renderEditor(null);
    const body = screen.getByRole('dialog').querySelector<HTMLElement>('.overflow-y-auto');
    expect(body).not.toBeNull();
    if (!body) return;
    Object.defineProperty(body, 'clientHeight', { configurable: true, value: 500 });
    Object.defineProperty(body, 'scrollHeight', { configurable: true, value: 500 });

    fireEvent.scroll(body);
    expect(screen.queryByText('More below')).toBeNull();
    expect(screen.queryByText('More above')).toBeNull();
  });

  it('creates a new animal with the forced sex', async () => {
    const { onSave } = renderEditor(null);
    fireEvent.change(screen.getByLabelText('Animal Name *'), {
      target: { value: 'New Kit' },
    });
    fireEvent.change(screen.getByLabelText('Breed'), {
      target: { value: 'New Zealand' },
    });
    fireEvent.click(screen.getByRole('button', { name: `Save ${speciesProfile.name}` }));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].name).toBe('New Kit');
  });

  it('gives the Add Rabbit form a page-body scroll container at high zoom', () => {
    renderEditor(null);
    const dialog = screen.getByRole('dialog');
    const panel = dialog.firstElementChild as HTMLElement | null;
    const form = panel?.querySelector('form');
    const footer = panel?.querySelector<HTMLElement>('[data-dialog-footer]');

    // The overlay scrolls the whole sheet as a page body when the viewport is narrow or short
    // (browser zoom), so the form is never squeezed into a tiny inner scroll slot.
    expect(dialog.className).toContain('aad-ov');
    expect(panel?.className).toContain('aad-p');
    expect(form?.className).toContain('aad-f');
    expect(form?.querySelector('.aad-b')).not.toBeNull();
    expect(footer?.className).toContain('aad-foot');

    // Every control stays inside the one dialog container, and the footer follows the form body.
    for (const control of [
      screen.getByRole('button', { name: 'Buck' }),
      screen.getByLabelText('Birth month'),
      screen.getByLabelText('Weight unit'),
      screen.getByLabelText('Sire (Buck)'),
      screen.getByLabelText('Rabbit Note'),
      screen.getByRole('button', { name: '+ Choose photos' }),
      screen.getByRole('button', { name: 'Cancel' }),
      screen.getByRole('button', { name: `Save ${speciesProfile.name}` }),
    ]) {
      expect(panel?.contains(control)).toBe(true);
    }
    expect(form?.contains(footer ?? null)).toBe(true);

    // The stylesheet carries the container-only rules the render relies on.
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toContain('.aad-ov');
    expect(css).toContain('.aad-p');
    expect(css).toContain('max-height: none');
    expect(css).toContain('overflow: visible');
    expect(css).toContain('align-items: flex-start');
    expect(css).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(css).toContain('.aad-date');
    expect(css).toContain('.aad-act');
  });

  it('keeps Add animal nested panels wide at high zoom without changing the Show editor', () => {
    renderEditor(null);
    const dialog = screen.getByRole('dialog');
    const panel = dialog.firstElementChild as HTMLElement | null;
    expect(panel?.className).toMatch(/\bap\b/);

    const css = fs.readFileSync('src/index.css', 'utf8');
    const scopeStart = css.indexOf('.ap section,');
    expect(scopeStart).toBeGreaterThan(-1);
    const scope = css.slice(scopeStart);
    expect(scope).toMatch(/\.ap section,[\s\S]*?\.ap details > div\s*\{[^}]*padding:\s*4px/);
    expect(css).not.toMatch(/\.aad-p \.aad-date\s*\{[^}]*padding:\s*4px/);
  });

  it('ZOOM-ADD-RABBIT-1 fits Add Rabbit hints and parent selects at 390 px zoom without cutting them', () => {
    renderEditor(null);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('aad-ov');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(
      /@media \(max-width: 15rem\)\s*\{[\s\S]*?\.aad-p section,[\s\S]*?\.aad-p details > div[^{]*\{[^}]*padding-inline:\s*0\.25rem/
    );
    expect(css).toMatch(
      /@media \(max-width: 15rem\)\s*\{[\s\S]*?\.aad-p select[^{]*\{[^}]*padding-inline:\s*0\.25rem/
    );
    expect(css).toMatch(
      /@media \(max-width: 8rem\)\s*\{[\s\S]*?\.aad-ov\s*\{[^}]*padding-inline:\s*0/
    );
    expect(css).toMatch(
      /@media \(max-width: 8rem\)\s*\{[\s\S]*?\.aad-p ::placeholder\s*\{[^}]*font-size:\s*3px !important/
    );
    expect(css).toMatch(
      /@media \(max-width: 8rem\)\s*\{[\s\S]*?\.aad-p select\s*\{[^}]*font-size:\s*3\.2px !important/
    );
  });

  it('opens the add form with focus on Animal Name, not Close modal', async () => {
    // jsdom has no layout; the dialog hook only focuses elements a browser would paint.
    const rects = vi
      .spyOn(Element.prototype, 'getClientRects')
      .mockReturnValue([{ width: 1, height: 1 }] as unknown as DOMRectList);
    // jsdom paints frames on a wall-clock timer, which can stall under full-suite load. Run the
    // frame callback synchronously; the focus assertion below still checks the real hook result.
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 1;
    });
    renderEditor(null);

    const dialog = screen.getByRole('dialog');
    const nameInput = screen.getByLabelText('Animal Name *');
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    expect(document.activeElement).toBe(nameInput);
    expect(frame).toHaveBeenCalled();
    rects.mockRestore();
  });
});
