/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Pure builder for the phone-friendly Barn-Sitter companion file (T4-01 slice c, IDEA-271).
 *
 * PART 1 — FOR HUMANS: takes the care sheet the keeper already printed and turns it into one
 * tiny `.html` file the keeper can text, email or AirDrop to a sitter. The file opens in an
 * airplane-mode phone in a metal barn: no CDN, no remote font, no login, no server. Every
 * user-entered string is HTML-escaped and the only script is inline and data-free.
 * PART 2 — FOR AI / DEVELOPERS: zero React and zero DOM imports; deterministic output for the
 * same input. Financials, prices, buyer names, genetics and backup data never reach this file.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import {
  type BarnSitterEmergencyContact,
  type BarnSitterSheetDocument,
  type BarnSitterSheetRow,
} from './barnSitterSheet';

export interface BarnSitterCompanionInput {
  /** The sheet the keeper prints; the companion shows the same rows and contacts. */
  readonly sheet: BarnSitterSheetDocument;
  /** Last day of the trip, `YYYY-MM-DD`. Empty: no expiry banner. */
  readonly tripEndIso?: string;
  /** The day the sitter opens the file, `YYYY-MM-DD`. Empty: today from the sheet. */
  readonly todayIso?: string;
  /** When false the feed amounts are left out. Default true. */
  readonly feedEnabled?: boolean;
  /** When false the daily cards group by species name instead of pen and cage. Default true. */
  readonly cagesEnabled?: boolean;
  /** Barn or owner name shown at the top; blank falls back to the app name. */
  readonly ownerName?: string;
}

export interface BarnSitterCompanionDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
  readonly empty: boolean;
  /** True when the sitter opened the file after the trip ended. */
  readonly expired: boolean;
  readonly tripEndIso: string;
}

const APP_NAME = 'The Free Pedigree Project';

const TRIP_ENDED_BANNER =
  'Trip window ended — ask the owner for an updated sheet before relying on medications.';

const HOLD_BANNER =
  'HOLD — do not sell, move or ship this animal until the date shown.';

/** Escapes every user-entered string; the one place this builder lets text into HTML. */
function esc(value: unknown): string {
  return escapeSafeHtml(typeof value === 'string' ? value : String(value ?? ''));
}

