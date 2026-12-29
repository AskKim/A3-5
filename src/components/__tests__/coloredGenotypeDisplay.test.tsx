// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Allele provenance display: colored alleles, legend, fallback text, empty states, and aria summary.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AlleleProvenanceLegend,
  ColoredGenotypeDisplay,
} from '../ColoredGenotypeDisplay';
import type {
  AnimalAlleleProvenanceResult,
  AnnotatedAllele,
} from '../../domain/genetics/alleleInference';

type LocusAllelePair = {
  locus: string;
  locusName: string;
  allele1: AnnotatedAllele;
  allele2: AnnotatedAllele;
};

function allele(value: string, source: AnnotatedAllele['source'], inferred = false): AnnotatedAllele {
  return {
    allele: value,
    source,
    detail: 'test detail',
    isInferredUncommitted: inferred,
  } as unknown as AnnotatedAllele;
}

function pair(locus: string, locusName: string, a: AnnotatedAllele, b: AnnotatedAllele): LocusAllelePair {
  return { locus, locusName, allele1: a, allele2: b } as unknown as LocusAllelePair;
}

function provenance(loci: LocusAllelePair[], extra: Partial<AnimalAlleleProvenanceResult> = {}): AnimalAlleleProvenanceResult {
  return {
    isCustomSpeciesFallback: false,
    loci,
    rawFallback: '',
    ...extra,
  } as unknown as AnimalAlleleProvenanceResult;
}

afterEach(() => cleanup());

describe('AlleleProvenanceLegend', () => {
  it('renders the compact and normal legend with all four source keys', () => {
    const { container, rerender } = render(<AlleleProvenanceLegend />);
    expect(container.textContent).toContain('Alleles:');
    expect(container.textContent).toContain('Sire');
    expect(container.textContent).toContain('Dam');
    expect(container.textContent).toContain('Offspring');
    expect(container.textContent).toContain('Manual');
    expect(container.firstElementChild?.className).toContain('text-[11px]');

    rerender(<AlleleProvenanceLegend compact className="extra-class" />);
    expect(container.firstElementChild?.className).toContain('text-[10px]');
    expect(container.firstElementChild?.className).toContain('extra-class');
  });
});

describe('ColoredGenotypeDisplay', () => {
  it('returns null without text and renders the plain fallback or raw fallback', () => {
    const empty = render(<ColoredGenotypeDisplay provenance={null} />);
    expect(empty.container.textContent).toBe('');

    const fallback = render(<ColoredGenotypeDisplay provenance={null} fallbackText="bb dd" />);
    expect(fallback.container.textContent).toBe('bb dd');

    cleanup();
    const raw = render(
      <ColoredGenotypeDisplay
        provenance={provenance([], { rawFallback: 'raw genotype' })}
        fallbackText="ignored"
      />
    );
    expect(raw.container.textContent).toBe('raw genotype');

    cleanup();
    const custom = render(
      <ColoredGenotypeDisplay
        provenance={provenance([pair('B', 'Black', allele('B', 'sire'), allele('b', 'dam'))], {
          isCustomSpeciesFallback: true,
          rawFallback: 'custom raw',
        })}
      />
    );
    expect(custom.container.textContent).toBe('custom raw');
  });

  it('colors each allele by source and builds the aria summary with and without the legend', () => {
    const loci = [
      pair('B', 'Black', allele('B', 'sire'), allele('b', 'dam', true)),
      pair('D', 'Dilute', allele('D', 'offspring'), allele('_', 'unknown')),
      pair('E', 'Extension', allele('E', 'manual'), allele('e', 'manual')),
    ];
    const { container, rerender } = render(<ColoredGenotypeDisplay provenance={provenance(loci)} />);
    const summary = container.querySelector('[aria-label]')?.getAttribute('aria-label');
    expect(summary).toContain('B: B (From Sire), b (From Dam)');
    expect(summary).toContain('D: D (Inferred from Offspring), _ (Unverified (_))');
    expect(summary).toContain('E: E (Manually Entered), e (Manually Entered)');
    expect(container.querySelectorAll('[data-provenance]')).toHaveLength(6);
    expect(container.querySelector('[data-provenance="dam"]')?.className).toContain('italic');
    expect(container.querySelector('[data-provenance="sire"]')?.getAttribute('title')).toContain(
      'Black (B): B — test detail'
    );
    expect(container.querySelector('[data-provenance="dam"]')?.getAttribute('title')).toContain(
      'uncommitted inference'
    );
    expect(container.textContent).toBe('Bb D_ Ee');

    rerender(<ColoredGenotypeDisplay provenance={provenance(loci)} showLegend compact />);
    expect(screen.getByLabelText('Allele provenance color key')).toBeTruthy();
  });
});
