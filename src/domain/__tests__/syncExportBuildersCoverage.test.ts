/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Backlog coverage sweep for `src/domain/syncExportBuilders.ts`: the real builders, no module
 * mocks, switches at the public options edges.
 */

import { describe, expect, it } from 'vitest';
import {
  buildBlankPedigreeTemplateFileName,
  buildFormalPedigreeFileName,
  generateBlankPedigreeHtml,
  generateFormalPedigreeHtml,
} from '../syncExportBuilders';
import type { CareLog, ShowEvent, WoolHarvest } from '../models';
import { makeAnimal, makeSettings, makeSpeciesProfile } from './testFixtures';

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

function makeHarvest(
  id: string,
  animalId: string,
  overrides: Partial<WoolHarvest> = {}
): WoolHarvest {
  return {
    id,
    species: 'Rabbit',
    animalId,
    harvestDateIso: '2026-05-01',
    primeWeightGrams: 200,
    gradeWeightGrams: 50,
    harvestMethod: 'Shear',
    notes: '',
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    ...overrides,
  };
}

function makeShow(id: string, enteredAnimalIds: string[]): ShowEvent {
  return {
    id,
    species: 'Rabbit',
    name: `Show ${id}`,
    location: 'County Fairgrounds',
    sanctioningBody: 'ARBA',
    eventDateIso: '2026-04-01',
    entryDeadlineIso: '2026-03-20',
    enteredAnimalIds,
    notes: '',
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
  };
}

function makeLegCareLog(id: string, animalId: string): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso: '2026-04-02',
    type: 'Weight Check',
    title: 'Show leg recorded',
    weightGrams: 0,
    showLegEarned: true,
    notes: '',
    createdAt: '2026-04-02T00:00:00.000Z',
    updatedAt: '2026-04-02T00:00:00.000Z',
  };
}

function cellContaining(html: string, text: string): string {
  const start = html.lastIndexOf('<td', html.indexOf(text));
  const end = html.indexOf('</td>', start);
  return html.slice(start, end + 5);
}

describe('syncExportBuilders backlog — file names', () => {
  it('falls back from tattoo to name to id for the formal pedigree file name', () => {
    const named = makeAnimal('a1', { tattoo: '', name: 'Ruby Rose' });
    expect(buildFormalPedigreeFileName(named, 3, '2026-01-02')).toBe(
      'pedigree-ruby-rose-3gen-2026-01-02.htm'
    );

    const nameless = makeAnimal('animal-42', { tattoo: '', name: '' });
    expect(buildFormalPedigreeFileName(nameless, 4, '2026-01-02')).toBe(
      'pedigree-animal-42-4gen-2026-01-02.htm'
    );

    const today = buildFormalPedigreeFileName(named, 3);
    expect(today).toMatch(/^pedigree-ruby-rose-3gen-\d{4}-\d{2}-\d{2}\.htm$/);
  });

  it('drops the species slug when the blank template name is empty or punctuation only', () => {
    expect(buildBlankPedigreeTemplateFileName()).toBe('blank-pedigree-template-3gen.htm');
    expect(buildBlankPedigreeTemplateFileName(4, '   !!!   ')).toBe(
      'blank-pedigree-template-4gen.htm'
    );
    expect(buildBlankPedigreeTemplateFileName(6, 'German Angora!')).toBe(
      'blank-pedigree-template-german-angora-6gen.htm'
    );
  });
});

