// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The profile and the editor show an animal's genotype through this renderer, so the suite checks
 * what the owner reads: each allele keeps its provenance colour and its short label, a pair shows
 * both slots, an unverified slot stays plain, and the legend explains the colours only when asked.
 */

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ColoredGenotypeDisplay, AlleleProvenanceLegend } from '../ColoredGenotypeDisplay';
import {
  AnimalAlleleProvenanceResult,
} from '../../domain/genetics/alleleInference';


afterEach(cleanup);

function provenance(
  loci: Array<{
    locus: string;
    locusName: string;
    a1: [string, 'sire' | 'dam' | 'offspring' | 'manual' | 'unknown', string, boolean?];
    a2: [string, 'sire' | 'dam' | 'offspring' | 'manual' | 'unknown', string, boolean?];
  }>,
  overrides: Partial<AnimalAlleleProvenanceResult> = {}
): AnimalAlleleProvenanceResult {
  return {
    speciesName: 'Rabbit',
    isCustomSpeciesFallback: false,
    rawFallback: '',
    loci: loci.map((row) => ({
      locus: row.locus,
      locusName: row.locusName,
      allele1: {
        allele: row.a1[0],
        source: row.a1[1],
        detail: row.a1[2],
        isInferredUncommitted: row.a1[3] ?? false,
      },
      allele2: {
        allele: row.a2[0],
        source: row.a2[1],
        detail: row.a2[2],
        isInferredUncommitted: row.a2[3] ?? false,
      },
    })),
    counts: { sire: 0, dam: 0, offspring: 0, manual: 0, unknown: 0 },
    hasAnyProvenance: true,
    ...overrides,
  };
}

describe('ColoredGenotypeDisplay', () => {
  it('keeps a homozygous pair readable with one span per allele and the provenance colour of each parent', () => {
    render(
      <ColoredGenotypeDisplay
        provenance={provenance([
          {
            locus: 'B',
            locusName: 'Band',
            a1: ['B', 'sire', "Inherited from Sire (Buck)"],
            a2: ['B', 'sire', "Inherited from Sire (Buck)"],
          },
        ])}
      />
    );

    const spans = screen.getByLabelText(/Genotype with allele provenance/).querySelectorAll('[data-provenance]');
    expect(spans).toHaveLength(2);
    expect(Array.from(spans).map((span) => span.textContent)).toEqual(['B', 'B']);
    for (const span of Array.from(spans)) {
      expect(span.getAttribute('data-provenance')).toBe('sire');
      expect(span.className).toContain('text-[var(--workspace-slate)]');
      expect(span.className).not.toContain('italic');
    }
  });

  it('shows a heterozygous pair with each slot its own colour and tooltip', () => {
    render(
      <ColoredGenotypeDisplay
        provenance={provenance([
          {
            locus: 'E',
            locusName: 'Extension',
            a1: ['E', 'manual', 'Manually recorded allele'],
            a2: ['e', 'dam', 'Inherited from Dam (Doe)'],
          },
        ])}
      />
    );

    const spans = Array.from(
      screen.getByLabelText(/Genotype with allele provenance/).querySelectorAll('[data-provenance]')
    );
    expect(spans.map((span) => span.textContent)).toEqual(['E', 'e']);
    expect(spans[0].className).toContain('text-[var(--workspace-ink)]');
    expect(spans[1].className).toContain('text-[var(--workspace-terracotta)]');
    expect(spans[1].getAttribute('title')).toBe('Extension (E): e — Inherited from Dam (Doe)');
  });

  it('leaves an unverified slot plain and names it in the summary', () => {
    const { container } = render(
      <ColoredGenotypeDisplay
        provenance={provenance([
          {
            locus: 'D',
            locusName: 'Dilution',
            a1: ['d', 'unknown', 'Unverified allele slot (_)'],
            a2: ['_', 'unknown', 'Unverified allele slot (_)'],
          },
        ])}
      />
    );

    const spans = Array.from(container.querySelectorAll('[data-provenance]'));
    expect(spans.map((span) => span.textContent)).toEqual(['d', '_']);
    expect(spans[1].className).toContain('text-[var(--workspace-muted)]');
    expect(screen.getByLabelText(/Genotype with allele provenance/).getAttribute('aria-label')).toContain(
      'D: d (Unverified (_))'
    );
    expect(screen.getByLabelText(/Genotype with allele provenance/).getAttribute('aria-label')).toContain(
      'Unverified (_)'
    );
  });

  it('marks an uncommitted inference italic and says so in the tooltip', () => {
    render(
      <ColoredGenotypeDisplay
        provenance={provenance([
          {
            locus: 'A',
            locusName: 'Agouti',
            a1: ['A', 'offspring', 'Inferred from son Kit (AY)', true],
            a2: ['a', 'manual', 'Manually recorded allele'],
          },
        ])}
      />
    );

    const first = document.querySelector('[data-provenance="offspring"]');
    expect(first?.className).toContain('italic');
    expect(first?.getAttribute('title')).toContain('(uncommitted inference)');
    expect(first?.className).toContain('underline');
  });

  it('renders a custom-species fallback as plain text instead of invented colours', () => {
    const { container } = render(
      <ColoredGenotypeDisplay
        provenance={provenance([], { isCustomSpeciesFallback: true, rawFallback: 'B/C Dd Ee' })}
      />
    );

    expect(container.textContent).toBe('B/C Dd Ee');
    expect(container.querySelector('[data-provenance]')).toBeNull();
  });

  it('renders the fallback text when there is nothing to colour, and nothing at all when both are empty', () => {
    const { container: withText } = render(
      <ColoredGenotypeDisplay provenance={null} fallbackText="not tested" />
    );
    expect(withText.textContent).toBe('not tested');

    const { container: empty } = render(<ColoredGenotypeDisplay provenance={null} />);
    expect(empty.textContent).toBe('');
  });

  it('shows the legend only when asked and still names every provenance', () => {
    const display = provenance([
      {
        locus: 'B',
        locusName: 'Band',
        a1: ['B', 'sire', 'Inherited from Sire (Buck)'],
        a2: ['b', 'dam', 'Inherited from Dam (Doe)'],
      },
    ]);
    const { container: plain } = render(<ColoredGenotypeDisplay provenance={display} />);
    expect(plain.querySelector('[aria-label="Allele provenance color key"]')).toBeNull();

    render(<ColoredGenotypeDisplay provenance={display} showLegend />);
    expect(screen.getByLabelText('Allele provenance color key')).toBeTruthy();
    expect(screen.getByText('Sire')).toBeTruthy();
    expect(screen.getByText('Dam')).toBeTruthy();
    expect(screen.getByText('Offspring')).toBeTruthy();
    expect(screen.getByText('Manual')).toBeTruthy();
  });

  it('renders a compact legend with the smaller type size', () => {
    const { container } = render(<AlleleProvenanceLegend compact className="extra" />);

    const legend = container.querySelector('[aria-label="Allele provenance color key"]');
    expect(legend?.className).toContain('text-[10px]');
    expect(legend?.className).toContain('extra');
    expect(container.textContent).toContain('Alleles:');
  });
});
