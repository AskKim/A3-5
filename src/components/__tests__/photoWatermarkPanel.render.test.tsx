// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WatermarkPanel } from '../WatermarkPanel';
import {
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';
import { DEFAULT_PHOTO_WATERMARK_OPTIONS } from '../../domain/photoWatermark';

describe('PhotoWatermarkPanel', () => {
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
      <WatermarkPanel
        watermark={{ options: DEFAULT_PHOTO_WATERMARK_OPTIONS, onChange, farmName: 'Oak Farm' }}
      />
    );
    expect(screen.queryByRole('button', { name: /watermark/i })).toBeNull();

    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    rerender(
      <WatermarkPanel
        watermark={{ options: DEFAULT_PHOTO_WATERMARK_OPTIONS, onChange, farmName: 'Oak Farm' }}
      />
    );
    expect(screen.getByRole('button', { name: /watermark/i })).toBeTruthy();
  });

  it('renders labelled controls, toggles enable, and persists the choice', () => {
    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    const onChange = vi.fn();
    render(
      <WatermarkPanel
        watermark={{ options: DEFAULT_PHOTO_WATERMARK_OPTIONS, onChange, farmName: 'Oak Farm' }}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /watermark/i }));

    const enable = screen.getByLabelText('Enable watermark');
    expect(enable).toBeTruthy();
    expect(screen.getByLabelText('Custom label')).toBeTruthy();
    expect(screen.getByLabelText('Include year')).toBeTruthy();
    expect(screen.getByLabelText('Position')).toBeTruthy();

    fireEvent.click(enable);
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ enabled: true }));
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
      <WatermarkPanel
        watermark={{ options: DEFAULT_PHOTO_WATERMARK_OPTIONS, onChange, farmName: 'Oak Farm' }}
      />
    );
    expect(onChange).toHaveBeenCalledWith({
      enabled: true,
      customText: 'Clover',
      includeYear: false,
      position: 'bottom-left',
    });
  });
});
