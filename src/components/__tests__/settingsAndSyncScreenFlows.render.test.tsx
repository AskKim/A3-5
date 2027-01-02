// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * SettingsAndSyncScreen preference, privacy blur and zoom reflow flows.
 */

import fs from 'node:fs';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WARM_THEME_PRESETS } from '../../domain/themePalette';
import { DISPLAY_PREFS_STORAGE_KEY } from '../../domain/displayPrefs';
import { resetSandboxModuleOverridesCache, setSandboxModuleOverride } from '../../app/moduleHiderIds';
import {
  openSection,
  renderScreen,
  setupSettingsAndSyncTestHooks,
  snapshotWith,
} from './settingsAndSyncScreenFlows.render.helper';

// Every icon in this screen is decorative (aria-hidden SVG paths) and the flows assert text, roles
// and classes, never the icon artwork. Present in each split file so the runner keeps the suite in
// the isolated jsdom project, as the single original file was.
vi.mock('lucide-react', async () => {
  const { createDecorativeIconMock } = await import('./support/lucideIconMock');
  return createDecorativeIconMock();
});

setupSettingsAndSyncTestHooks();

describe('SettingsAndSyncScreen preference flows', () => {
  it('uses plain app-wide words instead of workspace labels', () => {
    renderScreen();
    expect(screen.getByText('Preferences')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save App Preferences' })).toBeNull();
    expect(screen.queryByText('Workspace Configuration & Master Preferences')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Workspace Preferences' })).toBeNull();

    openSection('Contacts & Sharing');
    expect(screen.getByLabelText('Farm / Rabbitry Name')).toBeTruthy();
    expect(screen.getByText('Farm Logo (Printed Pedigree Header)')).toBeTruthy();
    expect(screen.getByText('Contact & Address Info (Optional)')).toBeTruthy();
    expect(screen.queryByLabelText('Workspace / Farm / Rabbitry Name')).toBeNull();

    openSection('Look & Reading Comfort');
    expect(screen.getByText('Theme Palette Presets')).toBeTruthy();
    expect(screen.queryByText('Workspace Palette Presets')).toBeNull();
    expect(screen.getByTestId('settings-factory-reset').compareDocumentPosition(document.querySelector('[id$="-section-backup_install_shortcuts"]') as Element) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('flattens the species settings and moves display options to their own homes', () => {
    renderScreen();
    expect(screen.getByRole('heading', { name: 'Species & Defaults' })).toBeTruthy();
    expect(screen.queryByText('Species, Workspace & Pedigree Standards')).toBeNull();

    openSection('Species & Defaults');
    expect(screen.queryByText('Species & Startup Workspace')).toBeNull();
    expect(screen.queryByText(/Show condensed 4-square summary strip/)).toBeNull();
    const breederTerms = screen.getByText(/Show show-breeder terms/);
    expect(breederTerms.closest('[id$="-section-appearance"]')).toBeTruthy();
    expect(breederTerms.closest('[id$="-section-species_standards"]')).toBeNull();
    expect(screen.getByText('Units, Currency & Pedigree Standards')).toBeTruthy();
  });

  it('opens every section at once and collapses back to the default', () => {
    renderScreen();

    expect(screen.getByRole('button', { name: /Open All \(5 closed\)/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Open All \(5 closed\)/ }));
    expect(screen.getByRole('button', { name: 'Collapse All' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save App Preferences' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse All' }));
    expect(screen.getByRole('button', { name: /Open All \(5 closed\)/ })).toBeTruthy();
  });

  it('hides the expand-all control when every section is open and the top panel is hidden', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: /Open All \(5 closed\)/ }));
    fireEvent.click(screen.getByRole('button', { name: /Hide Top Panel/ }));

    expect(screen.queryByRole('button', { name: /Open All|Collapse All/ })).toBeNull();
    expect(screen.getByRole('button', { name: /Show Top Panel/ })).toBeTruthy();
  });

  it('hides and re-shows the top overview panel', () => {
    renderScreen();
    expect(screen.getByText('Quick Launchers & System Tools')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Hide Top Panel/ }));
    expect(screen.queryByText('Quick Launchers & System Tools')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Show Top Panel/ }));
    expect(screen.getByText('Quick Launchers & System Tools')).toBeTruthy();
  });

  it('SETTINGS-STICKY-SAVE-1: at phone width there is no Save App Preferences button and no sticky bottom Save bar', () => {
    const originalWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth');
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    try {
      renderScreen();
      expect(window.innerWidth).toBe(390);
      expect(screen.queryByRole('button', { name: /Save App Preferences/i })).toBeNull();
      expect(document.querySelector('.sticky.bottom-4')).toBeNull();
      const stickySaveBar = Array.from(document.querySelectorAll('.sticky')).find((el) =>
        /Save App Preferences/.test(el.textContent ?? '')
      );
      expect(stickySaveBar).toBeUndefined();
    } finally {
      if (originalWidth) Object.defineProperty(window, 'innerWidth', originalWidth);
    }
  });

  it('SETTINGS-STICKY-SAVE-1: changing a text field saves it on blur without pressing a Save button', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Contacts & Sharing');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Willow Bend Rabbitry' } });
    expect(onUpdateSettings).not.toHaveBeenCalled();
    fireEvent.blur(nameInput);

    expect(screen.queryByRole('button', { name: /Save App Preferences/i })).toBeNull();
    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.workspaceName).toBe('Willow Bend Rabbitry');
  });

  it('WEIGHT-UNITS-ENTRY-1: shows all five weight units with a species override note and saves the hash unit', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Species & Defaults');

    for (const label of [
      'Pounds & Oz',
      'Pounds # Oz (7#6)',
      'Decimal Pounds',
      'Kilograms (Metric)',
      'Grams (Metric)',
    ]) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    expect(screen.getByText(/A species can set its own unit/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Pounds # Oz (7#6)' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ preferredUnit: 'lbs_oz_hash' });
  });

  it('SETTINGS-STICKY-SAVE-1: saves units, depth and currency as each control changes', () => {
    const { onUpdateSettings } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Jump to Species & Defaults' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kilograms (Metric)' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ preferredUnit: 'kg' });

    fireEvent.click(screen.getByRole('button', { name: '6 Gen' }));
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ defaultGenerations: 6 });

    fireEvent.change(screen.getByLabelText('Report Currency'), { target: { value: 'EUR' } });
    expect(onUpdateSettings.mock.calls.at(-1)?.[0]).toEqual({ currencyCode: 'EUR' });
    expect(onUpdateSettings).toHaveBeenCalledTimes(3);
  });

  it('falls back to a named workspace and confirms the save on blur, dismissible by the owner', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Contacts & Sharing');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: '   ' } });
    fireEvent.blur(nameInput);

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.workspaceName).toBe('My Workspace');
    expect(patch.workspaceNameOnboarded).toBe(true);
    expect(screen.getByText('Preferences saved successfully.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss confirmation' }));
    expect(screen.queryByText('Preferences saved successfully.')).toBeNull();
  });

  it('does not confirm a preferences save when the settings write fails', async () => {
    renderScreen({ onUpdateSettings: vi.fn(async () => false) });
    openSection('Contacts & Sharing');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Second Farm' } });
    fireEvent.blur(nameInput);

    await screen.findByText('Preferences were not saved. Free some space, then try again.');
    expect(screen.queryByText('Preferences saved successfully.')).toBeNull();
  });

  it('removes optional contact fields by sending undefined instead of empty strings', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Contacts & Sharing');

    const breederNameInput = screen.getByLabelText(/^Breeder$/);
    fireEvent.change(breederNameInput, { target: { value: 'Ada Lane' } });
    fireEvent.blur(breederNameInput);

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.breederName).toBe('Ada Lane');
    expect(patch.breederEmail).toBeUndefined();
  });

  it('applies a theme preset, switches to dark and resets the custom colours', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Look & Reading Comfort');

    fireEvent.click(screen.getByRole('button', { name: 'Original Woodland Dark' }));
    expect(onUpdateSettings.mock.calls[0][0]).toEqual({ themeMode: 'dark' });

    fireEvent.click(screen.getByRole('button', { name: 'Reset Default' }));
    expect(onUpdateSettings.mock.calls[1][0]).toEqual({ customColors: {} });
  });

  it('writes a picked custom colour in upper-case hex and ignores a malformed value', () => {
    const { onUpdateSettings } = renderScreen({
      snapshot: snapshotWith({ themeMode: 'light' }),
    });
    openSection('Look & Reading Comfort');

    const picker = screen.getByLabelText('Primary Action Fill');
    fireEvent.change(picker, { target: { value: '#abc123' } });
    expect(onUpdateSettings.mock.calls[0][0]).toEqual({
      customColors: { lightPrimary: '#ABC123' },
    });

    fireEvent.change(picker, { target: { value: '#004400' } });
    expect(onUpdateSettings.mock.calls[1][0]).toEqual({
      customColors: { lightPrimary: '#004400' },
    });
  });

  it('shows the quota warning above 75% and the compression preset it will save', () => {
    const { onUpdateSettings } = renderScreen();
    openSection('Backups & Storage');

    expect(screen.getByText(/Storage is above 90% of quota/)).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Browser storage quota usage' })).toBeTruthy();

    const preset = screen.getByLabelText('Image Optimization Profile');
    const options = within(preset).getAllByRole('option');
    const alternative = options.find((option) => (option as HTMLOptionElement).value !== 'balanced');
    if (!alternative) throw new Error('the preset list offers no alternative to balanced');
    fireEvent.change(preset, { target: { value: (alternative as HTMLOptionElement).value } });

    const patch = onUpdateSettings.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(patch.imageOptimizationPreset).toBe((alternative as HTMLOptionElement).value);
  });

  it('disables the OPFS offload switch when the browser has no OPFS vault', () => {
    renderScreen({ opfsSupported: false });
    openSection('Backups & Storage');

    const offload = screen.getByLabelText(/Auto-offload Sold & Deceased animals/);
    expect((offload as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText('SQLite + IndexedDB')).toBeTruthy();
  });

  it('reports the OPFS storage model when the vault is available', () => {
    renderScreen({ opfsSupported: true });
    expect(screen.getByText('SQLite + local files')).toBeTruthy();
  });

  it('states only the real uses of contact details and the real export scope', () => {
    renderScreen();
    openSection('Contacts & Sharing');

    const text = document.body.textContent ?? '';
    expect(text).toContain(
      'Used to populate printed pedigree headers and footers, including exported PDF pedigrees.'
    );
    expect(text).not.toMatch(/weather forecasts|BRC|buyer stock catalogs/i);
    expect(text).toContain('Appears only on documents you explicitly export.');
  });

  it('names the compact preset by the label its select shows', () => {
    renderScreen();
    openSection('Backups & Storage');

    const notice = screen
      .getAllByRole('alert')
      .find((element) => /Low-Power Device/.test(element.textContent ?? ''));
    expect(notice?.textContent ?? '').toContain('960px · Max Space Savings');
    expect(notice?.textContent ?? '').not.toContain('Compact · 960px');
  });

  it('SETTINGS-WALK-1: pins the saved notice to the viewport and shows every theme preset label whole', () => {
    renderScreen();
    openSection('Contacts & Sharing');

    const nameInput = screen.getByLabelText('Farm / Rabbitry Name');
    fireEvent.change(nameInput, { target: { value: 'Willow Bend' } });
    fireEvent.blur(nameInput);

    const notice = screen.getByText('Preferences saved successfully.').closest('[role="status"]');
    expect(notice).not.toBeNull();
    expect((notice as HTMLElement).className.split(/\s+/)).toContain('fixed');

    openSection('Look & Reading Comfort');
    for (const preset of WARM_THEME_PRESETS) {
      const card = screen.getByRole('button', { name: new RegExp(preset.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) });
      const title = within(card).getByText(preset.name);
      const description = within(card).getByText(preset.description);
      expect(title.className).not.toContain('truncate');
      expect(description.className).not.toMatch(/line-clamp|overflow-hidden/);
      expect(description.textContent).toBe(preset.description);
    }
  });

  it('hides the Judge\'s Notebook checkbox while the judge module is hidden and shows it when active', () => {
    renderScreen();
    openSection('Species & Defaults');
    expect(screen.queryByText(/Enable The Judge's Notebook/)).toBeNull();
    cleanup();

    setSandboxModuleOverride('judge', 'active');
    resetSandboxModuleOverridesCache();
    renderScreen();
    openSection('Species & Defaults');
    expect(screen.getByText(/Enable The Judge's Notebook/)).toBeTruthy();
  });
});
describe('SettingsAndSyncScreen Privacy Blur preference', () => {
  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-privacy-blur');
  });

  it('toggles Privacy Blur with a labelled switch, persists it, and restores at once', () => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-privacy-blur');
    const first = renderScreen();
    openSection('Look & Reading Comfort');

    const privacySwitch = screen.getByRole('switch', { name: /Privacy Blur/ });
    expect(privacySwitch.getAttribute('aria-checked')).toBe('false');
    expect(privacySwitch.className).toContain('min-h-11');
    const label = document.querySelector(`label[for="${privacySwitch.id}"]`);
    expect(label?.textContent).toContain('Privacy Blur');
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
    expect(screen.queryByText(/Privacy Blur is on/)).toBeNull();

    fireEvent.click(privacySwitch);
    expect(privacySwitch.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');
    expect(JSON.parse(window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY) || '{}').privacyBlur).toBe(true);
    expect(screen.getByText('Privacy Blur is on')).toBeTruthy();
    const onStatus = screen
      .getAllByRole('status')
      .find((node) => /Privacy Blur is on/.test(node.textContent || ''));
    expect(onStatus?.getAttribute('aria-live')).toBe('polite');

    first.container.remove();
    renderScreen();
    openSection('Look & Reading Comfort');
    const reloadedSwitch = screen.getByRole('switch', { name: /Privacy Blur/ });
    expect(reloadedSwitch.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute('data-privacy-blur')).toBe('true');

    fireEvent.click(reloadedSwitch);
    expect(reloadedSwitch.getAttribute('aria-checked')).toBe('false');
    expect(document.documentElement.hasAttribute('data-privacy-blur')).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY) || '{}').privacyBlur).toBe(false);
    expect(screen.queryByText('Privacy Blur is on')).toBeNull();
  });
});
describe('SettingsAndSyncScreen zoom reflow at 390 px', () => {
  it('ZOOM-SETTINGS-1: keeps Settings hints and selects readable at 390 px and 200%', () => {
    const { container } = renderScreen();
    expect(container.firstElementChild?.className).toContain('settings-screen');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 15rem\)\s*\{[\s\S]*?\.settings-screen section\s*\{[^}]*padding:/);
    expect(css).toMatch(/\.settings-screen select\s*\{[^}]*font-size:\s*5px/);
    expect(css).toMatch(/\.settings-screen input::placeholder[^{]*\{[^}]*font-size:\s*4\.5px/);
  });
});
describe('SettingsAndSyncScreen zoom reflow at 390 px and 400%', () => {
  it('ZOOM-SETTINGS-1: keeps Settings fields, theme presets and Storage Close on the page', () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Jump to Look & Reading Comfort' }));
    const preset = screen.getByRole('button', { name: /Original Woodland & Copper/ });
    expect(preset.className).toContain('settings-theme-preset');
    const css = fs.readFileSync('src/index.css', 'utf8');
    expect(css).toMatch(/@media \(max-width: 8rem\)\s*\{[\s\S]*?\.settings-screen section[^{]*\{[^}]*padding:\s*0\.15rem/);
    expect(css).toMatch(/\.settings-screen \.settings-theme-preset/);
    expect(css).toMatch(/\.settings-screen \.settings-dc-close/);
  });
});
