/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Static HTML and CSS builders extracted from `syncExportBuilders.ts` so its logic stays small to read.
 *
 * PART 1 — FOR HUMANS: Static HTML and CSS builders extracted from syncExportBuilders.ts so its logic stays small to read.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Helper module; see the exported functions and types for exact contracts.
 */

import { formatPedigreeSheetNotice } from '../pedigreeCalculator';
import type { resolvePedigreePrintTheme } from '../pedigreePrintStyles';
import { escapeSafeHtml as escapeHtml } from '../inputSanitization';

type PrintTheme = ReturnType<typeof resolvePedigreePrintTheme>;

const S = {
  tableBase: `  table.pedigree { width: 100%; border-collapse: collapse; table-layout: fixed; background: #ffffff; }
  table.pedigree thead { display: table-header-group; }
  table.pedigree tr { break-inside: avoid; page-break-inside: avoid; }
  table.pedigree th { background: #ffffff; color: `,
  printFooterList: `, .footer {
      color-scheme: light only !important;
      background: #ffffff !important;
      background-color: #ffffff !important;
      `,
  logoToTitle: `; width: auto; height: auto; object-fit: contain; border-radius: 4px; flex-shrink: 0; }
  .workspace-title { font-size: `,
  footerContactPrelude: `; background: #ffffff; }
  .footer-contact { width: 100%; font-size: 10.5px; color: `,
  headerBrandTail: `; }
  .header-brand { display: flex; align-items: center; gap: 10px; min-width: 0; `,
  rootLightPrelude: `; }
  :root, html, body { color-scheme: light only; background: #ffffff; color: `,
  cellAvoidTail: `; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  td.`,
  footerFlexPrelude: `; display: flex; flex-wrap: wrap; justify-content: space-between; gap: `,
  bodyGeorgiaPrelude: `; }
  body { font-family: Georgia, "Times New Roman", serif; margin: `,
  printOpen: `d; }
  @media print {
    body { max-width: none; margin: 0; }
    `,
  printListCommon: `, table.pedigree, table.pedigree th, td.cell, td.sire, td.dam`,
  arialFontPrelude: ` { font-family: Arial, Helvetica, sans-serif; font-size: `,
  printAdjustOpen: `
    }
    * {
      -webkit-print-color-adjust: `,
  subjectGridPrelude: ` { display: grid; grid-template-columns: repeat(`,
  arialFontSpace: ` font-family: Arial, Helvetica, sans-serif; `,
  nowrapHidePrelude: `; white-space: nowrap; overflow: hidden; `,
  printAdjustMid: ` !important;
      print-color-adjust: `,
  printRootList: `:root, html, body, .pedigree-frame, .`,
  footerTopPrelude: `; color: #333; border-top: 1px solid `,
  cellMiddlePrelude: `; vertical-align: middle; font-size: `,
  cert: `<div>I hereby certify that this pedigree is correct to the best of my knowledge and belief.</div>
      <div>Breeder Signature: ___________________________ &nbsp;&nbsp; Date: _______________`,
} as const;

interface FormalStyles {
  orientation: 'landscape' | 'portrait';
  ultraCompactMode: boolean;
  compactMode: boolean;
  isPortrait: boolean;
  sheetFit: boolean;
  theme: PrintTheme;
  pageWidthCss: string;
  frameCss: string;
  isShowCert: boolean;
  subjectBorderCss: string;
  tightMode: boolean;
  cellBorderCss: string;
  woolModuleVisible: boolean;
  depth: number;
  preserveColorInk: boolean;
}

