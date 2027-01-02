/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The farm identity panel: workspace and breeder names, contact block, address, logo upload against its sanitised sink and the breeder identity lines used on pedigrees.
 * PART 2 — FOR AI / DEVELOPERS: IMP-597; the bindings slice this panel reads is its props type.
 */

import { CLASSES } from './settingsClasses';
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
import { CareContactsBlock } from './CareContactsBlock';

export type IdentitySectionProps = Pick<
  SettingsSyncBindings,
  | 'baseId'
  | 'breederAddress'
  | 'careContacts'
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
  | 'saveCareContacts'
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

const IDENTITY_INPUT_CLASS =
  `privacy-sensitive w-full ${CLASSES.I} ${CLASSES.t} ${CLASSES.z}`;
const IDENTITY_LABEL_CLASS =
  'block text-[11px] font-medium text-[var(--workspace-muted)] mb-1';
const IDENTITY_TOP_LABEL_CLASS = `block text-xs ${CLASSES.c} mb-1`;
const IDENTITY_TOP_INPUT_CLASS =
  `privacy-sensitive w-full min-h-[44px] px-3.5 py-2 ${CLASSES.n} ${CLASSES.a} text-xs focus:border-[var(--workspace-sage)] transition-colors`;

function IdentityField({
  baseId,
  field,
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  type = 'text',
  span,
  labelClass = IDENTITY_LABEL_CLASS,
  inputClass = IDENTITY_INPUT_CLASS,
  help,
}: {
  baseId: string;
  field: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder: string;
  type?: string;
  span?: string;
  labelClass?: string;
  inputClass?: string;
  help?: string;
}) {
  const id = `${baseId}-${field}`;
  return (
    <div className={span}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={inputClass}
      />
      {help && <p className={`${CLASSES.b} mt-1`}>{help}</p>}
    </div>
  );
}

