import { describe, expect, it } from 'vitest';
import {
  PEDIGREE_BLANK_WRITE_IN_GENERATIONS,
  PEDIGREE_DOCUMENT_FLOOR_GENERATIONS,
  PEDIGREE_DOCUMENT_TARGET_GENERATIONS,
  PEDIGREE_QR_GENERATIONS,
  resolveBlankWriteInPedigreeDepth,
  resolveDocumentPedigreeDepth,
} from '../pedigreeDepthRules';
import { buildBlankPedigreePdfBytes } from '../pdfExporter';
import { generateBlankPedigreeHtml } from '../syncExportBuilders';
import { generateShareablePedigreeCardHtml } from '../shareablePedigreeCard';
import { makeAnimal, makeSettings, makeSpeciesProfile } from './testFixtures';

const settings = makeSettings({ workspaceName: 'Meadowbrook Rabbitry' });
const profiles = [makeSpeciesProfile('Rabbit')];

function latin1(bytes: Uint8Array): string {
  return new TextDecoder('latin1').decode(bytes);
}

function card(generations: number): string {
  const sire = makeAnimal('s1', { name: 'Sire Alpha', sex: 'Male', tattoo: 'S1' });
  const dam = makeAnimal('d1', { name: 'Dam Beta', sex: 'Female', tattoo: 'D1' });
  const subject = makeAnimal('sub', {
    name: 'Daisy',
    sex: 'Female',
    tattoo: 'DZY-42',
    sireId: 's1',
    damId: 'd1',
  });
  return generateShareablePedigreeCardHtml(
    subject,
    [sire, dam, subject],
    profiles,
    settings,
    generations as 3 | 4 | 5 | 6 | 7 | 8
  );
}

describe('ruled drawing depth for documents', () => {
  it('stops a QR code at three generations', () => {
    expect(PEDIGREE_QR_GENERATIONS).toBe(3);
  });

  it('draws a document at four generations', () => {
    expect(PEDIGREE_DOCUMENT_FLOOR_GENERATIONS).toBe(4);
    expect(PEDIGREE_DOCUMENT_TARGET_GENERATIONS).toBe(8);

    const resolved = resolveDocumentPedigreeDepth(4);
    expect(resolved.depth).toBe(4);
    expect(resolved.stopNote).toBe('');

    const html = card(4);
    expect(html).toContain('This document holds 4 generations.');
    expect(html).not.toContain('Drawing stopped at generation');
  });

  it('draws a document at three only when the keeper asks, and states the cut', () => {
    const resolved = resolveDocumentPedigreeDepth(3);
    expect(resolved.depth).toBe(3);
    expect(resolved.stopNote).toContain('Drawing stopped at generation 3');

    const html = card(3);
    expect(html).toContain('This document holds 3 generations.');
    expect(html).toContain('Drawing stopped at generation 3');

    // A depth below the floor that the keeper did not ask for becomes four, not three.
    expect(resolveDocumentPedigreeDepth(2).depth).toBe(4);
  });

  it('never silently draws a document fewer generations than it was asked for', () => {
    const html = generateBlankPedigreeHtml(settings, { generations: 8 }, profiles[0]);
    expect(html).toContain('6th Gen (Gen 6)');
    expect(html).not.toContain('7th Gen (Gen 7)');
    expect(html).toContain('Drawing stopped at generation 6');

    const resolved = resolveDocumentPedigreeDepth(8);
    expect(resolved.depth).toBe(8);
    expect(resolved.stopNote).toBe('');
  });
});

describe('the blank write-in form, the one document at three', () => {
  it('draws three generations and says so plainly, not as a stop', () => {
    expect(PEDIGREE_BLANK_WRITE_IN_GENERATIONS).toBe(3);

    const resolved = resolveBlankWriteInPedigreeDepth(3);
    expect(resolved.depth).toBe(3);
    expect(resolved.stopNote).toBe('');

    const html = generateBlankPedigreeHtml(settings, { generations: 3 }, profiles[0]);
    expect(html).toContain('Great-Grandparents (Gen 3)');
    expect(html).not.toContain('4th Gen (Gen 4)');
    expect(html).toContain('This document holds 3 generations.');
    expect(html).not.toContain('Drawing stopped at generation');

    // No depth at all still means three, not the document floor of four.
    const defaulted = generateBlankPedigreeHtml(settings, undefined, profiles[0]);
    expect(defaulted).toContain('This document holds 3 generations.');
  });

  it('answers a request for three in the blank .HTM and the blank PDF', () => {
    const html = generateBlankPedigreeHtml(settings, { generations: 3 }, profiles[0]);
    expect(html).toContain('This document holds 3 generations.');

    const pdf = latin1(
      buildBlankPedigreePdfBytes({
        settings,
        speciesProfile: profiles[0],
        options: { generations: 3 },
      })
    );
    expect(pdf).toContain('Great-Grandparents');
    expect(pdf).toContain('This document holds 3 generations.');
    expect(pdf).not.toContain('Drawing stopped at generation');
  });

  it('still draws four, five and six when the keeper asks for them', () => {
    for (const depth of [4, 5, 6] as const) {
      const html = generateBlankPedigreeHtml(settings, { generations: depth }, profiles[0]);
      expect(html).toContain(`This document holds ${depth} generations.`);
      expect(html).not.toContain('Drawing stopped at generation');
    }
  });
});
