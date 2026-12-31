import { describe, expect, it } from 'vitest';
import { keyboardScrollerProblems } from '../../../scripts/verify-a11y-keyboard';

describe('verify-a11y-keyboard', () => {
  it('accepts a labelled, focusable scroll region', () => {
    const text = [
      '<div',
      '  ref={herdVirtual.scrollContainerRef}',
      '  role="region"',
      '  tabIndex={0}',
      '  aria-label="Rabbit herd list"',
      '>',
    ].join('\n');
    expect(keyboardScrollerProblems([{ file: 'A.tsx', text }])).toEqual([]);
  });

  it('accepts a composite role that owns its own focus', () => {
    const text = [
      '<div',
      '  ref={(node) => virtualWindow.scrollContainerRef(node)}',
      '  role="listbox"',
      '  aria-label="Sire search results"',
      '>',
    ].join('\n');
    expect(keyboardScrollerProblems([{ file: 'B.tsx', text }])).toEqual([]);
  });

  it('fails an unnamed, unreachable scroller and names the line', () => {
    const text = ['<div', '  ref={herdVirtual.scrollContainerRef}', '  className="max-h-[72vh]"', '>'].join(
      '\n'
    );
    expect(keyboardScrollerProblems([{ file: 'C.tsx', text }])).toEqual([
      'C.tsx:1: windowed scroller has no accessible name — add aria-label or aria-labelledby',
      'C.tsx:1: windowed scroller is not keyboard reachable — add tabIndex={0}, or a composite role that owns focus',
    ]);
  });

  it('ignores a hook implementation that only returns the ref', () => {
    const text =
      'const scrollContainerRef = useCallback((node: HTMLDivElement | null) => {}, []);';
    expect(keyboardScrollerProblems([{ file: 'D.ts', text }])).toEqual([]);
  });
});

describe('verify-a11y-keyboard empty input', () => {
  it('fails on an empty source list instead of going green', () => {
    expect(keyboardScrollerProblems([]).length).toBeGreaterThan(0);
  });
});