function trimmed(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validYmd(raw: unknown): string {
  const value = trimmed(raw);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

/** True when the file was opened on a day after the trip's last day. */
export function isCompanionExpired(tripEndIso: string, todayIso: string): boolean {
  const end = validYmd(tripEndIso);
  const today = validYmd(todayIso);
  if (!end || !today) return false;
  return today > end;
}

/** One group of rows: a pen and cage when cages are on, else a species name. */
interface CompanionGroup {
  readonly heading: string;
  readonly rows: readonly BarnSitterSheetRow[];
}

function groupRows(rows: readonly BarnSitterSheetRow[], cagesEnabled: boolean): CompanionGroup[] {
  if (rows.length === 0) return [];
  const groups = new Map<string, BarnSitterSheetRow[]>();
  for (const row of rows) {
    const key = cagesEnabled
      ? [trimmed(row.cage), trimmed(row.cageRow)].filter(Boolean).join(' · ') || 'No pen recorded'
      : 'All animals';
    const bucket = groups.get(key);
    if (bucket) bucket.push(row);
    else groups.set(key, [row]);
  }
  return [...groups.entries()].map(([heading, groupRowsInBucket]) => ({
    heading,
    rows: groupRowsInBucket,
  }));
}

function contactItems(contacts: readonly BarnSitterEmergencyContact[]): string {
  if (contacts.length === 0) {
    return [
      '<li><strong>Vet:</strong> <span class="w">phone / name</span></li>',
      '<li><strong>Emergency contact:</strong> <span class="w">phone / name</span></li>',
      '<li><strong>Barn sitter:</strong> <span class="w">phone / name</span></li>',
    ].join('');
  }
  return contacts
    .map((contact) => {
      const name = esc(contact.name || 'Contact');
      const phone = trimmed(contact.phone);
      const email = trimmed(contact.email);
      const notes = trimmed(contact.notes);
      const call = phone ? `<a href="tel:${esc(phone.replace(/[^\d+]/g, ''))}">${esc(phone)}</a>` : '';
      const mail = email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : '';
      const tail = [call, mail, notes ? esc(notes) : ''].filter(Boolean).join(' · ');
      return `<li><strong>${name}:</strong> ${tail || '<span class="w">phone / name</span>'}</li>`;
    })
    .join('');
}

function medicationBlock(row: BarnSitterSheetRow): string {
  if (row.medications.length === 0) {
    return '<p class="ok"><span aria-hidden="true">✓</span> No active medications</p>';
  }
  const items = row.medications
    .map(
      (med) =>
        `<li class="hold-item"><span class="hold-icon" aria-hidden="true">!</span>` +
        `<span><strong>${esc(med.name)}</strong> — ${esc(med.dosage)} ${esc(med.route)}, ${esc(
          med.time
        )}. Clear on <strong>${esc(med.clearOnIso)}</strong>.</span></li>`
    )
    .join('');
  return `<div class="hold" role="alert"><p class="hold-head"><span class="hold-icon" aria-hidden="true">!</span> HOLD — ${esc(
    HOLD_BANNER.replace(/^HOLD — /, '')
  )}</p><ul>${items}</ul></div>`;
}

function rowCard(row: BarnSitterSheetRow, feedEnabled: boolean): string {
  const id = `a-${esc(row.animalId)}`;
  const details: string[] = [];
  if (trimmed(row.tattoo)) details.push(`<p class="meta">Tattoo: ${esc(row.tattoo)}</p>`);
  if (feedEnabled) {
    const feed = [trimmed(row.feedScoopAmount), trimmed(row.waterNotes), trimmed(row.dietNotes)]
      .filter(Boolean)
      .join(' · ');
    if (feed) details.push(`<p class="feed"><strong>Feed:</strong> ${esc(feed)}</p>`);
  }
  if (trimmed(row.notes)) details.push(`<p class="meta">${esc(row.notes)}</p>`);
  const care = row.recentCare.length
    ? `<details><summary>Recent care</summary><ul>${row.recentCare
        .map((note) => `<li>${esc(note.dateIso)} — ${esc(note.label)}: ${esc(note.notes)}</li>`)
        .join('')}</ul></details>`
    : '';
  return [
    `<article class="card" data-animal="${id}">`,
    `<label class="tick"><input type="checkbox" data-check="${id}" /> `,
    `<span><strong>${esc(row.name)}</strong> — done today</span></label>`,
    ...details,
    medicationBlock(row),
    care,
    `<label class="flag"><span>Flag an issue</span>`,
    `<textarea rows="2" data-flag="${id}" placeholder="What you saw, and when"></textarea></label>`,
    '</article>',
  ].join('');
}

function groupBlock(group: CompanionGroup, feedEnabled: boolean): string {
  return [
    `<section class="group"><h2>${esc(group.heading)}</h2>`,
    ...group.rows.map((row) => rowCard(row, feedEnabled)),
    '</section>',
  ].join('');
}

const INLINE_STYLE = `
:root{color-scheme:light only}
html,body{margin:0;background:#fff;color:#000;font:16px/1.45 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}
main{max-width:44rem;margin:0 auto;padding:12px 14px 40px}
h1{font-size:1.35rem;margin:.2rem 0 .1rem}
h2{font-size:1.05rem;margin:1.2rem 0 .4rem;border-bottom:2px solid #000;padding-bottom:.2rem}
p{margin:.35rem 0}
.banner{border:3px solid #000;padding:10px 12px;font-weight:700;margin:10px 0}
.banner span{font-size:1.15rem}
.contacts ul,.group ul{margin:.3rem 0;padding-left:1.1rem}
.card{border:1px solid #000;border-radius:6px;padding:8px 10px;margin:.5rem 0}
.tick{display:flex;align-items:center;gap:.5rem;min-height:44px;font-size:1rem}
.tick input{width:28px;height:28px}
.meta,.feed{margin:.2rem 0;font-size:.95rem}
.hold{border:3px solid #000;padding:6px 8px;margin:.5rem 0}
.hold-head{margin:0 0 .2rem;font-weight:700;text-transform:none}
.hold-icon{display:inline-block;border:2px solid #000;font-weight:700;width:1.1em;height:1.1em;line-height:1.1em;text-align:center;margin-right:.35em}
.ok{margin:.3rem 0;font-weight:600}
details{margin:.35rem 0}
summary{min-height:32px;cursor:pointer}
.flag{display:block;margin:.4rem 0 0}
.flag span{display:block;font-weight:600;margin-bottom:.2rem}
textarea{width:100%;box-sizing:border-box;font:inherit;padding:.4rem;border:1px solid #000}
.copy{min-height:46px;width:100%;font:inherit;font-weight:700;margin:14px 0 6px;border:2px solid #000;background:#fff;padding:.5rem}
.out{white-space:pre-wrap;border:1px dashed #000;padding:.5rem;margin:.4rem 0;font-size:.95rem}
.w{border-bottom:1px dotted #000;min-width:8rem;display:inline-block;height:1em}
@media print{.copy,.flag,textarea{display:none}}
`.trim();

/** Data-free inline script: checkoff state, issue notes and the copy summary live in the file. */
const INLINE_SCRIPT = `
(function(){
  var KEY='pedigree.sitterCompanion.v1';
  function load(){try{var raw=window.localStorage.getItem(KEY);return raw?JSON.parse(raw):{}}catch(e){return {}}}
  function save(s){try{window.localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
  var state=load();
  function box(id){return document.querySelector('[data-check="'+id+'"]')}
  function area(id){return document.querySelector('[data-flag="'+id+'"]')}
  Object.keys(state.checks||{}).forEach(function(id){var b=box(id);if(b)b.checked=true});
  Object.keys(state.flags||{}).forEach(function(id){var a=area(id);if(a)a.value=state.flags[id]});
  document.addEventListener('change',function(ev){
    var t=ev.target;if(!t||!t.getAttribute)return;
    var id=t.getAttribute('data-check');
    if(id){state.checks=state.checks||{};state.checks[id]=!!t.checked;if(!t.checked)delete state.checks[id];save(state)}
  });
  document.addEventListener('input',function(ev){
    var t=ev.target;if(!t||!t.getAttribute)return;
    var id=t.getAttribute('data-flag');
    if(id){state.flags=state.flags||{};if(t.value.trim())state.flags[id]=t.value;else delete state.flags[id];save(state)}
  });
  function text(){
    var lines=['Evening check-in'];
    document.querySelectorAll('.card').forEach(function(card){
      var id=card.getAttribute('data-animal');
      var b=box(id);var name=card.querySelector('strong');
      var flag=area(id);
      lines.push((b&&b.checked?'[x] ':'[ ] ')+(name?name.textContent:'animal'));
      if(flag&&flag.value.trim())lines.push('   issue: '+flag.value.trim());
    });
    return lines.join('\\n');
  }
  var btn=document.getElementById('copy');
  var out=document.getElementById('out');
  if(btn){btn.addEventListener('click',function(){
    var body=text();if(out)out.textContent=body;
    function fallback(){
      if(out){out.hidden=false;try{var r=document.createRange();r.selectNodeContents(out);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}catch(e){}}
    }
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(body).then(function(){if(out)out.textContent=body+'\\n\\nCopied.'},fallback)}
      else fallback();
    }catch(e){fallback()}
  })}
})();
`.trim();

/** The whole companion file as one escaped HTML document. */
export function buildBarnSitterCompanionHtml(
  input: BarnSitterCompanionInput
): BarnSitterCompanionDocument {
  const sheet = input.sheet;
  const rows = sheet.rows;
  const feedEnabled = input.feedEnabled !== false;
  const cagesEnabled = input.cagesEnabled !== false;
  const todayIso = validYmd(input.todayIso) || validYmd(sheet.printedOnIso);
  const tripEndIso = validYmd(input.tripEndIso);
  const expired = isCompanionExpired(tripEndIso, todayIso);
  const owner = trimmed(input.ownerName) || APP_NAME;
  const title = `Barn-Sitter Sheet — ${owner}`;

  const banner = expired
    ? `<p class="banner" role="alert"><span aria-hidden="true">!</span> ${esc(
        TRIP_ENDED_BANNER
      )}</p>`
    : '';
  const tripNote = tripEndIso
    ? `<p class="meta">Trip ends ${esc(tripEndIso)}.</p>`
    : '';

  const body = [
    '<main>',
    `<h1>${esc(title)}</h1>`,
    tripNote,
    banner,
    `<section class="contacts"><h2>Who to call</h2><ul>${contactItems(
      sheet.emergencyContacts
    )}</ul></section>`,
    ...groupRows(rows, cagesEnabled).map((group) => groupBlock(group, feedEnabled)),
    rows.length === 0
      ? '<p>No animals on this sheet. Ask the owner for an updated one.</p>'
      : '',
    '<button class="copy" id="copy" type="button">Copy evening check-in text</button>',
    '<p class="out" id="out" hidden></p>',
    '</main>',
  ].join('');

  const html = [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    `<title>${esc(title)}</title>`,
    `<style>${INLINE_STYLE}</style>`,
    '</head>',
    '<body>',
    body,
    `<script>${INLINE_SCRIPT}</script>`,
    '</body>',
    '</html>',
  ].join('\n');

  const stamp = tripEndIso || todayIso || 'sheet';
  return {
    title,
    filename: `barn-sitter-companion-${stamp}.html`,
    html,
    empty: rows.length === 0,
    expired,
    tripEndIso,
  };
}