export function IdentitySection(props: IdentitySectionProps) {
  const { baseId, breederAddress, breederCountry, breederEmail, breederLocation, breederLogoDataUrl, breederName, breederPhone, breederWebsite, breederZip, handleClearBreederLogo, handleUploadBreederLogo, logoClearing = false, logoError, logoInputRef, logoUploading, careContacts, safeBreederLogoDataUrl, saveCareContacts, saveIdentityPreferences, setBreederAddress, setBreederCountry, setBreederEmail, setBreederLocation, setBreederName, setBreederPhone, setBreederWebsite, setBreederZip, setShowcaseTagline, setWorkspaceName, showcaseTagline, subunitOpen, toggleSubunit, workspaceName } = props;
  const identitySummary = `${workspaceName || 'e.g. Willow Creek Rabbitry'}${breederName ? ` · ${breederName}` : ''}${breederLogoDataUrl ? ' · Logo set' : ''}`;

  return (
    <>
            <section
              id={`${baseId}-section-identity`}
              aria-labelledby={`${baseId}-heading-identity`}
              className={`scroll-mt-4 ${CLASSES.t} ${CLASSES.D}`}
            >
              <button
                type="button"
                aria-expanded={subunitOpen.identity}
                aria-controls={`${baseId}-panel-identity`}
                onClick={() => toggleSubunit('identity')}
                className={CLASSES.O}
              >
                <div className="min-w-0 flex-1">
                  <div className={`flex ${CLASSES.C}`}>
                    <h2
                      id={`${baseId}-heading-identity`}
                      className={CLASSES.y}
                    >
                      <Sliders className={`w-4 h-4 ${CLASSES.q}`} aria-hidden="true" />
                      <span>Farm &amp; Breeder Identity</span>
                    </h2>
                    <span
                      className={`font-mono ${CLASSES.b} truncate privacy-sensitive`}
                      title={identitySummary}
                    >
                      {identitySummary}
                    </span>
                  </div>
                  <p className={`${CLASSES.E} mt-0.5`}>
                    Farm name, breeder identity, printed pedigree logo, and local contact details
                  </p>
                </div>
                <span className={`inline-flex ${CLASSES.u}`}>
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
                  className={`space-y-5 pt-4 ${CLASSES.f}`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <IdentityField
                      baseId={baseId}
                      field="workspaceName"
                      label="Farm / Rabbitry Name"
                      value={workspaceName}
                      onChange={setWorkspaceName}
                      onBlur={saveIdentityPreferences}
                      placeholder="e.g. Copper Creek Rabbitry"
                      labelClass={IDENTITY_TOP_LABEL_CLASS}
                      inputClass={IDENTITY_TOP_INPUT_CLASS}
                    />
                    <IdentityField
                      baseId={baseId}
                      field="breederName"
                      label="Breeder"
                      value={breederName}
                      onChange={setBreederName}
                      onBlur={saveIdentityPreferences}
                      placeholder="e.g. Jane &amp; John Doe"
                      labelClass={IDENTITY_TOP_LABEL_CLASS}
                      inputClass={IDENTITY_TOP_INPUT_CLASS}
                      help="Your name or kennel name, as it should print on the certificate."
                    />
                  </div>

                  {/* Workspace / Rabbitry Logo */}
                  <div className={`p-3.5 ${CLASSES.j} border ${CLASSES.J}`}>
                    <div className={`flex flex-wrap ${CLASSES.m} gap-3`}>
                      <div className="flex items-center gap-3 min-w-0">
                        {safeBreederLogoDataUrl ? (
                          <img
                            src={safeBreederLogoDataUrl}
                            alt={`${workspaceName || 'Farm'} logo`}
                            className={`h-12 max-w-[120px] w-auto object-contain rounded-xl ${CLASSES.a} bg-white p-1 shrink-0`}
                          />
                        ) : (
                          <div className={`h-12 w-12 rounded-xl border border-dashed ${CLASSES.k} flex items-center justify-center shrink-0 text-[var(--workspace-muted)]`}>
                            <ImageIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className={`text-xs ${CLASSES.c}`}>
                            Farm Logo (Printed Pedigree Header)
                          </div>
                          <p className={CLASSES.b}>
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
                          tabIndex={-1}
                          aria-label="Upload farm or rabbitry logo"
                        />
                        <button
                          type="button"
                          disabled={logoUploading}
                          onClick={() => logoInputRef.current?.click()}
                          className={`${CLASSES.I} border ${CLASSES.k} ${CLASSES.x} font-medium ${CLASSES.g} gap-1.5 transition-colors`}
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
                            className={`min-h-[44px] px-2.5 py-1.5 rounded-xl ${CLASSES.a} hover:bg-[var(--workspace-danger)]/10 text-xs font-medium text-[var(--workspace-danger)] ${CLASSES.g} gap-1 transition-colors disabled:opacity-55`}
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
                  <div className={`p-4 ${CLASSES.j} ${CLASSES.a} space-y-3.5`}>
                    <div>
                      <div className={`text-xs ${CLASSES.c}`}>
                        Contact &amp; Address Info (Optional)
                      </div>
                      <p className={`${CLASSES.b} mt-0.5 leading-relaxed`}>
                        Used to populate printed pedigree headers and footers, including exported PDF
                        pedigrees.
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl border border-[var(--workspace-sage)]/50 bg-[var(--workspace-sage-tint)]/45 flex items-start gap-2.5 text-[11px] text-[var(--workspace-ink)]">
                      <ShieldCheck
                        className={`w-4 h-4 ${CLASSES.q} mt-0.5`}
                        aria-hidden="true"
                      />
                      <span>
                        <strong>100% Local Privacy:</strong> Stored strictly inside your private local browser database
                        — never uploaded to remote servers. Appears only on documents you explicitly export.
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <IdentityField
                        baseId={baseId}
                        field="breederAddress"
                        label="Street Address"
                        value={breederAddress}
                        onChange={setBreederAddress}
                        onBlur={saveIdentityPreferences}
                        placeholder="e.g. 1420 Meadow Lane"
                        span="md:col-span-2"
                      />
                      <IdentityField
                        baseId={baseId}
                        field="breederLocation"
                        label="City / State / Region"
                        value={breederLocation}
                        onChange={setBreederLocation}
                        onBlur={saveIdentityPreferences}
                        placeholder="e.g. Anytown, ST"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <IdentityField
                          baseId={baseId}
                          field="breederZip"
                          label="ZIP / Postal Code"
                          value={breederZip}
                          onChange={setBreederZip}
                          onBlur={saveIdentityPreferences}
                          placeholder="e.g. 00000"
                        />
                        <IdentityField
                          baseId={baseId}
                          field="breederCountry"
                          label="Country"
                          value={breederCountry}
                          onChange={setBreederCountry}
                          onBlur={saveIdentityPreferences}
                          placeholder="e.g. USA / UK"
                        />
                      </div>
                      <IdentityField
                        baseId={baseId}
                        field="breederPhone"
                        label="Phone Number"
                        value={breederPhone}
                        onChange={setBreederPhone}
                        onBlur={saveIdentityPreferences}
                        placeholder="(555) 123-4567"
                        type="tel"
                      />
                      <IdentityField
                        baseId={baseId}
                        field="breederEmail"
                        label="Inquiry Email"
                        value={breederEmail}
                        onChange={setBreederEmail}
                        onBlur={saveIdentityPreferences}
                        placeholder="breeder@example.com"
                        type="email"
                      />
                      <IdentityField
                        baseId={baseId}
                        field="breederWebsite"
                        label="Website / Public Link"
                        value={breederWebsite}
                        onChange={setBreederWebsite}
                        onBlur={saveIdentityPreferences}
                        placeholder="https://myrabbitry.github.io"
                        span="md:col-span-2"
                      />
                      {isAppRouteEnabled('pedigree-cards') && (
                        <IdentityField
                          baseId={baseId}
                          field="showcaseTagline"
                          label="Showcase Tagline / Pickup Terms"
                          value={showcaseTagline}
                          onChange={setShowcaseTagline}
                          onBlur={saveIdentityPreferences}
                          placeholder="e.g. Registered breeding stock · Local pickup &amp; show transport available"
                          span="md:col-span-2"
                        />
                      )}
                    </div>
                  </div>

                  {/* Optional vet, emergency and barn sitter contacts */}
                  <div className={`p-4 ${CLASSES.j} ${CLASSES.a} space-y-3.5`}>
                    <div>
                      <div className={`text-xs ${CLASSES.c}`}>Care Contacts (Optional)</div>
                      <p className={`${CLASSES.b} mt-0.5 leading-relaxed`}>
                        These print on the barn sitter care sheet. They stay on this device.
                      </p>
                    </div>
                    <CareContactsBlock
                      baseId={`${baseId}-care-contacts`}
                      contacts={careContacts}
                      onSave={saveCareContacts}
                    />
                  </div>
                </div>
              )}
            </section>
    </>
  );
}
