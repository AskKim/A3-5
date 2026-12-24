/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The farm identity panel: workspace and breeder names, contact block, address, logo upload against its sanitised sink and the breeder identity lines used on pedigrees.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import {
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  ShieldCheck,
  Sliders,
  Upload,
  X,
} from 'lucide-react';

import { isAppRouteEnabled } from '../../app/ModuleHider';

import type { SettingsSyncBindings } from './useSettingsSyncBindings';

export type IdentitySectionProps = Pick<
  SettingsSyncBindings,
  | 'baseId'
  | 'breederAddress'
  | 'breederCountry'
  | 'breederEmail'
  | 'breederLocation'
  | 'breederLogoDataUrl'
  | 'breederName'
  | 'breederPhone'
  | 'breederWebsite'
  | 'breederZip'
  | 'handleClearBreederLogo'
  | 'handleUploadBreederLogo'
  | 'logoError'
  | 'logoInputRef'
  | 'logoUploading'
  | 'safeBreederLogoDataUrl'
  | 'saveIdentityPreferences'
  | 'setBreederAddress'
  | 'setBreederCountry'
  | 'setBreederEmail'
  | 'setBreederLocation'
  | 'setBreederName'
  | 'setBreederPhone'
  | 'setBreederWebsite'
  | 'setBreederZip'
  | 'setShowcaseTagline'
  | 'setWorkspaceName'
  | 'showcaseTagline'
  | 'subunitOpen'
  | 'toggleSubunit'
  | 'workspaceName'
> & { logoClearing?: boolean };