export function renderFormalPedigreeStyles(c: FormalStyles): string {
  const {
    orientation, ultraCompactMode, compactMode, isPortrait, sheetFit, theme,
    pageWidthCss, frameCss, isShowCert, subjectBorderCss, tightMode, cellBorderCss,
    woolModuleVisible, depth, preserveColorInk,
  } = c;
  return `
  @page { size: letter ${orientation}; margin: ${ultraCompactMode ? '6mm' : compactMode ? '8mm' : isPortrait ? '10mm' : '10mm'}${S.rootLightPrelude}${theme.inkHex}${S.bodyGeorgiaPrelude}${ultraCompactMode ? '6px' : compactMode ? '8px' : sheetFit ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} }
  .header { display: flex; ${isShowCert ? 'flex-direction: column; align-items: center; text-align: center;' : 'justify-content: space-between; align-items: flex-end;'} gap: ${isShowCert ? '4px' : '12px'}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : sheetFit ? '7px' : '10px'}${S.headerBrandTail}${isShowCert ? 'justify-content: center;' : ''} }
  .workspace-logo { max-height: ${compactMode ? '36px' : '52px'}; max-width: ${compactMode ? '96px' : '140px'}${S.logoToTitle}${isShowCert ? (isPortrait ? '20px' : '22px') : theme.layoutPreset === 'compact_ledger' ? '16px' : isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; letter-spacing: ${isShowCert ? '0.02em' : 'normal'}; }
  .sub-title { font-size: ${ultraCompactMode || theme.layoutPreset === 'compact_ledger' ? '10px' : isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; }
  .subject-wrap { ${subjectBorderCss} padding: ${theme.layoutPreset === 'compact_ledger' ? '5px 9px' : isPortrait ? '8px 11px' : sheetFit ? '6px 10px' : '10px 14px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '6px' : sheetFit ? '6px' : '10px'}; background: #ffffff; display: flex; align-items: center; gap: ${isPortrait ? '12px' : sheetFit ? '10px' : '16px'}; }
  .subject-photo { width: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; height: ${theme.layoutPreset === 'compact_ledger' ? '58px' : isPortrait ? '72px' : '84px'}; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
  .subject-box { display: flex; flex-wrap: wrap; gap: ${theme.layoutPreset === 'compact_ledger' ? '4px 12px' : isPortrait ? '6px 14px' : sheetFit ? '3px 12px' : '8px 18px'}; font-size: ${theme.layoutPreset === 'compact_ledger' ? '10.5px' : isPortrait ? '11.5px' : sheetFit ? '11px' : '12.5px'}; flex: 1; }
  .family-strip${S.subjectGridPrelude}auto-fit, minmax(105px, 1fr)); gap: 8px; margin-bottom: 10px; }
  .fp-card { border: 1px solid ${theme.cellBorderHex}; border-radius: 6px; padding: 6px; text-align: center; background: #ffffff; }
  .fp-card.fp-subj { border-top: 3px solid ${theme.primaryHex}; }
  .fp-card.fp-sire { border-top: 3px solid ${theme.sireHex}; }
  .fp-card.fp-dam { border-top: 3px solid ${theme.damHex}; }
  .fp-img { width: 58px; height: 58px; object-fit: cover; border-radius: 6px; border: 1px solid ${theme.cellBorderHex}; display: block; margin: 0 auto 4px auto; }
  .fp-placeholder { width: 58px; height: 58px; border-radius: 6px; border: 1px dashed ${theme.cellBorderHex}; display: flex; align-items: center; justify-content: center; margin: 0 auto 4px auto; font-weight: bold; font-size: 16px; color: ${theme.mutedInkHex}; }
  .fp-role${S.arialFontPrelude}8.5px; text-transform: uppercase; color: ${theme.mutedInkHex}; }
  .fp-name { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}${S.nowrapHidePrelude}text-overflow: ellipsis; }
  .fp-sub { font-size: 9px; color: ${theme.mutedInkHex}; }
${woolModuleVisible ? `  .iagarb-panel { border: 1.5px solid ${theme.borderHex}; border-radius: 6px; padding: 7px 10px; margin-bottom: 10px;${S.arialFontSpace}background: #ffffff; }
  .iag-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 10.5px; border-bottom: 1px solid ${theme.cellBorderHex}; padding-bottom: 4px; margin-bottom: 5px; }
  .iag-status { font-weight: bold; color: ${theme.primaryHex}; }
  .iag-stats { display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 10px; margin-bottom: 6px; }
  .iag-grid${S.subjectGridPrelude}7, minmax(0, 1fr)); gap: 4px; }
  .iag-pos { border: 1px solid ${theme.cellBorderHex}; border-radius: 4px; padding: 3px 5px; text-align: center; }
  .iag-lbl { font-size: 8.5px; color: ${theme.mutedInkHex}; }
  .iag-val { font-size: 10.5px; font-weight: bold; color: ${theme.inkHex}; margin-top: 1px; }
