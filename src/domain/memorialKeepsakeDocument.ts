/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the printable Memorial Keepsake card HTML for the print preview.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Loaded only when the keeper presses Print Keepsake, through a dynamic `import()`. Its chunk is
 * listed in `globIgnores` in `vite.config.ts`, so it stays out of the service-worker precache and is
 * fetched on first use. Pure TypeScript with no browser DOM.
 */

import { escapeSafeHtml } from '@engine/primitives/index';
import { defaultHtmlMetaTags, renderHtmlDocument } from '@engine/render/htmlDocument';
import { formatReadableDate, todayDateIso, type Animal } from './models';
import { sanitizeSafeRasterImageDataUrl } from './inputSanitization';
import { buildPrintFileName } from './printPageBox';
import type { MemorialSummary } from './memorialSummary';

export interface MemorialKeepsakeDocument {
  readonly title: string;
  readonly filename: string;
  readonly html: string;
}

interface MemorialKeepsakeOptions {
  readonly workspaceName?: string;
  readonly speciesName?: string;
  readonly photoDataUrl?: string;
  readonly printedOnIso?: string;
  readonly appName?: string;
}

/** Builds the grayscale-safe printable keepsake HTML for the existing print preview modal. */
export function buildMemorialKeepsakeDocument(
  animal: Animal,
  summary: MemorialSummary,
  options: MemorialKeepsakeOptions = {}
): MemorialKeepsakeDocument {
  const workspaceName = (options.workspaceName || '').trim() || 'The Free Pedigree';
  const speciesName = (options.speciesName || '').trim() || 'Animals';
  const printedOnIso = options.printedOnIso || todayDateIso();
  const printedLabel = formatReadableDate(printedOnIso);
  const appName = options.appName || 'The Free Pedigree Project';
  const displayName = (animal.name || '').trim() || animal.tattoo || animal.id;
  const title = `Memorial Keepsake — ${displayName}`;
  const safePhoto = sanitizeSafeRasterImageDataUrl(options.photoDataUrl || '');
  const photoHtml = safePhoto
    ? `<figure class="photo"><img src="${escapeSafeHtml(safePhoto)}" alt="Photo of ${escapeSafeHtml(
        displayName
      )}" /><figcaption>${escapeSafeHtml(displayName)}</figcaption></figure>`
    : '';
  const facts = [
    `Lifespan: ${escapeSafeHtml(summary.lifespanText)}`,
    `Direct offspring: ${summary.directOffspringCount}`,
    `Grand-offspring: ${summary.grandOffspringCount}`,
    `All descendants: ${summary.totalDescendantsCount}`,
  ];
  if (summary.honorsText) facts.push(`Honors: ${escapeSafeHtml(summary.honorsText)}`);
  const metaParts = [animal.tattoo, animal.registrationNumber].filter(Boolean);

  const html = renderHtmlDocument({
    title: escapeSafeHtml(`${title} - ${workspaceName}`),
    styles: `
  @page { size: letter portrait; margin: 10mm; }
  :root, html, body { color-scheme: light only; background: #fff; color: #000; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 18px; font-family: Georgia, 'Times New Roman', serif; }
  .keepsake { max-width: 640px; margin: 0 auto; border: 3px double #000; padding: 22px 24px; }
  .kicker, .meta, .facts, .footer, figcaption { font-family: Helvetica, Arial, sans-serif; }
  .kicker { font-size: 11px; font-weight: bold; letter-spacing: 0.08em; text-transform: uppercase; margin: 0 0 6px; text-align: center; }
  .label { font-style: italic; font-size: 14px; margin: 0 0 2px; text-align: center; }
  .name { font-size: 30px; font-weight: bold; line-height: 1.15; margin: 0 0 4px; text-align: center; overflow-wrap: anywhere; }
  .meta { font-size: 11px; text-align: center; margin: 0 0 12px; overflow-wrap: anywhere; }
  .photo { margin: 0 auto 14px; text-align: center; }
  .photo img { max-width: 100%; max-height: 260px; border: 2px solid #000; filter: grayscale(100%); }
  figcaption { font-size: 10px; margin-top: 4px; }
  .facts { list-style: none; margin: 0 auto; padding: 12px 0 0; border-top: 1px solid #000; max-width: 460px; }
  .facts li { font-size: 14px; line-height: 1.5; margin: 0 0 4px; overflow-wrap: anywhere; }
  .footer { border-top: 1px solid #000; margin-top: 14px; padding-top: 6px; font-size: 10px; text-align: center; color: #222; overflow-wrap: anywhere; }
`,
    metaTags: defaultHtmlMetaTags({ viewport: '1', orientation: 'portrait' }),
    body: `<main class="keepsake">
    <p class="kicker">${escapeSafeHtml(workspaceName)} · ${escapeSafeHtml(speciesName)}</p>
    <p class="label">${escapeSafeHtml(summary.label)}</p>
    <h1 class="name">${escapeSafeHtml(displayName)}</h1>
    ${
      metaParts.length
        ? `<p class="meta">${metaParts.map((part) => escapeSafeHtml(part)).join(' · ')}</p>`
        : ''
    }
    ${photoHtml}
    <ul class="facts">${facts.map((fact) => `<li>${fact}</li>`).join('')}</ul>
    <footer class="footer">Printed from ${escapeSafeHtml(appName)} on ${escapeSafeHtml(
      printedLabel
    )}.</footer>
  </main>`,
  });

  return {
    title,
    filename: buildPrintFileName(workspaceName, speciesName, 'memorial-keepsake', printedOnIso),
    html,
  };
}
