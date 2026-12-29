/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds a printable sales agreement page for a reservation.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Generates the escaped HTML sales agreement from reservation and animal data.
 */

import {
  Animal,
  formatCurrencyCents,
  formatReadableDate,
  formatSexForSpecies,
  normalizeCurrencyCode,
  todayDateIso,
  escapeSafeHtml,
  sanitizeSafeRasterImageDataUrl,
  SalesAgreementHtmlInput,
} from './shared';
import { evaluateReservationFinancials } from './reservations';

/**
 * Generates a white-paper printable Livestock Sales Agreement & Deposit Receipt HTML document
 * formatted cleanly for letter/A4 print & PDF export with full XSS sanitization.
 */
export function generateSalesAgreementHtml(input: SalesAgreementHtmlInput): string {
  const {
    reservation,
    client,
    animal,
    breeding,
    sire,
    dam,
    settings,
    speciesProfile,
    activeWithdrawal,
    generatedDateIso = todayDateIso(),
  } = input;

  const currencyCode = normalizeCurrencyCode(settings.currencyCode, 'USD');
  const fin = evaluateReservationFinancials(reservation);
  const safeLogoUrl = settings.breederLogoDataUrl
    ? sanitizeSafeRasterImageDataUrl(settings.breederLogoDataUrl)
    : '';
  const workspaceTitle = settings.workspaceName?.trim() || 'The Free Pedigree Project';
  const breederDisplay = settings.breederName?.trim() || workspaceTitle;
  const buyerName = client?.fullName?.trim() || reservation.clientName?.trim() || 'Buyer';
  const agreementRef = reservation.agreementNumber?.trim() || reservation.id.slice(0, 8).toUpperCase();

  const animalSexLabel = animal
    ? formatSexForSpecies(animal.sex, speciesProfile ?? undefined)
    : 'Unspecified';

  const defaultTerms =
    'A deposit holds the described animal or litter pick until the agreed pickup/balance date. Deposits are applied in full toward the total purchase price and are non-refundable if the buyer cancels, unless the animal becomes unavailable due to breeder illness or injury (in which case the deposit is refunded or transferred in full). Ownership and registration/pedigree paperwork transfer upon receipt of full payment.';

  const defaultHealthGuarantee =
    'Seller guarantees that the animal leaves the premises in apparent good health, free of visible signs of illness, injury, or parasites at the time of handoff. Seller does not guarantee future adult weight, show placements, or fertility once the animal leaves Seller custody.';

  const termsText = reservation.termsSummary?.trim() || defaultTerms;
  const healthText = reservation.healthGuaranteeNotes?.trim() || defaultHealthGuarantee;

  const sireDisplay = animal?.sireId && sire
    ? `${sire.name}${sire.tattoo ? ` (#${sire.tattoo})` : ''}`
    : breeding?.sireName || 'Unlisted';
  const damDisplay = animal?.damId && dam
    ? `${dam.name}${dam.tattoo ? ` (#${dam.tattoo})` : ''}`
    : breeding?.damName || 'Unlisted';

  const withdrawalBannerHtml =
    activeWithdrawal && activeWithdrawal.isActive
      ? `<div class="withdrawal-box">
          <strong>ACTIVE MEDICATION WITHDRAWAL DISCLOSURE:</strong>
          ${escapeSafeHtml(activeWithdrawal.medicationSummary)} — clears ${escapeSafeHtml(
            formatReadableDate(activeWithdrawal.clearDateIso)
          )} (${escapeSafeHtml(activeWithdrawal.countdownLabel)}). Animal must not be processed for meat until withdrawal clearance date.
        </div>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Sales Agreement ${escapeSafeHtml(agreementRef)} — ${escapeSafeHtml(buyerName)}</title>
<style>
  @page { size: letter portrait; margin: 0.45in; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1c2420;
    background: #ffffff;
    font-size: 12px;
    line-height: 1.45;
  }
  .sheet {
    max-width: 780px;
    margin: 0 auto;
    border: 1px solid #cbd5ce;
    border-radius: 6px;
    padding: 22px 26px;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    border-bottom: 2px solid #2f4f3e;
    padding-bottom: 12px;
    margin-bottom: 16px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .brand img {
    max-height: 52px;
    max-width: 90px;
    object-fit: contain;
    border-radius: 4px;
  }
  .brand h1 {
    margin: 0;
    font-size: 18px;
    color: #1d3327;
  }
  .brand p {
    margin: 2px 0 0;
    color: #4f5e56;
    font-size: 11px;
  }
  .meta-right {
    text-align: right;
    font-size: 11px;
  }
  .meta-right .doc-title {
    font-size: 15px;
    font-weight: 700;
    color: #1d3327;
    letter-spacing: 0.03em;
    text-transform: uppercase;
  }
  .status-badge {
    display: inline-block;
    margin-top: 4px;
    padding: 2px 8px;
    border: 1px solid #2f4f3e;
    border-radius: 4px;
    font-weight: 600;
    font-size: 11px;
  }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
    margin-bottom: 14px;
  }
  .card {
    border: 1px solid #d5ded8;
    border-radius: 5px;
    padding: 10px 12px;
    background: #fafcfb;
  }
  .card h2 {
    margin: 0 0 6px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #3d5648;
    border-bottom: 1px solid #e2e9e4;
    padding-bottom: 4px;
  }
  .kv {
    margin: 3px 0;
  }
  .kv strong {
    color: #24332b;
  }
  table.finance {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 14px;
  }
  table.finance th,
  table.finance td {
    border: 1px solid #d5ded8;
    padding: 6px 9px;
    text-align: left;
  }
  table.finance th {
    background: #eef3ef;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #2c4437;
  }
  table.finance td.num {
    text-align: right;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
  .withdrawal-box {
    border: 1.5px solid #b45309;
    background: #fffbeb;
    color: #78350f;
    padding: 9px 11px;
    border-radius: 5px;
    margin-bottom: 14px;
    font-size: 11.5px;
  }
  .clause {
    margin-bottom: 12px;
  }
  .clause h3 {
    margin: 0 0 4px;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #3d5648;
  }
  .clause p {
    margin: 0;
    white-space: pre-wrap;
  }
  .signatures {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    margin-top: 22px;
    padding-top: 10px;
  }
  .sig-line {
    border-top: 1px solid #2b3a32;
    padding-top: 5px;
    font-size: 11px;
    color: #3b4b42;
    display: flex;
    justify-content: space-between;
  }
  @media print {
    body { padding: 0; }
    .sheet { border: none; padding: 0; max-width: none; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        ${safeLogoUrl ? `<img src="${safeLogoUrl}" alt="Workspace Logo" />` : ''}
        <div>
          <h1>${escapeSafeHtml(workspaceTitle)}</h1>
          <p>Breeder / Seller: ${escapeSafeHtml(breederDisplay)} · Species: ${escapeSafeHtml(reservation.species)}</p>
        </div>
      </div>
      <div class="meta-right">
        <div class="doc-title">Sales Agreement &amp; Deposit Receipt</div>
        <div>Agreement #: <strong>${escapeSafeHtml(agreementRef)}</strong></div>
        <div>Issued: ${escapeSafeHtml(formatReadableDate(generatedDateIso))} · Reserved: ${escapeSafeHtml(formatReadableDate(reservation.reservedDateIso))}</div>
        <span class="status-badge">${escapeSafeHtml(reservation.status)}</span>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <h2>Buyer Information</h2>
        <div class="kv"><strong>Name:</strong> ${escapeSafeHtml(buyerName)}</div>
        ${client?.ranchOrHerdName ? `<div class="kv"><strong>Ranch / Herd:</strong> ${escapeSafeHtml(client.ranchOrHerdName)}</div>` : ''}
        ${client?.phone ? `<div class="kv"><strong>Phone:</strong> ${escapeSafeHtml(client.phone)}</div>` : ''}
        ${client?.email ? `<div class="kv"><strong>Email:</strong> ${escapeSafeHtml(client.email)}</div>` : ''}
        ${client?.cityState ? `<div class="kv"><strong>Location:</strong> ${escapeSafeHtml(client.cityState)}</div>` : ''}
        ${client?.shippingAddress ? `<div class="kv"><strong>Address:</strong> ${escapeSafeHtml(client.shippingAddress)}</div>` : ''}
      </div>

      <div class="card">
        <h2>Animal / Litter Pick Details</h2>
        <div class="kv"><strong>Reserved Item:</strong> ${escapeSafeHtml(reservation.itemLabel || (animal ? animal.name : 'Litter Pick'))}</div>
        ${animal ? `<div class="kv"><strong>ID:</strong> ${escapeSafeHtml(animal.tattoo || 'Pending')} · <strong>Sex:</strong> ${escapeSafeHtml(animalSexLabel)}</div>` : ''}
        ${animal ? `<div class="kv"><strong>Breed / Variety:</strong> ${escapeSafeHtml([animal.breed, animal.variety].filter(Boolean).join(' · ') || 'Unspecified')}</div>` : ''}
        ${animal?.birthDateIso ? `<div class="kv"><strong>Birth Date:</strong> ${escapeSafeHtml(formatReadableDate(animal.birthDateIso))}</div>` : ''}
        ${animal?.registrationNumber ? `<div class="kv"><strong>Registration #:</strong> ${escapeSafeHtml(animal.registrationNumber)}</div>` : ''}
        ${reservation.pickOrder ? `<div class="kv"><strong>Litter Pick Order:</strong> Pick #${escapeSafeHtml(String(reservation.pickOrder))}</div>` : ''}
        <div class="kv"><strong>Sire × Dam:</strong> ${escapeSafeHtml(sireDisplay)} × ${escapeSafeHtml(damDisplay)}</div>
      </div>
    </div>

    ${withdrawalBannerHtml}

    <table class="finance">
      <thead>
        <tr>
          <th>Payment &amp; Schedule Summary</th>
          <th>Date / Method</th>
          <th style="text-align:right;">Amount (${escapeSafeHtml(currencyCode)})</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Agreed Purchase Price</td>
          <td>Reserved ${escapeSafeHtml(formatReadableDate(reservation.reservedDateIso))}</td>
          <td class="num">${escapeSafeHtml(formatCurrencyCents(fin.totalPriceCents, currencyCode))}</td>
        </tr>
        <tr>
          <td>Required Deposit to Hold Stock</td>
          <td>${reservation.depositDueDateIso ? `Due ${escapeSafeHtml(formatReadableDate(reservation.depositDueDateIso))}` : 'Upon Agreement'}</td>
          <td class="num">${escapeSafeHtml(formatCurrencyCents(fin.depositRequiredCents, currencyCode))}</td>
        </tr>
        <tr>
          <td>Total Payments / Deposit Received</td>
          <td>${[reservation.depositPaidDateIso ? formatReadableDate(reservation.depositPaidDateIso) : '', reservation.paymentMethod || ''].filter(Boolean).map(escapeSafeHtml).join(' · ') || 'Pending'}</td>
          <td class="num">${escapeSafeHtml(formatCurrencyCents(fin.depositPaidCents, currencyCode))}</td>
        </tr>
        <tr>
          <td><strong>Remaining Balance Due at Handoff</strong></td>
          <td>${reservation.pickupScheduledDateIso ? `Pickup ${escapeSafeHtml(formatReadableDate(reservation.pickupScheduledDateIso))}` : reservation.balanceReminderDateIso ? `Due ${escapeSafeHtml(formatReadableDate(reservation.balanceReminderDateIso))}` : 'Prior to / at Pickup'}</td>
          <td class="num"><strong>${escapeSafeHtml(formatCurrencyCents(fin.balanceRemainingCents, currencyCode))}</strong></td>
        </tr>
      </tbody>
    </table>

    <div class="clause">
      <h3>Agreement &amp; Deposit Terms</h3>
      <p>${escapeSafeHtml(termsText)}</p>
    </div>

    <div class="clause">
      <h3>Health &amp; Transfer Guarantee</h3>
      <p>${escapeSafeHtml(healthText)}</p>
    </div>

    ${reservation.notes?.trim() ? `<div class="clause"><h3>Additional Notes</h3><p>${escapeSafeHtml(reservation.notes)}</p></div>` : ''}

    <div class="signatures">
      <div>
        <div class="sig-line">
          <span>Seller Signature (${escapeSafeHtml(breederDisplay)})</span>
          <span>Date</span>
        </div>
      </div>
      <div>
        <div class="sig-line">
          <span>Buyer Signature (${escapeSafeHtml(buyerName)})</span>
          <span>Date</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