` : ''}  .anc-photo-row { display: flex; align-items: flex-start; gap: 6px; }
  .anc-photo { width: 34px; height: 34px; object-fit: cover; border-radius: 4px; border: 1px solid ${theme.cellBorderHex}; flex-shrink: 0; }
${woolModuleVisible ? `  .wool-line { color: ${theme.primaryHex};${S.arialFontSpace}font-size: 9px; font-weight: bold; margin-top: 1px; }
` : ''}${S.tableBase}${theme.primaryHex}; font-size: ${ultraCompactMode ? '8px' : tightMode ? '9.5px' : '12px'}; padding: ${ultraCompactMode ? '3px' : tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${ultraCompactMode ? '1px 3px' : compactMode ? '2px 4px' : sheetFit && depth >= 4 ? '2px 4px' : sheetFit ? '3px 6px' : tightMode ? '4px 5px' : '6px 8px'}${S.cellMiddlePrelude}${ultraCompactMode ? '7.2px' : compactMode ? '8.5px' : sheetFit && depth >= 4 ? '8.6px' : sheetFit ? '10px' : tightMode ? '10px' : '11.5px'}; line-height: ${ultraCompactMode ? '1.08' : compactMode ? '1.15' : sheetFit ? '1.2' : '1.3'}; word-break: break-word${S.cellAvoidTail}cell.leaf { padding: 1px 3px; font-size: 6.8px; line-height: 1.05; }
  td.sire { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.sireHex}; }
  td.dam { background: #ffffff; border-left: ${ultraCompactMode ? '2px' : '3px'} solid ${theme.damHex}; }
  td.empty { color: #555555; font-style: italic; background: #ffffff; break-inside: avoid; page-break-inside: avoid; }
  .name { font-weight: bold; font-size: ${ultraCompactMode ? '7.5px' : compactMode ? '9px' : sheetFit && depth >= 4 ? '9.8px' : sheetFit ? '11.5px' : tightMode ? '11px' : '12.5px'}; color: #111; }
  td.cell.leaf .name { font-size: 7px; }
  .meta { color: #333; font-family: "Courier New", monospace; font-size: ${ultraCompactMode ? '6.8px' : compactMode ? '8px' : sheetFit && depth >= 4 ? '8.2px' : sheetFit ? '9.4px' : tightMode ? '9.5px' : '10.5px'}; }
  .geno { color: ${theme.primaryHex}; font-family: "Courier New", monospace; font-size: ${sheetFit ? (depth >= 4 ? '7.8px' : '9px') : tightMode ? '9px' : '10px'}; margin-top: ${sheetFit ? '1px' : '2px'}; }
  .carrier { color: ${theme.accentHex};${S.arialFontSpace}font-size: ${compactMode ? '8px' : sheetFit ? (depth >= 4 ? '7.8px' : '9px') : '9.5px'}; font-weight: 600; margin-top: ${sheetFit ? '1px' : '2px'}; line-height: 1.2; }
  .genetics-notice { margin-top: 8px; font-size: 10px; color: ${theme.mutedInkHex};${S.arialFontSpace}background: #ffffff; }
  .footer { margin-top: ${sheetFit ? '7px' : '10px'}${S.footerFlexPrelude}4px 16px; font-size: ${sheetFit ? '10px' : '11px'}${S.footerTopPrelude}${theme.cellBorderHex}; padding-top: ${sheetFit ? '6px' : '8px'}${S.footerContactPrelude}${theme.primaryHex}; font-weight: bold; }
  .page-notice { border: 1.5px solid ${theme.borderHex}; padding: ${theme.layoutPreset === 'compact_ledger' ? '4px 8px' : sheetFit ? '5px 9px' : '6px 10px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; background: #ffffff; color: ${theme.primaryHex};${S.arialFontSpace}font-weight: bold; font-size: ${ultraCompactMode ? '10.5px' : isPortrait ? '11.5px' : '12.5px'}; line-height: 1.25; }
  .sheet-label { border: 1px solid ${theme.borderHex}; padding: ${theme.layoutPreset === 'compact_ledger' ? '3px 7px' : '4px 8px'}; margin-bottom: ${theme.layoutPreset === 'compact_ledger' ? '5px' : sheetFit ? '6px' : '8px'}; background: #ffffff; color: ${theme.primaryHex};${S.arialFontSpace}font-weight: bold; font-size: ${ultraCompactMode ? '9.5px' : isPortrait ? '10px' : '11px'}; }
  .pedigree-sheet + .pedigree-sheet { margin-top: 18px; }
  .sheet-head, .header { break-inside: avoid; page-break-inside: avoi${S.printOpen}.sheet-head { break-inside: avoid; page-break-inside: avoid; }
    .pedigree-sheet + .pedigree-sheet { margin-top: 0; }
    .pedigree-sheet:not(:last-child) { break-after: page; page-break-after: always; }
    ${S.printRootList}sheet-head, .header, .subject-wrap, .page-notice, .sheet-label, .family-strip, .fp-card${woolModuleVisible ? ', .iagarb-panel, .iag-pos' : ''}${S.printListCommon}, td.empty, .genetics-notice${S.printFooterList}${preserveColorInk ? '' : 'color: #000000 !important;'}${S.printAdjustOpen}${preserveColorInk ? 'exact' : 'economy'}${S.printAdjustMid}${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`;
}

