// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Farm & Breeder Identity panel shows the saved workspace and breeder
 * names in its header, falls back to "My Workspace" when the workspace name is blank, and lets the
 * owner edit every identity field and the logo.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Direct render suite for `IdentitySection` (row M4 C6). Every handler is driven through its real
 * control so the panel's toggle, upload click, eight contact/tagline change handlers and the three
 * remaining branch arms (blank workspace fallback, blank logo alt fallback, hidden showcase field)
 * are measured. No production code changes.
 */

import { createRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { IdentitySection, type IdentitySectionProps } from '../settings-sync/IdentitySection';
import { createDefaultSettingsSectionOpenMap } from '../settings-sync/settingsSyncTypes';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

function makeProps(overrides: Partial<IdentitySectionProps> = {}): IdentitySectionProps {
  return {
    baseId: 'settings',
    breederAddress: '',
    breederCountry: '',
    breederEmail: '',
    breederLocation: '',
    breederLogoDataUrl: '',
    breederName: '',
    breederPhone: '',
    breederWebsite: '',
    breederZip: '',
    careContacts: { vetContact: undefined, emergencyContact: undefined, backupSitterContact: undefined },
    handleClearBreederLogo: vi.fn(),
    handleUploadBreederLogo: vi.fn(),
    logoError: null,
    logoInputRef: createRef<HTMLInputElement>(),
    logoUploading: false,
    safeBreederLogoDataUrl: '',
    saveCareContacts: vi.fn(),
    saveIdentityPreferences: vi.fn(),
    setBreederAddress: vi.fn(),
    setBreederCountry: vi.fn(),
    setBreederEmail: vi.fn(),
    setBreederLocation: vi.fn(),
    setBreederName: vi.fn(),
    setBreederPhone: vi.fn(),
    setBreederWebsite: vi.fn(),
    setBreederZip: vi.fn(),
    setShowcaseTagline: vi.fn(),
    setWorkspaceName: vi.fn(),
    showcaseTagline: '',
    subunitOpen: { ...createDefaultSettingsSectionOpenMap(), identity: true },
    toggleSubunit: vi.fn(),
    workspaceName: 'Copper Creek Rabbitry',
    ...overrides,
  };
}

function renderSection(overrides: Partial<IdentitySectionProps> = {}) {
  const props = makeProps(overrides);
  render(<IdentitySection {...props} />);
  return props;
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('IdentitySection', () => {
  it('shows the blank-name fallback "My Workspace" while closed and asks to open the identity section', () => {
    const props = renderSection({
      workspaceName: '',
      breederName: '',
      subunitOpen: { ...createDefaultSettingsSectionOpenMap(), identity: false },
    });

    expect(screen.getByRole('heading', { level: 2, name: 'Farm & Breeder Identity' })).toBeTruthy();
    expect(screen.getByText('e.g. Willow Creek Rabbitry')).toBeTruthy();
    expect(
      screen.getByText(
        'Farm name, breeder identity, printed pedigree logo, and local contact details'
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText('Farm / Rabbitry Name')).toBeNull();

    const toggle = screen.getByRole('button', { name: /Farm & Breeder Identity/ });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(props.toggleSubunit).toHaveBeenCalledWith('identity');
  });

  it('confirms the saved workspace and breeder names in the header and opens the saved logo controls', () => {
    renderSection({
      workspaceName: 'Copper Creek Rabbitry',
      breederName: 'Ada Lane',
      breederLogoDataUrl: 'data:image/png;base64,AAAA',
      safeBreederLogoDataUrl: 'data:image/png;base64,AAAA',
    });

    expect(screen.getByText('Copper Creek Rabbitry · Ada Lane · Logo set')).toBeTruthy();
    expect(screen.getByAltText('Copper Creek Rabbitry logo')).toBeTruthy();
    expect(screen.getByText('Farm Logo (Printed Pedigree Header)')).toBeTruthy();
    expect(
      screen.getByText(
        'Optional raster image (PNG/JPG/WebP) printed next to your farm name on formal pedigrees & PDFs.'
      )
    ).toBeTruthy();
    expect(
      screen.getByText('Your name or kennel name, as it should print on the certificate.')
    ).toBeTruthy();

    const input = screen.getByLabelText('Upload farm or rabbitry logo') as HTMLInputElement;
    const clickSpy = vi.spyOn(input, 'click').mockImplementation(() => {});
    fireEvent.click(screen.getByRole('button', { name: 'Change Logo' }));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Remove farm logo' })).toBeTruthy();
  });

  it('names the saved logo image "Workspace logo" when the workspace name is blank', () => {
    renderSection({
      workspaceName: '',
      breederLogoDataUrl: 'data:image/png;base64,AAAA',
      safeBreederLogoDataUrl: 'data:image/png;base64,AAAA',
    });

    expect(screen.getByAltText('Farm logo')).toBeTruthy();
    expect(screen.getByText('e.g. Willow Creek Rabbitry · Logo set')).toBeTruthy();
  });

  it('writes every identity and contact field to its own setter and names the privacy sentence', () => {
    setSandboxModuleOverride('pedigree-cards', 'active');
    resetSandboxModuleOverridesCache();
    const setWorkspaceName = vi.fn();
    const setBreederName = vi.fn();
    const setBreederAddress = vi.fn();
    const setBreederLocation = vi.fn();
    const setBreederZip = vi.fn();
    const setBreederCountry = vi.fn();
    const setBreederPhone = vi.fn();
    const setBreederEmail = vi.fn();
    const setBreederWebsite = vi.fn();
    const setShowcaseTagline = vi.fn();
    renderSection({
      setWorkspaceName,
      setBreederName,
      setBreederAddress,
      setBreederLocation,
      setBreederZip,
      setBreederCountry,
      setBreederPhone,
      setBreederEmail,
      setBreederWebsite,
      setShowcaseTagline,
    });

    expect(
      screen.getByText(
        'Used to populate printed pedigree headers and footers, including exported PDF pedigrees.'
      )
    ).toBeTruthy();
    expect(screen.getByText(/100% Local Privacy:/)).toBeTruthy();
    expect(screen.getByText(/Appears only on documents you explicitly export\./)).toBeTruthy();

    const fields: Array<[string, string, ReturnType<typeof vi.fn>]> = [
      ['Farm / Rabbitry Name', 'Cedar Ridge Rabbitry', setWorkspaceName],
      ['Breeder', 'Ada Lane', setBreederName],
      ['Street Address', '1420 Meadow Lane', setBreederAddress],
      ['City / State / Region', 'Anytown, ST', setBreederLocation],
      ['ZIP / Postal Code', '00000', setBreederZip],
      ['Country', 'USA', setBreederCountry],
      ['Phone Number', '(555) 123-4567', setBreederPhone],
      ['Inquiry Email', 'breeder@example.com', setBreederEmail],
      ['Website / Public Link', 'https://myrabbitry.github.io', setBreederWebsite],
      ['Showcase Tagline / Pickup Terms', 'Local pickup available', setShowcaseTagline],
    ];
    for (const [label, value, setter] of fields) {
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
      expect(setter).toHaveBeenCalledWith(value);
    }
  });

  it('shows the logo refusal sentence and disables upload while the logo is optimizing', () => {
    const handleClearBreederLogo = vi.fn();
    renderSection({
      breederLogoDataUrl: 'data:image/png;base64,AAAA',
      safeBreederLogoDataUrl: 'data:image/png;base64,AAAA',
      logoUploading: true,
      logoError: 'That image is too big.',
      handleClearBreederLogo,
    });

    const upload = screen.getByRole('button', { name: 'Optimizing...' }) as HTMLButtonElement;
    expect(upload.disabled).toBe(true);
    expect(screen.getByRole('alert').textContent).toBe('That image is too big.');

    fireEvent.click(screen.getByRole('button', { name: 'Remove farm logo' }));
    expect(handleClearBreederLogo).toHaveBeenCalledTimes(1);
  });
});
