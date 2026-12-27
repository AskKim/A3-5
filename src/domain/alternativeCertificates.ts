/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Produces printable certificates for cases the standard pedigree form does not cover.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure TypeScript Alternative Certificate Generators (`src/domain/alternativeCertificates.ts`).
 *
 * Produces printable self-contained `.HTM` documents for:
 * 1. Pet-Sale Birth Certificate — strictly omits breeder contact info, pricing, stud terms,
 *    and breeder certification/contact footers so pet homes get a warm keepsake birth record.
 * 2. Breeding / Service Certificate — documents Sire, Dam, service dates, projected due date,
 *    litter outcomes (if born), service fee info, COI, and owner certification signatures.
 *
 * CROSS-PLATFORM MIGRATION GUARDRAIL:
 * 100% pure TypeScript with ZERO browser DOM (`window`, `document`) dependencies.
 */

import { SLUG_NON_ALNUM_PATTERN, escapeSafeHtml, sanitizeSafeRasterImageDataUrl } from './inputSanitization';
import {
  Animal,
  WorkspaceSettings,
  BreedingRecord,
  formatBreedingStatusForSpecies,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  formatWeight,
  getSpeciesParentLabels,
  cleanWorkspacePersonName,
  isDeletedAnimalStub,
  normalizeCurrencyCode,
  todayDateIso,
  resolveSpeciesProfile,
  resolveSpeciesWeightUnit,
  SpeciesProfile,
} from './models';
import { PedigreeColorPresetId, resolvePedigreePrintTheme } from './pedigreePrintStyles';

function formatKeeperBreedingStatus(
  status: Parameters<typeof formatBreedingStatusForSpecies>[0],
  sp?: SpeciesProfile
): string {
  if (status === 'Planned') return 'Planned pairing';
  if (status === 'Palpated Positive') return 'Pregnancy check confirmed';
  if (status === 'Missed') return 'Missed or slipped';
  return formatBreedingStatusForSpecies(status, sp);
}
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';

/** One rule for the placeholder, shared with every screen that prefills a name. */
export const cleanCertificateName = cleanWorkspacePersonName;

/**
 * One display name for a certificate: the workspace name, else the breeder name, else the project
 * name. `'My Workspace'` is the onboarding placeholder, so it never prints as a real name.
 */
export function resolveCertificateWorkspaceName(
  settings: Pick<WorkspaceSettings, 'workspaceName' | 'breederName'>
): string {
  return (
    cleanCertificateName(settings.workspaceName) ||
    cleanCertificateName(settings.breederName) ||
    'The Free Pedigree Project'
  );
}

/**
 * The record's own id for a certificate. A built-in sample row carries an internal `seed-…` key, and
 * printing that key tells the reader nothing, so the sample case says what it is in words.
 */
export function formatCertificateRecordId(rawId?: string | null): string {
  const id = (rawId ?? '').trim();
  if (!id) return 'Unknown';
  // The sample herd's own rows; keeping the test local keeps this pure document module free of
  // the model graph, which is what the print chunk's size depends on.
  return id.startsWith('seed-') ? 'Sample record' : id;
}

type CertificateNumberKind = 'registration' | 'grandChampion';

/**
 * Prints a stored registration or Grand Champion number under the card's existing `Reg # / GC #`
 * label without repeating the label word: a value that already starts with `Reg`, `Reg.`, `Reg #`,
 * `Registration`, `ARBA`, `REG-`, `GC` or `GC-` is kept as-is, and a bare number gains one word.
 * A name such as `REGAN-12` does not start with a label and is left untouched.
 */
export function formatCertificateNumber(value: string, kind: CertificateNumberKind): string {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return '';
  const prefixed =
    kind === 'registration'
      ? /^(?:reg(?:istration)?|arba)(?![a-z])/i.test(trimmed)
      : /^gc(?![a-z])/i.test(trimmed);
  return prefixed ? trimmed : `${kind === 'registration' ? 'Reg' : 'GC'} ${trimmed}`;
}

interface PetBirthCertificateOptions {
  /** Optional companion family / adopter name printed on the certificate. */
  companionFamilyName?: string;
  /** Optional keepsake message (falls back to a gentle companion blessing). */
  keepsakeMessage?: string;
  /** Optional photo data URL for the animal's portrait. */
  primaryPhotoDataUrl?: string;
  /** Color theme preset (all backgrounds remain crisp #FFFFFF). */
  colorPreset?: PedigreeColorPresetId;
}