interface BlankStyles {
  orientation: 'landscape' | 'portrait';
  pageMarginMm: number;
  compactMode: boolean;
  pageWidthCss: string;
  frameCss: string;
  isPortrait: boolean;
  tightMode: boolean;
  cellBorderCss: string;
  preserveColorInk: boolean;
  subjectBorderCss: string;
  depth: number;
  theme: PrintTheme;
}

export function renderBlankPedigreeStyles(c: BlankStyles): string {
  const {
    orientation, pageMarginMm, compactMode, pageWidthCss, frameCss, isPortrait,
    tightMode, cellBorderCss, preserveColorInk, subjectBorderCss, depth, theme,
  } = c;
  return `
  @page { size: letter ${orientation}; margin: ${pageMarginMm}mm${S.rootLightPrelude}${theme.inkHex}${S.bodyGeorgiaPrelude}${compactMode ? '8px' : '16px'}; max-width: ${pageWidthCss}; }
  .pedigree-frame { ${frameCss} width: ${pageWidthCss}; max-width: 100%; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1px' : '2px'} solid ${theme.borderHex}; padding-bottom: 8px; margin-bottom: 10px${S.headerBrandTail}}
  .workspace-logo { max-height: ${compactMode ? '36px' : '48px'}; max-width: 130px${S.logoToTitle}${isPortrait ? '18px' : '20px'}; font-weight: bold; color: ${theme.primaryHex}; }
  .sub-title { font-size: ${isPortrait ? '10.5px' : '11.5px'}; color: ${theme.mutedInkHex}; margin-top: 2px; }
  .contact-banner${S.arialFontPrelude}10px; color: ${theme.primaryHex}; margin-top: 2px; }
  .subject-wrap { ${subjectBorderCss} padding: ${compactMode ? '7px 10px' : '10px 14px'}; margin-bottom: 10px; background: #ffffff; }
  .subject-grid${S.subjectGridPrelude}3, minmax(0, 1fr)); gap: 7px 14px; font-size: ${compactMode ? '10.5px' : '11.5px'}; }
  .subject-field { white-space: nowrap; overflow: hidden; border-bottom: 1px solid #94a3b8; padding-bottom: 2px; }
  .subject-field strong { color: ${theme.primaryHex}; margin-right: 4px; }
${S.tableBase}${theme.primaryHex}; font-size: ${tightMode ? '9.5px' : '11.5px'}; padding: ${tightMode ? '4px' : '6px'}; text-align: left; border: ${cellBorderCss}; border-bottom: ${theme.borderStyle === 'minimal_lines' ? '1.5px' : '2px'} solid ${theme.borderHex}; }
  td.cell { border: ${cellBorderCss}; padding: ${depth >= 6 ? '2px 4px' : compactMode ? '3px 5px' : '6px 8px'}${S.cellMiddlePrelude}${depth >= 6 ? '7.5px' : compactMode ? '8.5px' : '10.5px'}; line-height: ${depth >= 6 ? '1.25' : '1.4'}${S.cellAvoidTail}sire { border-left: 3px solid ${theme.sireHex}; }
  td.dam { border-left: 3px solid ${theme.damHex}; }
  .blank-role { font-weight: bold; color: #1f2937${S.nowrapHidePrelude}}
  .blank-line {${S.arialFontSpace}color: #475569; margin-top: 2px${S.nowrapHidePrelude}}
  .footer { margin-top: 10px${S.footerFlexPrelude}6px 16px; font-size: 11px${S.footerTopPrelude}${theme.cellBorderHex}; padding-top: 8px${S.footerContactPrelude}${theme.primaryHex}; font-weight: bol${S.printOpen}${S.printRootList}header, .subject-wrap${S.printListCommon}${S.printFooterList}${preserveColorInk ? '' : 'color: #000000 !important;'}${S.printAdjustOpen}${preserveColorInk ? 'exact' : 'economy'}${S.printAdjustMid}${preserveColorInk ? 'exact' : 'economy'} !important;
    }
  }
`;
}

