/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A phone-friendly, offline single-file companion to the printable barn-sitter
 * sheet. One self-contained .html file, no network, no login. Stores checkoffs quietly in the
 * sitter's browser and shows a trip-end expiry banner after the trip window.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure builder (T4-01c). Reuses buildBarnSitterSheetRows and the WorkspaceSettings contact fields.
 * All user-entered strings are HTML-escaped. No financial/CRM/genetics data is emitted.
 */

import { buildBarnSitterSheetRows } from './barnSitterSheet';
import { type WorkspaceSettings } from './models/settingsAndSpecies';
import { formatWithdrawalHoldLabel } from './models/helpers/displayText';

export interface BarnSitterCompanionOptions {
  /** Trip end date YYYY-MM-DD; after this date the expiry banner shows. */
  readonly tripEndIso?: string;
  /** Include animal photo thumbnails (off by default to keep the file tiny). */
  readonly includePhotos?: boolean;
  /** Optional title override. */
  readonly title?: string;
}

export interface BarnSitterCompanionDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly tripEndIso: string;
}

const APP_NAME = 'The Free Pedigree Project';

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escJs(value: unknown): string {
  return JSON.stringify(String(value ?? ''));
}

function validYmd(raw: unknown): string {
  const v = String(raw ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const ms = Date.parse(v + 'T00:00:00Z');
  return Number.isFinite(ms) ? v : '';
}

function todayIso(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildBarnSitterCompanionHtml(
  input: unknown,
  ...rest: unknown[]
): BarnSitterCompanionDocument {
  // Normalize like buildBarnSitterSheetRows (accepts object or positional).
  const normalized = (input && typeof input === 'object' && !Array.isArray(input))
    ? (input as Record<string, unknown>)
    : { animals: input, ...(rest[0] && typeof rest[0] === 'object' ? (rest[0] as object) : {}) };

  const options: BarnSitterCompanionOptions =
    (rest.find((r) => r && typeof r === 'object' && ('tripEndIso' in (r as object) || 'includePhotos' in (r as object))) as BarnSitterCompanionOptions) || {};

  const tripEndIso = validYmd(options.tripEndIso) || '';
  const includePhotos = !!options.includePhotos;
  const title = options.title || 'Barn Sitter Companion';

  const rows = buildBarnSitterSheetRows(normalized as never, ...rest.filter((r) => !(r && typeof r === 'object' && ('tripEndIso' in (r as object) || 'includePhotos' in (r as object)))) as never[]);

  const settings = (normalized.settings as Partial<WorkspaceSettings> | null) || null;
  const contacts: { name: string; phone: string }[] = [];
  const addContact = (name?: string, phone?: string) => {
    if (name || phone) contacts.push({ name: name || '', phone: phone || '' });
  };
  if (settings) {
    addContact(settings.breederName, settings.breederPhone);
    if (settings.vetContact) addContact(settings.vetContact.name, settings.vetContact.phone);
    if (settings.emergencyContact) addContact(settings.emergencyContact.name, settings.emergencyContact.phone);
    if (settings.backupSitterContact) addContact(settings.backupSitterContact.name, settings.backupSitterContact.phone);
  }

  const workspaceName = String(normalized.workspaceName || normalized.workspace || settings?.workspaceName || APP_NAME);
  const speciesName = String(normalized.speciesName || normalized.species || '');

  // Build animal cards HTML
  const cardsHtml = rows.map((r, idx) => {
    const medsHtml = r.medications.length
      ? r.medications.map((m) => {
          const label = m.clearOnIso
            ? `Hold until ${esc(m.clearOnIso)}`
            : formatWithdrawalHoldLabel(null);
          return `<li>${esc(m.name)}${m.dosage ? ' · dose: ' + esc(m.dosage) : ''}${m.route ? ' · route: ' + esc(m.route) : ''}${m.time ? ' · time: ' + esc(m.time) : ''} — <strong>${esc(label)}</strong></li>`;
        }).join('')
      : '<li>None recorded</li>';
    const photoHtml = (includePhotos && r.photoDataUrl)
      ? `<img src="${esc(r.photoDataUrl)}" alt="${esc(r.name)}" style="width:64px;height:64px;object-fit:cover;border-radius:6px;" />`
      : '';
    return `
      <article class="card" data-id="${esc(r.animalId)}">
        <div class="card-head">
          ${photoHtml}
          <div>
            <h3>${esc(r.name)}${r.tattoo ? ' <span class="tattoo">(' + esc(r.tattoo) + ')</span>' : ''}</h3>
            <p class="meta">${esc(r.cage)}${r.cageRow ? ' · ' + esc(r.cageRow) : ''}</p>
          </div>
          <label class="check"><input type="checkbox" data-check="${esc(r.animalId)}" /> <span>Done</span></label>
        </div>
        ${r.feedScoopAmount ? `<p><strong>Feed:</strong> ${esc(r.feedScoopAmount)}</p>` : ''}
        ${r.waterNotes ? `<p><strong>Water:</strong> ${esc(r.waterNotes)}</p>` : ''}
        ${r.dietNotes ? `<p><strong>Diet:</strong> ${esc(r.dietNotes)}</p>` : ''}
        ${r.notes ? `<p><strong>Notes:</strong> ${esc(r.notes)}</p>` : ''}
        <p><strong>Medications:</strong></p>
        <ul>${medsHtml}</ul>
        <textarea class="flag" data-flag="${esc(r.animalId)}" placeholder="Flag an issue…"></textarea>
      </article>`;
  }).join('\n');

  const contactsHtml = contacts.length
    ? contacts.map((c) => `<li>${esc(c.name)}${c.phone ? ' · <a href="tel:' + esc(c.phone.replace(/\s/g, '')) + '">' + esc(c.phone) + '</a>' : ''}</li>`).join('')
    : '<li>None recorded</li>';

  const tripEndJs = tripEndIso ? escJs(tripEndIso) : 'null';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)} — ${esc(workspaceName)}</title>
<style>
  :root { color-scheme: light; }
  body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 12px; background: #f7f7f7; color: #111; }
  h1 { font-size: 1.25rem; margin: 0 0 4px; }
  .sub { font-size: 0.85rem; color: #555; margin: 0 0 12px; }
  #expiry { display: none; background: #111; color: #fff; padding: 10px; border-radius: 8px; margin: 0 0 12px; font-weight: 600; }
  .card { background: #fff; border: 1px solid #ddd; border-radius: 10px; padding: 12px; margin: 0 0 12px; }
  .card-head { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
  .card-head h3 { margin: 0; font-size: 1rem; }
  .meta { margin: 2px 0 0; font-size: 0.8rem; color: #666; }
  .tattoo { font-family: monospace; color: #666; }
  .check { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; }
  .check input { width: 22px; height: 22px; }
  ul { margin: 4px 0 8px 18px; padding: 0; font-size: 0.9rem; }
  p { margin: 4px 0; font-size: 0.9rem; }
  .flag { width: 100%; min-height: 44px; border: 1px solid #ccc; border-radius: 6px; padding: 6px; font-size: 0.9rem; }
  .contacts { border-top: 1px solid #ddd; padding-top: 8px; margin-top: 12px; }
  .contacts h2 { font-size: 1rem; margin: 0 0 4px; }
  .contacts ul { font-size: 0.9rem; }
  .actions { display: flex; gap: 8px; flex-wrap: wrap; margin: 12px 0; }
  button { min-height: 44px; padding: 8px 12px; border: 1px solid #ccc; border-radius: 8px; background: #fff; cursor: pointer; font-size: 0.9rem; }
  .summary { white-space: pre-wrap; font-family: monospace; font-size: 0.85rem; background: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 10px; display: none; }
  footer { font-size: 0.75rem; color: #888; margin-top: 16px; }
</style>
</head>
<body>
  <h1>${esc(workspaceName)} — Sitter Companion</h1>
  <p class="sub">${esc(speciesName)}${speciesName ? ' · ' : ''}Printed ${esc(todayIso())}</p>
  <div id="expiry">Trip window ended — ask the owner for an updated sheet before relying on medications.</div>
  <div class="actions">
    <button id="copyBtn" type="button">Copy Evening Check-In Text</button>
  </div>
  <div id="summary" class="summary"></div>
  ${cardsHtml}
  <section class="contacts">
    <h2>Emergency contacts</h2>
    <ul>${contactsHtml}</ul>
  </section>
  <footer>Care information only. ${esc(APP_NAME)}.</footer>
<script>
(function(){
  var tripEnd = ${tripEndJs};
  var today = new Date().toISOString().slice(0,10);
  if (tripEnd && today > tripEnd) { document.getElementById('expiry').style.display = 'block'; }
  // quiet checkoff persistence
  function loadChecks(){ try { return JSON.parse(localStorage.getItem('bs_checks')||'{}'); } catch(e){ return {}; } }
  function saveChecks(v){ try { localStorage.setItem('bs_checks', JSON.stringify(v)); } catch(e){} }
  var checks = loadChecks();
  document.querySelectorAll('input[data-check]').forEach(function(cb){
    var id = cb.getAttribute('data-check');
    if (checks[id]) cb.checked = true;
    cb.addEventListener('change', function(){ checks[id]=cb.checked; saveChecks(checks); });
  });
  document.querySelectorAll('textarea[data-flag]').forEach(function(ta){
    var id = ta.getAttribute('data-flag');
    try { var v = localStorage.getItem('bs_flag_'+id); if(v) ta.value=v; } catch(e){}
    ta.addEventListener('input', function(){ try { localStorage.setItem('bs_flag_'+id, ta.value); } catch(e){} });
  });
  document.getElementById('copyBtn').addEventListener('click', function(){
    var lines = ['Evening check-in — ' + ${escJs(workspaceName)}, 'Date: ' + today];
    document.querySelectorAll('article.card').forEach(function(card){
      var id = card.getAttribute('data-id');
      var cb = card.querySelector('input[data-check]');
      var name = card.querySelector('h3').textContent;
      lines.push((cb && cb.checked ? '[x] ' : '[ ] ') + name);
    });
    var text = lines.join('\\n');
    var box = document.getElementById('summary');
    box.textContent = text;
    box.style.display = 'block';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function(){});
    } else {
      var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch(e){} document.body.removeChild(ta);
    }
  });
})();
</script>
</body>
</html>`;

  const filename = `${workspaceName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'workspace'}-sitter-companion-${todayIso()}.html`;

  return { title, filename, html, tripEndIso };
}
