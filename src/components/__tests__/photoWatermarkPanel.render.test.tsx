// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Watermark } from '../Watermark';
import {
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

describe('Watermark', () => {
  beforeEach(() => {
    localStorage.clear();
    resetSandboxModuleOverridesCache();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    setSandboxModuleOverride('pedigree-cards', null);
    resetSandboxModuleOverridesCache();
  });

  it('stays absent by default and returns when the pedigree-cards override is active', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Watermark
        mark={{ set: onChange, farm: 'Oak Farm' }}
      />
    );
    expect(screen.queryByRole('button', { name: /watermark/i })).toBeNull();

    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    rerender(
      <Watermark
        mark={{ set: onChange, farm: 'Oak Farm' }}
      />
    );
    expect(screen.getByRole('button', { name: /watermark/i })).toBeTruthy();
  });

  it('renders labelled controls, toggles enable, and persists the choice', () => {
    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    const onChange = vi.fn();
    render(
      <Watermark
        mark={{ set: onChange, farm: 'Oak Farm' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /watermark/i }));

    const enable = screen.getByLabelText('Enable watermark');
    expect(enable).toBeTruthy();
    expect(screen.getByLabelText('Custom label')).toBeTruthy();
    expect(screen.getByLabelText('Include year')).toBeTruthy();
    expect(screen.getByLabelText('Position')).toBeTruthy();

    fireEvent.click(enable);
    expect(onChange).toHaveBeenCalledWith(expect.stringContaining('class="photo-watermark"'));
    expect(onChange.mock.calls.at(-1)?.[0]).toContain('Oak Farm');
    expect(localStorage.getItem('pedigree-photo-watermark-v1')).toContain('"enabled":true');
  });

  it('loads a saved preference on mount', () => {
    localStorage.setItem(
      'pedigree-photo-watermark-v1',
      JSON.stringify({ enabled: true, customText: 'Clover', includeYear: false, position: 'bottom-left' })
    );
    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    const onChange = vi.fn();
    render(
      <Watermark
        mark={{ set: onChange, farm: 'Oak Farm' }}
      />
    );
    expect(onChange).toHaveBeenCalledWith(expect.stringContaining('Clover'));
    expect(onChange.mock.calls.at(-1)?.[0]).not.toContain('2026');
    expect(onChange.mock.calls.at(-1)?.[0]).toContain('left:6px');
  });

  it('offers Card Language (print only) and emits localized card labels', () => {
    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    const onChange = vi.fn();
    const setCard = vi.fn();
    render(
      <Watermark
        mark={{ set: onChange, farm: 'Oak Farm', setCard }}
      />
    );
    const select = screen.getByLabelText('Card Language (print only)') as HTMLSelectElement;
    expect(select.value).toBe('en');
    expect(setCard).toHaveBeenCalledWith(expect.objectContaining({ lang: 'en' }));

    fireEvent.change(select, { target: { value: 'es' } });
    expect(select.value).toBe('es');
    const emitted = setCard.mock.calls.at(-1)?.[0] as {
      lang: string;
      localize: (html: string) => string;
    };
    expect(emitted.lang).toBe('es');
    const localized = emitted.localize('<html lang="en"><strong>DOB:</strong> Willow</html>');
    expect(localized).toContain('<html lang="es">');
    expect(localized).toContain('<strong>F. nac.:</strong>');
    expect(localized).toContain('Willow');
  });
});