interface BlankBody {
  safeLogo: string;
  workspaceName: string | undefined;
  headerTitle: string;
  headerSubtitle: string;
  contactLine: string;
  genHeaders: string[];
  tableRowsHtml: string[];
}

export function renderBlankPedigreeBody(c: BlankBody): string {
  const { safeLogo, workspaceName, headerTitle, headerSubtitle, contactLine, genHeaders, tableRowsHtml } = c;
  return `
  <div class="pedigree-frame">
    <div class="header">
      <div class="header-brand">
        ${safeLogo ? `<img class="workspace-logo" src="${safeLogo}" alt="${escapeHtml(workspaceName || 'Workspace Logo')}" />` : ''}
        <div>
          <div class="workspace-title">${headerTitle}</div>
          <div class="sub-title">${headerSubtitle}</div>
          ${contactLine ? `<div class="contact-banner">${escapeHtml(contactLine)}</div>` : ''}
        </div>
      </div>
      <div class="sub-title">Date Sold / Issued: ______________ &nbsp;&middot;&nbsp; COI: ________%</div>
    </div>

    <div class="subject-wrap">
      <div class="subject-grid">
        ${['Name:', 'ID:', 'Breed &amp; Variety:', 'Sex:', 'DOB:', 'Weight:', 'Reg #:', 'GC # / Legs:', 'Genotype / Notes:'].map((label) => `<div class="subject-field"><strong>${label}</strong></div>`).join('\n        ')}
      </div>
    </div>

    <table class="pedigree">
      <thead>
        <tr>
          ${genHeaders.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${tableRowsHtml.join('\n        ')}
      </tbody>
    </table>

    ${renderCertFooter(contactLine)}
  </div>
`;
}

export function renderCertFooter(contactLine: string): string {
  return `<div class="footer">
      ${contactLine ? `<div class="footer-contact">${escapeHtml(contactLine)}</div>` : ''}
      ${S.cert}
    </div>`;
}

export function renderFormalSheets(c: {
  sheetPlan: Array<{ totalPages: number; pageNumber: number; branchBanner?: string | null }>;
  sheetTables: Array<{ headers: string[]; rows: string[] }>;
  headerBarHtml: string;
  subjectWrapHtml: string;
  familyPortraitStripHtml: string;
  iagarbSectionHtml: string;
  geneticsNoticeHtml: string;
  footerHtml: string;
}): string {
  const {
    sheetPlan, sheetTables, headerBarHtml, subjectWrapHtml, familyPortraitStripHtml,
    iagarbSectionHtml, geneticsNoticeHtml, footerHtml,
  } = c;
  return sheetPlan
    .map((sheet, sheetIdx) => {
      const { headers, rows } = sheetTables[sheetIdx];
      const pageNotice = formatPedigreeSheetNotice(sheet.totalPages, sheet.pageNumber);
      const isFirstSheet = sheetIdx === 0;
      const isLastSheet = sheetIdx === sheetPlan.length - 1;
      return `<section class="pedigree-frame pedigree-sheet" data-pedigree-sheet="${sheet.pageNumber}">
    <div class="sheet-head">
      ${headerBarHtml}
      ${subjectWrapHtml}
      ${pageNotice ? `<div class="page-notice" role="note">${escapeHtml(pageNotice)}</div>` : ''}
      ${sheet.branchBanner ? `<div class="sheet-label"><strong>${escapeHtml(sheet.branchBanner)}</strong></div>` : ''}
    </div>

    ${isFirstSheet ? familyPortraitStripHtml : ''}
    ${isFirstSheet ? iagarbSectionHtml : ''}

    <table class="pedigree">
      <thead>
        <tr>
          ${headers.join('\n          ')}
        </tr>
      </thead>
      <tbody>
        ${rows.join('\n        ')}
      </tbody>
    </table>

    ${geneticsNoticeHtml}

    ${isLastSheet ? footerHtml : ''}
  </section>`;
    })
    .join('\n');
}
