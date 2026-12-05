import { describe, expect, it } from 'vitest';
import { findLongFunctionsInSource } from '../../../scripts/count-long-functions';

describe('count-long-functions', () => {
  it('measures brace-matched function spans and ignores braces inside strings/regexes', () => {
    const body = Array.from({ length: 12 }, (_, i) => `  const x${i} = /[{}"']/;`).join('\n');
    const src = `export function big() {\n${body}\n  return 1;\n}\nfunction tiny() { return 0; }\n`;
    const found = findLongFunctionsInSource('src/a.ts', src, 10);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ file: 'src/a.ts', name: 'big', startLine: 1 });
    expect(found[0].lines).toBeGreaterThan(10);
  });
});
