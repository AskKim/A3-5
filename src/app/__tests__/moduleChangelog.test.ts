/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a release note cannot advertise a hidden module, and that the fixer
 * removes the line, adds the "not in this build" note, and settles down after one run.
 * PART 2 — FOR AI / DEVELOPERS: Unit coverage for the pure half of `verify:changelog-modules`.
 */
import { describe, expect, it } from 'vitest';
import {
  MODULE_CHANGELOG_COPY,
  analyzeChangelog,
  applyChangelogFixes,
  changelogLineMentionsTerms,
  type HiddenModuleChangelogEntry,
} from '../moduleChangelog';
import { hiddenModuleIdsWithOwners } from '../moduleHiderIds';

const OCR: HiddenModuleChangelogEntry = {
  id: 'ocr-parser',
  label: 'OCR document scanning',
  terms: ['OCR', 'tesseract'],
};

const CHANGELOG = `# Changelog

## v0.1.0-alpha.3 - 2026-12-02

### Added

- Per-species printable exports.
- OCR import for scanned registration papers.

### Improved

- Faster startup.

### Not in this release

- Device-to-device QR exchange is not shipped.

## v0.1.0-alpha.2 - 2026-11-20

### Added

- OCR import for scanned registration papers.
`;

describe('analyzeChangelog', () => {
  it('flags a hidden module advertised in a shipping section', () => {
    const analysis = analyzeChangelog(CHANGELOG, [OCR]);
    expect(analysis.advertised).toHaveLength(1);
    expect(analysis.advertised[0].moduleId).toBe('ocr-parser');
    expect(analysis.advertised[0].line).toContain('OCR import');
  });

  it('ignores an older release that shipped the feature honestly', () => {
    const analysis = analyzeChangelog(CHANGELOG, [OCR]);
    expect(analysis.advertised.some((advert) => advert.lineNumber > 20)).toBe(false);
  });

  it('requires the newest release to say the hidden module is missing', () => {
    expect(analyzeChangelog(CHANGELOG, [OCR]).undeclared).toEqual(['ocr-parser']);
    const declared = CHANGELOG.replace(
      '- Device-to-device QR exchange is not shipped.',
      '- Device-to-device QR exchange is not shipped.\n- OCR document scanning is not in this build (`ocr-parser`).'
    );
    expect(analyzeChangelog(declared, [OCR]).undeclared).toEqual([]);
    expect(analyzeChangelog(declared, [OCR]).advertised).toHaveLength(1);
  });

  it('reports a release with no hidden-note section at all', () => {
    const analysis = analyzeChangelog('# Changelog\n\n## v0.1.0\n\n### Added\n\n- Faster startup.\n', [OCR]);
    expect(analysis.hasHiddenNoteSection).toBe(false);
    expect(analysis.undeclared).toEqual(['ocr-parser']);
  });
});

describe('the Admin cluster copy', () => {
  const cluster = hiddenModuleIdsWithOwners(['admin']);

  it('has words for every id the admin switch takes with it', () => {
    for (const id of cluster) {
      expect(MODULE_CHANGELOG_COPY[id]).toBeDefined();
    }
    expect(MODULE_CHANGELOG_COPY.admin?.terms).toContain('Admin tools');
    expect(MODULE_CHANGELOG_COPY.prompts?.terms).toContain('Prompts Directory');
    expect(MODULE_CHANGELOG_COPY.suggestions?.terms).toContain('Suggestion Backlog');
    expect(MODULE_CHANGELOG_COPY['hider-helper']?.terms).toContain('Hide Module Helper');
    expect(MODULE_CHANGELOG_COPY.workflows?.terms).toContain('Admin workflows');
  });

  it('flags a release note that advertises a child of a hidden admin', () => {
    const entries: HiddenModuleChangelogEntry[] = cluster.map((id) => {
      const copy = MODULE_CHANGELOG_COPY[id];
      return { id, label: copy?.label ?? id, terms: copy?.terms ?? [] };
    });
    const note = [
      '# Changelog',
      '',
      '## v0.1.0-alpha.4 - 2026-12-12',
      '',
      '### Added',
      '',
      '- A Prompts Directory for the owner.',
      '- CI workflow cleanup.',
      '',
    ].join('\n');
    const analysis = analyzeChangelog(note, entries);
    expect(analysis.advertised.map((advert) => advert.moduleId)).toEqual(['prompts']);
  });

  it('does not fire on a generic workflow or admin word', () => {
    const terms = MODULE_CHANGELOG_COPY.workflows?.terms ?? [];
    expect(changelogLineMentionsTerms('- CI workflow cleanup.', terms)).toBe(false);
    expect(changelogLineMentionsTerms('- The Admin workflows page lists every workflow.', terms)).toBe(true);
  });
});

describe('applyChangelogFixes', () => {
  it('removes the advertising bullet, keeps its neighbours and adds the note', () => {
    const fixed = applyChangelogFixes(CHANGELOG, [OCR], [OCR]);
    expect(fixed.text).not.toContain('OCR import for scanned registration papers.\n\n### Improved');
    expect(fixed.text).toContain('- Per-species printable exports.');
    expect(fixed.text).toContain('- Device-to-device QR exchange is not shipped.');
    expect(fixed.text).toContain('`ocr-parser`');
    expect(fixed.removedBullets).toHaveLength(1);
    expect(fixed.notedModules).toEqual(['ocr-parser']);
    expect(fixed.text).not.toContain('\n\n\n');
    expect(analyzeChangelog(fixed.text, [OCR]).advertised).toHaveLength(0);
  });

  it('leaves the historical section alone', () => {
    const fixed = applyChangelogFixes(CHANGELOG, [OCR], [OCR]);
    const history = fixed.text.slice(fixed.text.indexOf('## v0.1.0-alpha.2'));
    expect(history).toContain('OCR import for scanned registration papers.');
  });

  it('is idempotent', () => {
    const once = applyChangelogFixes(CHANGELOG, [OCR], [OCR]);
    const twice = applyChangelogFixes(once.text, [OCR], [OCR]);
    expect(twice.text).toBe(once.text);
    expect(twice.removedBullets).toEqual([]);
    expect(twice.notedModules).toEqual([]);
  });

  it('creates the hidden-note section when the release has none', () => {
    const bare = '# Changelog\n\n## v0.1.0 - 2026-12-02\n\n### Added\n\n- Faster startup.\n';
    const fixed = applyChangelogFixes(bare, [OCR], [OCR]);
    expect(fixed.text).toContain('### Not in this release');
    expect(fixed.text).toContain('`ocr-parser`');
  });

  it('retires the note when the module is active again', () => {
    const fixed = applyChangelogFixes(CHANGELOG, [OCR], [OCR]);
    const active = applyChangelogFixes(fixed.text, [], [OCR]);
    expect(active.text).not.toContain('`ocr-parser`');
  });
});
