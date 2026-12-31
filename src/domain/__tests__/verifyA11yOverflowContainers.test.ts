import { describe, expect, it } from 'vitest';
import { overflowContainerProblems } from '../../../scripts/verify-a11y-keyboard';

const message = (file: string, line: number) =>
  `${file}:${line}: scroll container has no focusable content — add tabIndex={0} and an aria-label, or make a control inside focusable`;

describe('verify-a11y-keyboard overflow containers', () => {
  it('fails a scroll box of plain rows and names the line', () => {
    const text = [
      '<div className="space-y-2">',
      '  <h2>Events</h2>',
      '  <div className="max-h-64 overflow-y-auto">',
      '    {events.map((event) => (',
      '      <p key={event.id}>{event.title}</p>',
      '    ))}',
      '  </div>',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'A.tsx', text }])).toEqual([message('A.tsx', 3)]);
  });

  it('accepts a box that takes focus itself', () => {
    const text = [
      '<div',
      '  role="region"',
      '  tabIndex={0}',
      '  aria-label="Events"',
      '  className="max-h-64 overflow-y-auto"',
      '>',
      '  <p>Only text here.</p>',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'B.tsx', text }])).toEqual([]);
  });

  it('fails a focusable scroll box with no accessible name', () => {
    const text = [
      '<div tabIndex={0} className="max-h-64 overflow-y-auto">',
      '  <p>Only text here.</p>',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'A2.tsx', text }])).toEqual([
      'A2.tsx:1: focusable scroll container has no accessible name — add aria-label or aria-labelledby',
    ]);
  });

  it('accepts a focusable box named by aria-labelledby', () => {
    const text = [
      '<div',
      '  tabIndex={0}',
      '  aria-labelledby="events-heading"',
      '  className="max-h-64 overflow-y-auto"',
      '>',
      '  <p>Only text here.</p>',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'B2.tsx', text }])).toEqual([]);
  });

  it('treats an explicit tabIndex={undefined} as not focusable', () => {
    const text = [
      '<DialogShell tabIndex={undefined} className="kb-sheet-90vh overflow-y-auto">',
      '  <button type="button">Close</button>',
      '</DialogShell>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'B3.tsx', text }])).toEqual([]);
  });

  it('accepts a box holding a focusable control', () => {
    const text = [
      '<div className="overflow-x-auto">',
      '  <table>',
      '    <tbody>',
      '      <tr>',
      '        <td><button type="button">Open</button></td>',
      '      </tr>',
      '    </tbody>',
      '  </table>',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'C.tsx', text }])).toEqual([]);
  });

  it('accepts an empty self-closing box', () => {
    const text = '<div className="overflow-auto" />';
    expect(overflowContainerProblems([{ file: 'D.tsx', text }])).toEqual([]);
  });

  it('skips a box whose child component could render anything', () => {
    const text = [
      '<div className="overflow-auto">',
      '  <SpeciesShowFieldsGrid fields={fields} />',
      '</div>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'E.tsx', text }])).toEqual([]);
  });

  it('only counts focusable content that belongs to the box', () => {
    const text = [
      '<div className="overflow-y-auto">',
      '  <p>Clipped text.</p>',
      '</div>',
      '<button type="button">Outside the box</button>',
    ].join('\n');
    expect(overflowContainerProblems([{ file: 'F.tsx', text }])).toEqual([message('F.tsx', 1)]);
  });
});

describe('verify-a11y-overflow empty input', () => {
  it('fails on an empty source list instead of going green', () => {
    expect(overflowContainerProblems([]).length).toBeGreaterThan(0);
  });
});