export function buildPetBirthCertificateFileName(animal: Animal): string {
  const slug = (animal.name || animal.tattoo || animal.id || 'pet')
    .trim()
    .toLowerCase()
    .replace(SLUG_NON_ALNUM_PATTERN, '-')
    .replace(/^-+|-+$/g, '');
  return `birth-certificate-${slug || 'pet'}.htm`;
}

/**
 * Generates a pet-sale Birth Certificate `.HTM` document.
 * Intentionally omits all breeder contact info, phone/email/website footers, and commercial pricing.
 */
export function generatePetBirthCertificateHtml(
  animal: Animal,
  allAnimals: Animal[],
  speciesProfiles: SpeciesProfile[],
  settings: WorkspaceSettings,
  options?: PetBirthCertificateOptions
): string {
  const sp = resolveSpeciesProfile(animal.species, speciesProfiles);
  const parentLabels = getSpeciesParentLabels(sp);
  const theme = resolvePedigreePrintTheme(
    { colorPreset: options?.colorPreset ?? 'classic_sage' },
    settings.customColors
  );
  const safePhoto = sanitizeSafeRasterImageDataUrl(options?.primaryPhotoDataUrl);
  const sire = animal.sireId
    ? allAnimals.find((a) => a.id === animal.sireId && a.species.toLowerCase() === animal.species.toLowerCase())
    : undefined;
  const dam = animal.damId
    ? allAnimals.find((a) => a.id === animal.damId && a.species.toLowerCase() === animal.species.toLowerCase())
    : undefined;

  const companionHome = (options?.companionFamilyName || animal.buyerName || '').trim();
  const keepsakeMessage = (
    options?.keepsakeMessage ||
    `Presented as a keepsake companion birth record for ${animal.name || 'your new companion'}. May you share many happy, healthy years together.`
  ).trim();
  const sexDisplay = formatSexForSpecies(animal.sex, sp);
  const effectiveWeightUnit = resolveSpeciesWeightUnit(sp, settings);

  return renderHtmlDocument({
    title: `Birth Certificate - ${escapeSafeHtml(animal.name)}`,
    styles: `
  @page { size: letter landscape; margin: 12mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; margin: 0; padding: 0; }
  body { font-family: Georgia, "Times New Roman", serif; padding: 18px; max-width: 10.2in; margin: 0 auto; }
  .cert-outer { border: 4px double ${theme.borderHex}; border-radius: 12px; padding: 22px 28px; background: #ffffff; box-sizing: border-box; }
  .cert-inner { border: 1px solid ${theme.cellBorderHex}; border-radius: 8px; padding: 22px 26px; background: #ffffff; }
  .banner { text-align: center; border-bottom: 1.5px solid ${theme.borderHex}; padding-bottom: 14px; margin-bottom: 18px; }
  .eyebrow { font-family: Arial, Helvetica, sans-serif; font-size: 11px; letter-spacing: 0.22em; text-transform: uppercase; color: ${theme.accentHex}; margin-bottom: 6px; font-weight: bold; }
  .title { font-size: 30px; font-weight: bold; color: ${theme.primaryHex}; margin: 0; letter-spacing: 0.03em; }
  .subtitle { font-size: 13px; color: ${theme.mutedInkHex}; margin-top: 4px; font-style: italic; }
  .hero { display: flex; align-items: center; gap: 22px; margin-bottom: 18px; flex-wrap: wrap; }
  .portrait { width: 132px; height: 132px; object-fit: cover; border-radius: 14px; border: 2px solid ${theme.borderHex}; flex-shrink: 0; }
  .pet-focus { flex: 1; min-width: 240px; }
  .pet-name { font-size: 28px; font-weight: bold; color: ${theme.primaryHex}; margin: 0 0 6px 0; }
  .pet-tagline { font-size: 14px; color: ${theme.inkHex}; line-height: 1.45; }
  .details-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 16px; border: 1px solid ${theme.cellBorderHex}; border-radius: 8px; padding: 14px 16px; margin-bottom: 16px; background: #ffffff; }
  .field-label { font-family: Arial, Helvetica, sans-serif; font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: ${theme.mutedInkHex}; margin-bottom: 2px; }
  .field-value { font-size: 13.5px; font-weight: bold; color: ${theme.inkHex}; }
  .parents-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
  .parent-box { border: 1px solid ${theme.cellBorderHex}; border-radius: 8px; padding: 10px 14px; }
  .parent-box.sire { border-left: 4px solid ${theme.sireHex}; }
  .parent-box.dam { border-left: 4px solid ${theme.damHex}; }
  .keepsake { text-align: center; font-style: italic; font-size: 13px; line-height: 1.55; color: ${theme.mutedInkHex}; border-top: 1px solid ${theme.cellBorderHex}; padding-top: 14px; margin-top: 6px; }
  .companion-line { text-align: center; font-size: 13.5px; color: ${theme.primaryHex}; font-weight: bold; margin-bottom: 10px; }
  .issued-note { text-align: center; font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: ${theme.mutedInkHex}; margin-top: 12px; }
  @media print {
    body { padding: 0; max-width: none; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  }
`,
    body: `
  <div class="cert-outer">
    <div class="cert-inner">
      <div class="banner">
        <div class="eyebrow">Companion Livestock Keepsake</div>
        <h1 class="title">Certificate of Birth</h1>
        <div class="subtitle">Official Companion ${escapeSafeHtml(sp.name)} Birth Record</div>
      </div>

      <div class="hero">
        ${safePhoto ? `<img class="portrait" src="${safePhoto}" alt="${escapeSafeHtml(animal.name)}" />` : ''}
        <div class="pet-focus">
          <h2 class="pet-name">${escapeSafeHtml(animal.name || 'Unnamed Companion')}</h2>
          <div class="pet-tagline">
            This certifies the birth of <strong>${escapeSafeHtml(animal.name || 'this companion')}</strong>, a
            <strong>${escapeSafeHtml(animal.variety ? `${animal.variety} ` : '')}${escapeSafeHtml(animal.breed || sp.name)}</strong>
            (${escapeSafeHtml(sexDisplay)}), born on
            <strong>${escapeSafeHtml(formatReadableDate(animal.birthDateIso))}</strong>.
          </div>
        </div>
      </div>

      <div class="details-grid">
        <div>
          <div class="field-label">Birth Date</div>
          <div class="field-value">${escapeSafeHtml(formatReadableDate(animal.birthDateIso))}</div>
        </div>
        <div>
          <div class="field-label">Breed &amp; Coat Variety</div>
          <div class="field-value">${escapeSafeHtml([animal.breed, animal.variety].filter(Boolean).join(' · ') || sp.name)}</div>
        </div>
        <div>
          <div class="field-label">Sex</div>
          <div class="field-value">${escapeSafeHtml(sexDisplay)}</div>
        </div>
        <div>
          <div class="field-label">Identification / Ear ID</div>
          <div class="field-value">${escapeSafeHtml(animal.tattoo || 'Companion Pet (Unmarked)')}</div>
        </div>
        <div>
          <div class="field-label">Species</div>
          <div class="field-value">${escapeSafeHtml(sp.name)}</div>
        </div>
        <div>
          <div class="field-label">Recorded Weight</div>
          <div class="field-value">${animal.weightGrams > 0 ? escapeSafeHtml(formatWeight(animal.weightGrams, effectiveWeightUnit)) : 'Not recorded'}</div>
        </div>
      </div>

      <div class="parents-row">
        <div class="parent-box sire">
          <div class="field-label">${escapeSafeHtml(parentLabels.sire)}</div>
          <div class="field-value">${escapeSafeHtml(sire ? `${sire.name}${sire.variety ? ` (${sire.variety})` : ''}` : 'Not Listed')}</div>
        </div>
        <div class="parent-box dam">
          <div class="field-label">${escapeSafeHtml(parentLabels.dam)}</div>
          <div class="field-value">${escapeSafeHtml(dam ? `${dam.name}${dam.variety ? ` (${dam.variety})` : ''}` : 'Not Listed')}</div>
        </div>
      </div>

      ${
        companionHome
          ? `<div class="companion-line">Welcomed Home By: ${escapeSafeHtml(companionHome)}</div>`
          : ''
      }

      <div class="keepsake">${escapeSafeHtml(keepsakeMessage)}</div>
      <div class="issued-note">Companion Birth Record Issued ${escapeSafeHtml(formatReadableDate(todayDateIso()))}</div>
    </div>
  </div>
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1.0', orientation: 'landscape' }),
  });
}

interface BreedingCertificateOptions {
  breederContactLine?: string;
  showBreederLogo?: boolean;
  breederLogoDataUrl?: string;
  studOwnerName?: string;
  damOwnerName?: string;
  serviceNotes?: string;
  colorPreset?: PedigreeColorPresetId;
}

export function buildBreedingCertificateFileName(breeding: BreedingRecord): string {
  const slug = `${breeding.sireName || 'sire'}-x-${breeding.damName || 'dam'}-${breeding.bredDateIso || 'service'}`
    .trim()
    .toLowerCase()
    .replace(SLUG_NON_ALNUM_PATTERN, '-')
    .replace(/^-+|-+$/g, '');
  return `breeding-certificate-${slug || breeding.id}.htm`;
}

/**
 * Generates an official printable `.HTM` Breeding / Service Certificate directly from a `BreedingRecord`.
 */
export function generateBreedingCertificateHtml(
  breeding: BreedingRecord,
  sire: Animal | undefined,
  dam: Animal | undefined,
  speciesProfile: SpeciesProfile,
  settings: WorkspaceSettings,
  options?: BreedingCertificateOptions
): string {
  const theme = resolvePedigreePrintTheme(
    { colorPreset: options?.colorPreset ?? 'classic_sage' },
    settings.customColors
  );
  const showLogo = options?.showBreederLogo ?? true;
  const rawLogo =
    options?.breederLogoDataUrl !== undefined
      ? options.breederLogoDataUrl
      : settings.breederLogoDataUrl;
  const safeLogo = showLogo ? sanitizeSafeRasterImageDataUrl(rawLogo) : '';
  const contactLine = (options?.breederContactLine || '').trim();
  const workspaceDisplayName = resolveCertificateWorkspaceName(settings);
  const studOwner =
    cleanCertificateName(options?.studOwnerName) ||
    cleanCertificateName(sire?.ownerName) ||
    workspaceDisplayName;
  const damOwner =
    cleanCertificateName(options?.damOwnerName) ||
    cleanCertificateName(dam?.ownerName) ||
    workspaceDisplayName;
  const statusDisplay = formatKeeperBreedingStatus(breeding.status, speciesProfile);
  const parentLabels = getSpeciesParentLabels(speciesProfile);
  const currency = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const serviceFeeDisplay =
    breeding.serviceFeeCents && breeding.serviceFeeCents > 0
      ? `${formatCurrencyCents(breeding.serviceFeeCents, currency)}${
          breeding.serviceFeeDirection === 'earned'
            ? ' (Stud Fee Received)'
            : breeding.serviceFeeDirection === 'paid'
            ? ' (Stud Fee Paid)'
            : ''
        }`
      : 'None / On-Site Pairing';
  const notesDisplay = (options?.serviceNotes ?? breeding.notes ?? '').trim();

  const renderAnimalCard = (
    roleTitle: string,
    roleClass: 'sire' | 'dam',
    animal: Animal | undefined,
    fallbackName: string,
    ownerLabel: string
  ): string => {
    const deleted = Boolean(animal?.deletedAtIso);
    const breedText = [animal?.breed, animal?.variety].filter(Boolean).join(' · ');
    const numberText = [
      formatCertificateNumber(animal?.registrationNumber || '', 'registration'),
      formatCertificateNumber(animal?.grandChampionNumber || '', 'grandChampion'),
    ]
      .filter(Boolean)
      .join(' · ');
    const breederText = cleanCertificateName(animal?.breederName);
    const ownerText = ownerLabel || cleanCertificateName(animal?.ownerName);
    const row = (label: string, value: string): string =>
      value ? `<div class="card-meta"><strong>${label}:</strong> ${escapeSafeHtml(value)}</div>` : '';
    // A deleted parent is finished, not incomplete: print the values the marker kept, and never a
    // blank "Unmarked" or "not set" line for a field the delete cleared.
    const metaRows = deleted
      ? [
          row('ID', (animal?.tattoo || '').trim()),
          row('Breed &amp; Variety', breedText),
          row('Reg # / GC #', numberText),
          row('Breeder', breederText),
          row('Owner', ownerText),
        ].join('')
      : [
          row('ID', (animal?.tattoo || '').trim() || 'Unmarked'),
          row('Breed &amp; Variety', breedText || '—'),
          row('Reg # / GC #', numberText || 'Unregistered'),
          row('Breeder', breederText || 'not set'),
          row('Owner', ownerText),
        ].join('');

    return `<div class="animal-card ${roleClass}">
    <div class="card-role">${escapeSafeHtml(roleTitle)}</div>
    <div class="card-name">${escapeSafeHtml(animal?.name || fallbackName || 'Unknown')}</div>
    ${
      deleted
        ? `<div class="card-meta"><strong>Record:</strong> Deleted — kept for the pedigree (ID: ${escapeSafeHtml(
            formatCertificateRecordId(animal?.id ?? '')
          )})</div>`
        : ''
    }
    ${metaRows}
  </div>`;
  };

  // A deleted parent is finished, not incomplete: no "set a breeder name" prompt for a marker.
  const breederNameWarning =
    (!isDeletedAnimalStub(sire) && !cleanCertificateName(sire?.breederName)) ||
    (!isDeletedAnimalStub(dam) && !cleanCertificateName(dam?.breederName))
      ? `<div class="cert-warning">Breeder name is not set. Add it in Settings → Farm &amp; Breeder Identity → Breeder Name so it prints on this certificate.</div>`
      : '';

  return renderHtmlDocument({
    title: `Breeding Certificate - ${escapeSafeHtml(breeding.damName)} x ${escapeSafeHtml(breeding.sireName)}`,
    styles: `
  @page { size: letter portrait; margin: 12mm; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: ${theme.inkHex}; margin: 0; padding: 0; }
  body { font-family: Georgia, "Times New Roman", serif; padding: 16px; max-width: 8.2in; margin: 0 auto; }
  .frame { border: 3px double ${theme.borderHex}; padding: 20px 24px; background: #ffffff; }
  .header { display: flex; justify-content: space-between; align-items: center; gap: 14px; border-bottom: 2px solid ${theme.borderHex}; padding-bottom: 12px; margin-bottom: 16px; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .logo { max-height: 48px; max-width: 120px; object-fit: contain; border-radius: 4px; }
  .title { font-size: 22px; font-weight: bold; color: ${theme.primaryHex}; margin: 0; }
  .subtitle { font-size: 12px; color: ${theme.mutedInkHex}; margin-top: 2px; }
  .animals-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 16px; }
  .animal-card { border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 12px 14px; background: #ffffff; }
  .animal-card.sire { border-left: 4px solid ${theme.sireHex}; }
  .animal-card.dam { border-left: 4px solid ${theme.damHex}; }
  .card-role { font-family: Arial, Helvetica, sans-serif; font-size: 10px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.08em; color: ${theme.mutedInkHex}; margin-bottom: 4px; }
  .card-name { font-size: 17px; font-weight: bold; color: ${theme.primaryHex}; margin-bottom: 6px; }
  .card-meta { font-size: 12px; line-height: 1.45; color: ${theme.inkHex}; }
  .facts-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 14px; border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 12px 14px; margin-bottom: 16px; }
  .fact-label { font-family: Arial, Helvetica, sans-serif; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: ${theme.mutedInkHex}; margin-bottom: 2px; }
  .fact-val { font-size: 13px; font-weight: bold; color: ${theme.inkHex}; }
  .notes-box { border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 10px 14px; margin-bottom: 18px; font-size: 12px; line-height: 1.45; }
      .cert-warning {
      margin: 10px 0 0;
      padding: 6px 10px;
      border-left: 3px solid ${theme.borderHex};
      font-size: 9.5px;
      color: #6b5a3e;
      background: #faf6ee;
    }
    .cert-clause { font-size: 12px; line-height: 1.5; color: ${theme.inkHex}; margin-bottom: 20px; }
  .sigs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; margin-top: 22px; }
  .sig-block { border-top: 1px solid ${theme.inkHex}; padding-top: 6px; font-size: 11px; color: ${theme.mutedInkHex}; }
  .cert-record-id { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 15px; letter-spacing: 0.02em; max-width: 4.9in; text-align: right; word-break: break-all; }
  .footer-meta { margin-top: 16px; border-top: 1px solid ${theme.cellBorderHex}; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10.5px; color: ${theme.mutedInkHex}; flex-wrap: wrap; gap: 8px; }
  @media print {
    body { padding: 0; max-width: none; }
    * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  }
`,
    body: `
  <div class="frame">
    <div class="header">
      <div class="brand">
        ${safeLogo ? `<img class="logo" src="${safeLogo}" alt="${escapeSafeHtml(workspaceDisplayName)} logo" />` : ''}
        <div>
          <h1 class="title">Breeding Certificate</h1>
          <div class="subtitle">${escapeSafeHtml(workspaceDisplayName)} &middot; ${escapeSafeHtml(speciesProfile.name)} Service Record</div>
        </div>
      </div>
      <div class="subtitle cert-record-id">Record ID: ${escapeSafeHtml(formatCertificateRecordId(breeding.id))}</div>
    </div>

    <div class="animals-grid">
      ${renderAnimalCard(
        parentLabels.sire,
        'sire',
        sire,
        breeding.sireName,
        studOwner
      )}
      ${renderAnimalCard(
        parentLabels.dam,
        'dam',
        dam,
        breeding.damName,
        damOwner
      )}
    </div>

    <div class="facts-grid">
      <div>
        <div class="fact-label">Service / Bred Date</div>
        <div class="fact-val">${escapeSafeHtml(formatReadableDate(breeding.bredDateIso))}</div>
      </div>
      <div>
        <div class="fact-label">Expected ${escapeSafeHtml(speciesProfile.birthEventLabel)}</div>
        <div class="fact-val">${escapeSafeHtml(formatReadableDate(breeding.expectedDueDateIso))}</div>
      </div>
      <div>
        <div class="fact-label">Actual ${escapeSafeHtml(speciesProfile.birthEventLabel)} Date</div>
        <div class="fact-val">${breeding.actualBirthDateIso ? escapeSafeHtml(formatReadableDate(breeding.actualBirthDateIso)) : 'Pending / Not recorded'}</div>
      </div>
      <div>
        <div class="fact-label">Breeding Status</div>
        <div class="fact-val">${escapeSafeHtml(statusDisplay)}</div>
      </div>
      <div>
        <div class="fact-label">Projected Inbreeding (COI)</div>
        <div class="fact-val">${(breeding.projectedCoiPercent || 0).toFixed(2)}%</div>
      </div>
      <div>
        <div class="fact-label">Stud / Service Fee</div>
        <div class="fact-val">${escapeSafeHtml(serviceFeeDisplay)}</div>
      </div>
      <div>
        <div class="fact-label">Kindling Outcome</div>
        <div class="fact-val">${
          breeding.actualBirthDateIso || breeding.liveCount > 0 || breeding.stillbornCount > 0
            ? `${breeding.liveCount} Live · ${breeding.stillbornCount} Stillborn · ${breeding.weanedCount} Weaned`
            : 'Awaiting Kindling'
        }</div>
      </div>
      <div>
        <div class="fact-label">Gestation Window</div>
        <div class="fact-val">${speciesProfile.gestationDays} days</div>
      </div>
      <div>
        <div class="fact-label">Wean Target</div>
        <div class="fact-val">${speciesProfile.weanDaysAfterBirth} days post-${escapeSafeHtml(speciesProfile.birthEventLabel.toLowerCase())}</div>
      </div>
    </div>

    ${
      notesDisplay
        ? `<div class="notes-box"><strong>Service &amp; Pairing Notes:</strong> ${escapeSafeHtml(notesDisplay)}</div>`
        : ''
    }

    ${breederNameWarning}

    <div class="cert-clause">
      I hereby certify that the ${escapeSafeHtml(speciesProfile.femaleLabel.toLowerCase())} identified above was bred to the
      ${escapeSafeHtml(speciesProfile.maleLabel.toLowerCase())} listed above on
      <strong>${escapeSafeHtml(formatReadableDate(breeding.bredDateIso))}</strong>, and that the registration, tattoo, and parentage details recorded on this certificate are accurate to the best of my knowledge.
    </div>

    <div class="sigs">
      <div class="sig-block">
        ${escapeSafeHtml(speciesProfile.maleLabel)} / Stud Owner Signature (${escapeSafeHtml(studOwner || 'Authorized Breeder')}) &nbsp;&nbsp; Date: _____________
      </div>
      <div class="sig-block">
        ${escapeSafeHtml(speciesProfile.femaleLabel)} Owner / Witness Signature (${escapeSafeHtml(damOwner || 'Owner')}) &nbsp;&nbsp; Date: _____________
      </div>
    </div>

    <div class="footer-meta">
      <div>${contactLine ? escapeSafeHtml(contactLine) : escapeSafeHtml(workspaceDisplayName)}</div>
      <div>Issued ${escapeSafeHtml(formatReadableDate(todayDateIso()))}</div>
    </div>
  </div>
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1.0', orientation: 'portrait' }),
  });
}