export function IdentitySection(props: IdentitySectionProps) {
  const { baseId, breederAddress, breederCountry, breederEmail, breederLocation, breederLogoDataUrl, breederName, breederPhone, breederWebsite, breederZip, handleClearBreederLogo, handleUploadBreederLogo, logoClearing = false, logoError, logoInputRef, logoUploading, safeBreederLogoDataUrl, saveIdentityPreferences, setBreederAddress, setBreederCountry, setBreederEmail, setBreederLocation, setBreederName, setBreederPhone, setBreederWebsite, setBreederZip, setShowcaseTagline, setWorkspaceName, showcaseTagline, subunitOpen, toggleSubunit, workspaceName } = props;

  return (
    <>
            <section
              id={`${baseId}-section-identity`}
              aria-labelledby={`${baseId}-heading-identity`}
              className="scroll-mt-4 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-3xl p-5 sm:p-6 space-y-5 shadow-xs"
            >
              <button
                type="button"
                aria-expanded={subunitOpen.identity}
                aria-controls={`${baseId}-panel-identity`}
                onClick={() => toggleSubunit('identity')}
                className="w-full text-left flex items-start justify-between gap-3 group"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2
                      id={`${baseId}-heading-identity`}
                      className="font-display text-lg font-bold text-[var(--workspace-ink)] flex items-center gap-2"
                    >
                      <Sliders className="w-4 h-4 text-[var(--workspace-sage)] shrink-0" aria-hidden="true" />
                      <span>Farm &amp; Breeder Identity</span>
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--workspace-muted)] truncate">
                      {workspaceName || 'e.g. Willow Creek Rabbitry'}
                      {breederName ? ` · ${breederName}` : ''}
                      {breederLogoDataUrl ? ' · Logo set' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--workspace-muted)] mt-0.5">
                    Farm name, breeder identity, printed pedigree logo, and local contact details
                  </p>
                </div>
                <span className="inline-flex items-center shrink-0 text-[var(--workspace-muted)] group-hover:text-[var(--workspace-ink)] pt-1">
                  {subunitOpen.identity ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              {subunitOpen.identity && (
                <div
                  id={`${baseId}-panel-identity`}
                  className="space-y-5 pt-4 border-t border-[var(--workspace-border)]"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`${baseId}-workspaceName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Farm / Rabbitry Name
                      </label>
                      <input
                        id={`${baseId}-workspaceName`}
                        type="text"
                        value={workspaceName}
                        onChange={(e) => setWorkspaceName(e.target.value)}
                        onBlur={saveIdentityPreferences}
                        placeholder="e.g. Copper Creek Rabbitry"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${baseId}-breederName`}
                        className="block text-xs font-semibold text-[var(--workspace-ink)] mb-1"
                      >
                        Breeder Name (for Pedigrees)
                      </label>
                      <input
                        id={`${baseId}-breederName`}
                        type="text"
                        value={breederName}
                        onChange={(e) => setBreederName(e.target.value)}
                        onBlur={saveIdentityPreferences}
                        placeholder="e.g. Jane &amp; John Doe"
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-sm focus:border-[var(--workspace-sage)] transition-colors"
                      />
                      <p className="text-[11px] text-[var(--workspace-muted)] mt-1">
                        Your name or kennel name, as it should print on the certificate.
                      </p>
                    </div>
                  </div>

                  {/* Workspace / Rabbitry Logo */}
                  <div className="p-3.5 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {safeBreederLogoDataUrl ? (
                          <img
                            src={safeBreederLogoDataUrl}
                            alt={`${workspaceName || 'Farm'} logo`}
                            className="h-12 max-w-[120px] w-auto object-contain rounded-xl border border-[var(--workspace-border)] bg-white p-1 shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-xl border border-dashed border-[var(--workspace-border)] bg-[var(--workspace-surface)] flex items-center justify-center shrink-0 text-[var(--workspace-muted)]">
                            <ImageIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                            Farm Logo (Printed Pedigree Header)
                          </div>
                          <p className="text-[11px] text-[var(--workspace-muted)]">
                            Optional raster image (PNG/JPG/WebP) printed next to your farm name on formal pedigrees &amp; PDFs.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          ref={logoInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleUploadBreederLogo}
                          className="sr-only"
                          aria-label="Upload farm or rabbitry logo"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          {logoUploading ? 'Optimizing...' : breederLogoDataUrl ? 'Change Logo' : 'Upload Logo'}
                        </button>
                        {breederLogoDataUrl && (
                          <button
                            type="button"
                            disabled={logoClearing}
                            aria-busy={logoClearing}
                            onClick={handleClearBreederLogo}
                            aria-label="Remove farm logo"
                            className="min-h-[44px] px-2.5 py-1.5 rounded-xl border border-[var(--workspace-border)] hover:bg-[var(--workspace-danger)]/10 text-xs font-medium text-[var(--workspace-danger)] inline-flex items-center gap-1 transition-colors disabled:opacity-55"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    {logoError && (
                      <p role="alert" className="text-[11px] text-[var(--workspace-danger)]">
                        {logoError}
                      </p>
                    )}
                  </div>

                  {/* Optional Contact, Address & Local Privacy */}
                  <div className="p-4 rounded-2xl bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] space-y-3.5">
                    <div>
                      <div className="text-xs font-semibold text-[var(--workspace-ink)]">
                        Contact &amp; Address Info (Optional)
                      </div>
                      <p className="text-[11px] text-[var(--workspace-muted)] mt-0.5 leading-relaxed">
                        Used to populate printed pedigree headers and footers, including exported PDF
                        pedigrees.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)]/45 flex items-start gap-2.5 text-[11px] text-[var(--workspace-ink)]">
                      <ShieldCheck
                        className="w-4 h-4 text-[var(--workspace-sage)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>
                        <strong>100% Local Privacy:</strong> Stored strictly inside your private local browser database
                        — never uploaded to remote servers. Appears only on documents you explicitly export.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="md:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederAddress`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Street Address
                        </label>
                        <input
                          id={`${baseId}-breederAddress`}
                          type="text"
                          placeholder="e.g. 1420 Meadow Lane"
                          value={breederAddress}
                          onChange={(e) => setBreederAddress(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederLocation`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          City / State / Region
                        </label>
                        <input
                          id={`${baseId}-breederLocation`}
                          type="text"
                          placeholder="e.g. Anytown, ST"
                          value={breederLocation}
                          onChange={(e) => setBreederLocation(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label
                            htmlFor={`${baseId}-breederZip`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            ZIP / Postal Code
                          </label>
                          <input
                            id={`${baseId}-breederZip`}
                            type="text"
                            placeholder="e.g. 00000"
                            value={breederZip}
                            onChange={(e) => setBreederZip(e.target.value)}
                          onBlur={saveIdentityPreferences}
                            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`${baseId}-breederCountry`}
                            className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                          >
                            Country
                          </label>
                          <input
                            id={`${baseId}-breederCountry`}
                            type="text"
                            placeholder="e.g. USA / UK"
                            value={breederCountry}
                            onChange={(e) => setBreederCountry(e.target.value)}
                          onBlur={saveIdentityPreferences}
                            className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederPhone`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Phone Number
                        </label>
                        <input
                          id={`${baseId}-breederPhone`}
                          type="tel"
                          placeholder="(555) 123-4567"
                          value={breederPhone}
                          onChange={(e) => setBreederPhone(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`${baseId}-breederEmail`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Inquiry Email
                        </label>
                        <input
                          id={`${baseId}-breederEmail`}
                          type="email"
                          placeholder="breeder@example.com"
                          value={breederEmail}
                          onChange={(e) => setBreederEmail(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label
                          htmlFor={`${baseId}-breederWebsite`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Website / Public Link
                        </label>
                        <input
                          id={`${baseId}-breederWebsite`}
                          type="text"
                          placeholder="https://myrabbitry.github.io"
                          value={breederWebsite}
                          onChange={(e) => setBreederWebsite(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>

                      {isAppRouteEnabled('pedigree-cards') && (
                      <div className="md:col-span-2">
                        <label
                          htmlFor={`${baseId}-showcaseTagline`}
                          className="block text-[11px] font-medium text-[var(--workspace-muted)] mb-1"
                        >
                          Showcase Tagline / Pickup Terms
                        </label>
                        <input
                          id={`${baseId}-showcaseTagline`}
                          type="text"
                          placeholder="e.g. Registered breeding stock · Local pickup &amp; show transport available"
                          value={showcaseTagline}
                          onChange={(e) => setShowcaseTagline(e.target.value)}
                          onBlur={saveIdentityPreferences}
                          className="w-full min-h-[44px] px-3 py-1.5 rounded-xl bg-[var(--workspace-surface)] border border-[var(--workspace-border)] text-xs"
                        />
                      </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
