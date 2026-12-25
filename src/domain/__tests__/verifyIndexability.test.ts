import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { landingCopyProblems, verifyIndexability } from '../../../scripts/verify-indexability';

const scratchDirs: string[] = [];

function makeDist(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'idx-probe-'));
  scratchDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of scratchDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('verify-indexability', () => {
  it('fails closed on an empty dist directory', () => {
    const dir = makeDist();
    const result = verifyIndexability(dir, '/');
    expect(result.problems).toContain('sitemap.xml is missing from dist/.');
    expect(result.problems).toContain('index.html: page is missing from dist/.');
    expect(result.problems).toContain('404.html is missing from dist/.');
    expect(result.problems).toContain('sw.js is missing from dist/.');
    expect(result.problems).toContain(
      'assets/prompts-manifest.json is missing — the Prompts screen has no corpus.'
    );
  });

  it('accepts an authored landing introduction that matches LANDING_PAGE_COPY', () => {
    const root = makeDist();
    fs.writeFileSync(
      path.join(root, 'index.html'),
      [
        '<!-- PRERENDER_INTRO_START -->',
        '<h1>The Free Pedigree Project</h1>',
        '<p>',
        '  A free, open-source livestock registry and pedigree generator that runs entirely on your',
        '  own device. Keep herd records, breeding dates, tasks and printed pedigrees for rabbits,',
        '  goats, sheep, swine and cattle in local storage &mdash; no account and no cloud.',
        '</p>',
        '<p>It calculates Wright coefficients of inbreeding across three to six generations, predicts coat color genetics, cascades care tasks from breeding dates, and prints pedigree certificates and cage cards.</p>',
        '<p>The app installs as a PWA, works offline after the first visit, and keeps every record in local storage on your device.</p>',
        '<!-- PRERENDER_INTRO_END -->',
      ].join('\n')
    );
    expect(landingCopyProblems(root)).toEqual([]);
  });

  it('flags a landing introduction that drifted from LANDING_PAGE_COPY', () => {
    const root = makeDist();
    fs.writeFileSync(
      path.join(root, 'index.html'),
      [
        '<!-- PRERENDER_INTRO_START -->',
        '<h1>The Free Pedigree Project</h1>',
        '<p>A free, open-source livestock registry and pedigree generator that runs entirely on your own device. Keep herd records, breeding dates, tasks and printed pedigrees for rabbits, goats, sheep, swine and cattle in local storage &mdash; no account and no cloud.</p>',
        '<p>A second paragraph the build would overwrite.</p>',
        '<!-- PRERENDER_INTRO_END -->',
      ].join('\n')
    );
    const problems = landingCopyProblems(root);
    expect(problems.some((problem) => problem.includes('LANDING_PAGE_COPY has 3'))).toBe(true);
  });

  it('flags missing intro markers, short copy, invalid JSON-LD, and stray IndexNow keys', () => {
    const dir = makeDist();
    fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'sitemap.xml'), '<urlset></urlset>');
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      [
        '<!doctype html><html><head>',
        '<title>Test</title>',
        '<link rel="canonical" href="https://example.com/">',
        '<script type="application/ld+json">{bad json</script>',
        '</head><body>',
        '<!-- PRERENDER_INTRO_START --><p>Too short</p><!-- PRERENDER_INTRO_END -->',
        '</body></html>',
      ].join('')
    );
    fs.writeFileSync(path.join(dir, '404.html'), '<html><head></head><body>404</body></html>');
    fs.writeFileSync(path.join(dir, 'sw.js'), 'self.__WB_MANIFEST');
    fs.writeFileSync(path.join(dir, 'assets/prompts-manifest.json'), '{}');
    fs.writeFileSync(path.join(dir, 'deadbeefcafe1234.txt'), 'deadbeefcafe1234');

    const { problems } = verifyIndexability(dir, '/');
    expect(problems.some((p) => p.includes('index.html: a JSON-LD block does not parse'))).toBe(true);
    expect(problems.some((p) => p.includes('index.html: the prerendered page has'))).toBe(true);
    expect(problems.some((p) => p.includes('404.html') && p.includes('noindex'))).toBe(true);
    expect(problems.some((p) => p.includes('an IndexNow key file exists with no secret set'))).toBe(
      true
    );
  });

  it('flags a non-page artifact above 50 KB that robots.txt does not block', () => {
    const dir = makeDist();
    fs.writeFileSync(path.join(dir, 'big-pack.json'), 'x'.repeat(60 * 1024));
    fs.writeFileSync(path.join(dir, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /assets/prompts-manifest.json\n');
    const { problems } = verifyIndexability(dir, '/');
    expect(
      problems.some(
        (problem) => problem.includes('big-pack.json') && problem.includes('not blocked in every robots.txt')
      )
    ).toBe(true);
  });

  it('accepts a large non-page artifact blocked in every robots group', () => {
    const dir = makeDist();
    fs.writeFileSync(path.join(dir, 'big-pack.json'), 'x'.repeat(60 * 1024));
    fs.writeFileSync(
      path.join(dir, 'robots.txt'),
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /big-pack.json',
        '',
        'User-agent: GPTBot',
        'Allow: /',
        'Disallow: /big-pack.json',
      ].join('\n')
    );
    const { problems } = verifyIndexability(dir, '/');
    expect(problems.some((problem) => problem.includes('big-pack.json'))).toBe(false);
  });

  it('flags a 404 page without a phone viewport meta', () => {
    const dir = makeDist();
    fs.writeFileSync(
      path.join(dir, '404.html'),
      '<html><head><meta name="robots" content="noindex"></head><body>404</body></html>'
    );
    const { problems } = verifyIndexability(dir, '/');
    expect(problems).toContain('404.html: no viewport meta, so a phone lays it out at 980 px.');
  });

  it('accepts a 404 page with a phone viewport meta', () => {
    const dir = makeDist();
    fs.writeFileSync(
      path.join(dir, '404.html'),
      '<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>404</body></html>'
    );
    const { problems } = verifyIndexability(dir, '/');
    expect(problems.some((p) => p.startsWith('404.html: no viewport meta'))).toBe(false);
  });
});