describe('syncExportBuilders backlog — formal pedigree ancestors and options', () => {
  it('renders an ancestor with no tattoo, variety, weight or genotype when those options are off', () => {
    const sire = makeAnimal('s1', {
      name: 'Plain Sire',
      tattoo: '',
      variety: '',
      weightGrams: 0,
      birthDateIso: '',
      genotypeRaw: 'A_ B_',
    });
    const dam = makeAnimal('d1', {
      name: 'Visible Dam',
      variety: 'Blue',
      weightGrams: 4200,
      birthDateIso: '2024-02-02',
      genotypeRaw: 'C_ D_',
    });
    const subject = makeAnimal('subj', {
      name: 'Subject One',
      tattoo: 'SUB-1',
      sireId: sire.id,
      damId: dam.id,
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [subject, sire, dam],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      {
        showGenotypes: false,
        showWeights: false,
        careLogs: [makeLegCareLog('leg-1', sire.id)],
      }
    );

    const sireCell = cellContaining(html, 'Plain Sire');
    expect(sireCell).toContain('Plain Sire');
    expect(sireCell).not.toContain('ID:');
    expect(sireCell).not.toContain('DOB:');
    expect(sireCell).not.toContain('lb');
    expect(sireCell).not.toContain('class="geno"');
    expect(html).not.toContain('class="geno"');
    expect(html).toContain('Visible Dam');
  });

  it('reads ancestor show honors when shows are given and care logs are omitted', () => {
    const sire = makeAnimal('s2', { name: 'Show Sire', legsCount: 2 });
    const subject = makeAnimal('subj2', {
      name: 'Show Subject',
      tattoo: 'S2',
      sireId: sire.id,
    });
    const show = makeShow('show-1', [sire.id]);
    const html = generateFormalPedigreeHtml(
      subject,
      [subject, sire],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      { shows: [show] }
    );

    expect(html).toContain('Show Sire');
    expect(html).toContain('2 legs');
  });

  it('renders ancestor wool and genotype lines at full depth and shows the genetics notice', () => {
    const sire = makeAnimal('s3', {
      name: 'Woolly Sire',
      tattoo: 'WS3',
      variety: 'White',
      genotypeRaw: 'A_ B_ C_',
    });
    const subject = makeAnimal('subj3', {
      name: 'Plain Subject',
      tattoo: 'P3',
      sireId: sire.id,
    });
    const harvest = makeHarvest('h-sire', sire.id, {
      primeWeightGrams: 220,
      gradeWeightGrams: 80,
      shearingIntervalDays: 90,
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [subject, sire],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      {
        woolModuleVisible: true,
        woolHarvests: [harvest],
      }
    );

    const sireCell = cellContaining(html, 'Woolly Sire');
    expect(sireCell).toContain('class="wool-line"');
    expect(sireCell).toContain('300g wool (220g prime / 80g grade)');
    expect(sireCell).toContain('class="geno"');
    expect(sireCell).toContain('A_ B_ C_');
    expect(html).toContain('Color genetics, Rufus intensity');
  });

  it('prints a tiny leaf dam with no tattoo at eight generations', () => {
    let previous = makeAnimal('g8', { name: 'Deep Dam', sex: 'Female', tattoo: '' });
    const chain = [previous];
    for (let gen = 7; gen >= 1; gen -= 1) {
      previous = makeAnimal(`g${gen}`, {
        name: `Gen ${gen} Dam`,
        sex: 'Female',
        damId: previous.id,
      });
      chain.push(previous);
    }
    const subject = makeAnimal('deep-subject', {
      name: 'Deep Subject',
      sex: 'Female',
      damId: previous.id,
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [...chain, subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      8
    );

    expect(html).toContain('class="cell leaf dam"');
    expect(html).toContain('<div class="name">Deep Dam</div>');
    expect(html).not.toContain('(G8)');
  });

  it('renders a family portrait with gen-2 photos, roles, and empty-name placeholders', () => {
    const g1 = makeAnimal('g1', {
      name: 'Pat Grandsire',
      sex: 'Male',
      tattoo: 'G1',
      variety: 'White',
    });
    const g2 = makeAnimal('g2', {
      name: 'Pat Granddam',
      sex: 'Female',
      tattoo: '',
      variety: 'Blue',
    });
    const g3 = makeAnimal('g3', {
      name: 'Mat Grandsire',
      sex: 'Male',
      tattoo: 'G3',
      variety: '',
    });
    const g4 = makeAnimal('g4', {
      name: 'Mat Granddam',
      sex: 'Female',
      tattoo: '',
      variety: '',
    });
    const sire = makeAnimal('s1', {
      name: 'Portrait Sire',
      sex: 'Male',
      tattoo: '',
      variety: 'Blue',
      sireId: g1.id,
      damId: g2.id,
    });
    const dam = makeAnimal('d1', {
      name: 'Portrait Dam',
      sex: 'Female',
      tattoo: '',
      variety: '',
      sireId: g3.id,
      damId: g4.id,
    });
    const subject = makeAnimal('subj', {
      name: 'Portrait Subject',
      sex: 'Female',
      tattoo: '',
      variety: 'Red',
      sireId: sire.id,
      damId: dam.id,
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [subject, sire, dam, g1, g2, g3, g4],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      {
        layoutPreset: 'family_portrait',
        ancestorPhotosByAnimalId: {
          [subject.id]: PNG_DATA_URL,
          [g1.id]: PNG_DATA_URL,
          [g2.id]: PNG_DATA_URL,
          [g4.id]: PNG_DATA_URL,
        },
      }
    );

    expect(html).toContain('class="family-strip"');
    expect(html).toContain('Pat. Grandsire');
    expect(html).toContain('Pat. Granddam');
    expect(html).toContain('Mat. Granddam');
    expect(html).toContain('fp-sire');
    expect(html).toContain('fp-dam');
    expect(html).toContain('fp-card fp-subj');
    expect(html).toContain('fp-card fp-dam');
    expect(html).toContain('fp-img');
    // Mat Grandsire has no photo map entry, so no gen-2 card is built for it.
    expect(html).not.toContain('Mat. Grandsire');
  });

  it('prints placeholder cards when no photos exist and drops an empty strip when there are no relatives', () => {
    const dam = makeAnimal('d1', {
      name: '',
      tattoo: '',
      variety: '',
    });
    const subject = makeAnimal('subj', {
      name: 'Lone Subject',
      sex: 'Female',
      tattoo: '',
      variety: '',
      damId: dam.id,
    });
    const withParent = generateFormalPedigreeHtml(
      subject,
      [subject, dam],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      { layoutPreset: 'family_portrait' }
    );
    expect(withParent).toContain('class="family-strip"');
    expect(withParent).toContain('<div class="fp-placeholder">LO</div>');
    expect(withParent).toContain('<div class="fp-placeholder">?</div>');
    expect(withParent).toContain('fp-card fp-dam');

    const alone = makeAnimal('alone', {
      name: 'Alone Animal',
      sex: 'Female',
      tattoo: '',
      variety: '',
    });
    const noRelatives = generateFormalPedigreeHtml(
      alone,
      [alone],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      { layoutPreset: 'family_portrait' }
    );
    expect(noRelatives).toContain('Alone Animal');
    expect(noRelatives).not.toContain('class="family-strip"');
    expect(noRelatives).not.toContain('<div class="fp-placeholder">');
  });
});

describe('syncExportBuilders backlog — IAGARB panel and wool module switch', () => {
  it('falls back to the classic layout when the IAGARB preset is chosen while wool is hidden', () => {
    const subject = makeAnimal('ang1', {
      name: 'Hidden Angora',
      tattoo: 'ANG1',
      variety: 'White',
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      { layoutPreset: 'iagarb_angora' }
    );

    expect(html).toContain('Official 3-Generation Rabbit Pedigree Certificate');
    expect(html).not.toContain('iagarb-panel');
    expect(html).not.toContain('IAGARB German Angora');
  });

  it('prints an empty IAGARB panel when wool is visible with no harvests', () => {
    const subject = makeAnimal('ang2', {
      name: 'Unlogged Angora',
      tattoo: 'ANG2',
      variety: 'White',
    });
    const html = generateFormalPedigreeHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      { layoutPreset: 'iagarb_angora', woolModuleVisible: true }
    );

    expect(html).toContain('IAGARB German Angora Wool &amp; Evaluation Standard');
    expect(html).toContain('Logged Harvests:</strong> 0');
    expect(html).toContain('90-Day Rate:</strong> N/A');
    expect(html).toContain('Total IAGARB Score:</strong> Not Scored');
    expect(html).toContain('&mdash; / 20');
    expect(html).toContain('Log wool harvests &amp; IAGARB score to verify qualification');
  });

  it('prints an unscored yield panel and a scored panel with no 90-day rate', () => {
    const subject = makeAnimal('ang3', {
      name: 'Yield Angora',
      tattoo: 'ANG3',
      variety: 'White',
    });
    const unscored = generateFormalPedigreeHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      {
        layoutPreset: 'iagarb_angora',
        woolModuleVisible: true,
        woolHarvests: [makeHarvest('h1', subject.id, { primeWeightGrams: 260, gradeWeightGrams: 40 })],
      }
    );
    expect(unscored).toContain('Prime Fiber:</strong> 260g');
    expect(unscored).toContain('Grade Fiber:</strong> 40g');
    expect(unscored).toContain('Total IAGARB Score:</strong> Not Scored');
    expect(unscored).toContain('90-Day Rate:</strong> N/A');

    const scored = generateFormalPedigreeHtml(
      subject,
      [subject],
      [makeSpeciesProfile('Rabbit')],
      makeSettings(),
      3,
      undefined,
      {
        layoutPreset: 'iagarb_angora',
        woolModuleVisible: true,
        woolHarvests: [
          makeHarvest('h2', subject.id, {
            shearingIntervalDays: 90,
            iagarbScore: {
              weightPts: 18,
              bodyTypePts: 17,
              densityLengthPts: 13,
              uniformityPts: 12,
              texturePts: 12,
              furnishingsPts: 7,
              conditionPts: 4,
              totalPts: 83,
              evaluatorName: 'Judge',
              evaluationDateIso: '2026-05-02',
            },
          }),
          makeHarvest('h3', subject.id, {
            harvestDateIso: '2026-02-01',
            primeWeightGrams: 100,
            gradeWeightGrams: 20,
          }),
        ],
      }
    );
    expect(scored).toContain('Total IAGARB Score:</strong> 83 / 100 pts');
    expect(scored).toContain('18 / 20');
    expect(scored).toContain('Logged Harvests:</strong> 2');
  });
});

describe('syncExportBuilders backlog — border, layout, color and settings edge fallbacks', () => {
  it('renders modern rounded and minimal hairline borders at normal and ultra-compact depths', () => {
    const sire = makeAnimal('s1', { name: 'Edge Sire', genotypeRaw: 'A_ B_' });
    const subject = makeAnimal('subj', {
      name: 'Edge Subject',
      tattoo: '',
      sireId: sire.id,
    });
    const animals = [subject, sire];
    const profiles = [makeSpeciesProfile('Rabbit')];

    const modernNormal = generateFormalPedigreeHtml(
      subject,
      animals,
      profiles,
      makeSettings(),
      3,
      undefined,
      { borderStyle: 'modern_rounded', layoutPreset: 'compact_ledger' }
    );
    expect(modernNormal).toContain('border: 1.5px solid #2D5A3D; border-radius: 12px;');
    expect(modernNormal).toContain('border: 1.5px solid #2D5A3D; border-radius: 8px;');

    const modernUltra = generateFormalPedigreeHtml(
      subject,
      animals,
      profiles,
      makeSettings(),
      7,
      undefined,
      { borderStyle: 'modern_rounded' }
    );
    expect(modernUltra).toContain('padding: 8px;');
    expect(modernUltra).toContain('border-radius: 12px');

    const minimal = generateFormalPedigreeHtml(
      subject,
      animals,
      profiles,
      makeSettings(),
      4,
      undefined,
      {
        borderStyle: 'minimal_lines',
        colorPreset: 'royal_navy',
        layoutPreset: 'show_certificate',
        orientation: 'portrait',
      }
    );
    expect(minimal).toContain('border: 1px solid #AEBAC9;');
    expect(minimal).toContain('0.75px solid #AEBAC9');
    expect(minimal).toContain('border-bottom: 1px solid #1B365D;');
    expect(minimal).toContain('border-bottom: 1.5px solid #1B365D;');
    expect(minimal).toContain('content="true"');

    const doubleNormal = generateFormalPedigreeHtml(
      subject,
      animals,
      profiles,
      makeSettings(),
      3,
      undefined,
      { borderStyle: 'double_frame', colorPreset: 'monochrome_ink' }
    );
    expect(doubleNormal).toContain('border: 4px double #000000; padding: 12px;');
    expect(doubleNormal).toContain('content="false"');
  });

  it('covers portrait tight mode, landscape sheet fit and compact ledger CSS branches', () => {
    const subject = makeAnimal('css-subj', {
      name: 'Css Subject',
      tattoo: 'CSS1',
      grandChampionNumber: 'GC-42',
      variety: 'Red',
    });
    const settings = makeSettings({ workspaceName: '', breederName: '' });
    const profiles = [makeSpeciesProfile('Rabbit')];
    const escaped = subject;

    const portrait3 = generateFormalPedigreeHtml(subject, [escaped], profiles, settings, 3, undefined, {
      orientation: 'portrait',
      breederLogoDataUrl: PNG_DATA_URL,
    });
    expect(portrait3).toContain('alt="Workspace Logo"');
    expect(portrait3).toContain('<div class="workspace-title">Pedigree</div>');
    expect(portrait3).not.toContain('<strong>GC #:</strong>');
    expect(portrait3).toContain('GC-42');
    expect(portrait3).toContain('padding: 6px 8px');
    expect(portrait3).toContain('font-size: 11.5px');

    const landscape4 = generateFormalPedigreeHtml(
      subject,
      [escaped],
      profiles,
      makeSettings(),
      4,
      undefined,
      { layoutPreset: 'compact_ledger' }
    );
    expect(landscape4).toContain('max-width: 11in');
    expect(landscape4).toContain('padding: 5px 9px');
    expect(landscape4).toContain('padding: 2px 4px');

    const classic4 = generateFormalPedigreeHtml(
      subject,
      [escaped],
      profiles,
      makeSettings(),
      4
    );
    expect(classic4).toContain('margin-top: 1px');
    expect(classic4).toContain('font-size: 9.8px');
    expect(classic4).toContain('font-size: 8.2px');

    const portrait4 = generateFormalPedigreeHtml(
      subject,
      [escaped],
      profiles,
      makeSettings(),
      4,
      undefined,
      { orientation: 'portrait', layoutPreset: 'show_certificate' }
    );
    expect(portrait4).toContain('flex-direction: column; align-items: center; text-align: center;');
    expect(portrait4).toContain('font-size: 20px');
    expect(portrait4).toContain('padding: 4px 5px');

    const compact5 = generateFormalPedigreeHtml(
      subject,
      [escaped],
      profiles,
      makeSettings(),
      5,
      undefined,
      { layoutPreset: 'compact_ledger' }
    );
    expect(compact5).toContain('padding: 2px 4px');
    expect(compact5).toContain('font-size: 8.5px');
  });
});

describe('syncExportBuilders backlog — blank pedigree template edges', () => {
  it('prints logo, fallback labels and accent ink without a workspace name or breeder name', () => {
    const settings = makeSettings({ workspaceName: '', breederName: '' });
    const html = generateBlankPedigreeHtml(
      settings,
      {
        generations: 3,
        colorPreset: 'royal_navy',
        borderStyle: 'modern_rounded',
        breederLogoDataUrl: PNG_DATA_URL,
      },
      undefined
    );

    expect(html).toContain('alt="Workspace Logo"');
    expect(html).toContain('<div class="workspace-title">Blank Pedigree Certificate</div>');
    expect(html).toContain('3-Generation Blank Pedigree Certificate');
    expect(html).toContain('ID: _____________________');
    expect(html).not.toContain('Tattoo / ID');
    expect(html).toContain('sire Name:');
    expect(html).toContain('dam Name:');
    expect(html).toContain('border: 1.5px solid #1B365D; border-radius: 12px;');
    expect(html).toContain('border: 1.5px solid #1B365D; border-radius: 8px;');
    expect(html).toContain('content="true"');
    expect(html).toContain('print-color-adjust: exact !important;');
    expect(html).not.toContain('Breeder:');
  });

  it('prints a headerless minimal template with no species label and monochrome ink', () => {
    const settings = makeSettings({ workspaceName: 'Unused Workspace' });
    const html = generateBlankPedigreeHtml(
      settings,
      {
        generations: 5,
        includeFarmHeader: false,
        colorPreset: 'monochrome_ink',
        borderStyle: 'minimal_lines',
      },
      undefined
    );

    expect(html).toContain('<div class="workspace-title">5-Generation Blank Pedigree Form</div>');
    expect(html).toContain('Registry Template');
    expect(html).toContain('<strong>ID:</strong>');
    expect(html).not.toContain('Tattoo / Ear #');
    expect(html).toContain('0.75px solid #9CA3AF');
    expect(html).toContain('border-bottom: 1px solid #000000;');
    expect(html).toContain('border-bottom: 1.5px solid #000000;');
    expect(html).toContain('content="false"');
    expect(html).toContain('print-color-adjust: economy !important;');
    expect(html).not.toContain('<div class="contact-banner">');
    expect(html).not.toContain('<img class="workspace-logo"');
  });

  it('prints a double frame at non-compact depth with an empty species profile label fallback', () => {
    const profile = { ...makeSpeciesProfile('Rabbit'), name: '', maleLabel: '', femaleLabel: '' };
    const html = generateBlankPedigreeHtml(
      makeSettings(),
      {
        generations: 4,
        orientation: 'portrait',
        borderStyle: 'double_frame',
        speciesName: '',
        breederContactLine: '  ',
      },
      profile
    );

    expect(html).toContain('border: 4px double #2D5A3D; padding: 12px;');
    expect(html).toContain('border: 1px solid #2D5A3D;');
    expect(html).toContain('sire Name:');
    expect(html).toContain('dam Name:');
    expect(html).toContain('<div class="workspace-title">Meadowbrook Rabbitry</div>');
    expect(html).toContain('content="false"');
  });

  it('prints a double frame at compact depth and logo alt with a workspace name', () => {
    const html = generateBlankPedigreeHtml(
      makeSettings({ workspaceName: 'Meadowbrook Rabbitry' }),
      {
        generations: 6,
        borderStyle: 'double_frame',
        breederLogoDataUrl: PNG_DATA_URL,
      },
      makeSpeciesProfile('Rabbit')
    );

    expect(html).toContain('border: 4px double #2D5A3D; padding: 8px;');
    expect(html).toContain('alt="Meadowbrook Rabbitry"');
    expect(html).toContain('ID / Reg:');

    const modernCompact = generateBlankPedigreeHtml(
      makeSettings(),
      { generations: 5, borderStyle: 'modern_rounded' },
      makeSpeciesProfile('Rabbit')
    );
    expect(modernCompact).toContain(
      'border: 1.5px solid #2D5A3D; border-radius: 12px; padding: 8px;'
    );
  });
});
