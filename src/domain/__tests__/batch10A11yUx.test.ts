/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Batch 10 accessibility/UX pins: readable secondary text, honest invalid
 * entries, draft recovery, safe first focus, announced search results and glove-sized targets.
 * PART 2 — FOR AI / DEVELOPERS: Runtime theme colours (not stylesheet tokens) for every preset,
 * weight-input honesty, the form-draft store, the phone-theme default, and source guards for the
 * focus/live-region/sticky/48px wiring that needs a browser to measure directly.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { computeRelativeLuminance } from '@engine/primitives/themeColor';
import { resolveThemeCssVariables, WARM_THEME_PRESETS } from '../themePalette';
import { getWeightInputError, parseWeightInputToGrams } from '../models/weightInput';
import { buildEmptyFallbackSettings } from '../models/helpers';
import { clearFormDraft, readFormDraft, writeFormDraft } from '../models/helpers';

const read = (file: string) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

function ratio(a: string, b: string): number {
  const [hi, lo] = [computeRelativeLuminance(a), computeRelativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('batch 10 a11y/UX', () => {
  it('runtime muted text clears 4.5:1 on every background, every preset, both modes', () => {
    for (const preset of WARM_THEME_PRESETS) {
      for (const mode of ['light', 'dark'] as const) {
        const vars = resolveThemeCssVariables(mode, preset.colors);
        for (const bg of ['canvas', 'surface', 'subtle', 'sage-tint', 'terracotta-tint', 'slate-tint']) {
          expect(
            ratio(vars['--workspace-muted'], vars[`--workspace-${bg}`]),
            `${preset.id} ${mode} muted on ${bg}`
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    }
  });

  it('contrast gate measures runtime preset colours, not only stylesheet tokens', () => {
    const gate = read('scripts/verify-contrast.ts');
    expect(gate).toContain('WARM_THEME_PRESETS');
    expect(gate).toMatch(/for \(const preset of WARM_THEME_PRESETS\)/);
  });

  it('invalid weight text is an error, never silently zero', () => {
    expect(getWeightInputError('abc', 'lbs_oz')).toMatch(/weight/i);
    expect(getWeightInputError('9..5', 'lbs')).toMatch(/weight/i);
    expect(getWeightInputError('-3', 'kg')).toMatch(/weight/i);
    expect(getWeightInputError('', 'lbs_oz')).toBeNull();
    expect(getWeightInputError('9.5', 'lbs_oz')).toBeNull();
    expect(getWeightInputError('9#5', 'lbs_oz_hash')).toBeNull();
    // Dictation-friendly compound still parses.
    expect(parseWeightInputToGrams('9 lb 5 oz', 'lbs_oz')).toBeGreaterThan(0);
  });

  it('form drafts round-trip, expire and clear', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    writeFormDraft('test', { name: 'Doe' }, storage, 1000);
    expect(readFormDraft('test', storage, 2000)).toEqual({ name: 'Doe' });
    expect(readFormDraft('test', storage, 1000 + 8 * 24 * 3600 * 1000)).toBeNull();
    writeFormDraft('test', { name: 'Doe' }, storage, 1000);
    clearFormDraft('test', storage);
    expect(readFormDraft('test', storage, 2000)).toBeNull();
    store.set('pedigree.formDraft.bad', '{broken');
    expect(readFormDraft('bad', storage, 2000)).toBeNull();
  });

  it('new workspace follows the phone light/dark setting', () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => ({
      matches: query.includes('light'),
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    })) as unknown as typeof globalThis.matchMedia;
    try {
      expect(buildEmptyFallbackSettings().themeMode).toBe('light');
    } finally {
      globalThis.matchMedia = original;
    }
  });

  it('sample guard opens on the safe choice; removal confirmation focuses Cancel', () => {
    expect(read('src/components/herd/HerdOverlays.tsx')).toMatch(/initialFocusRef: keepBothRef/);
    expect(read('src/components/SampleDataNotice.tsx')).toMatch(/confirmCancelRef\.current\?\.focus/);
  });

  it('animal editor blocks an impossible or partial birth date instead of dropping it', () => {
    const editor = read('src/components/AnimalEditorModal.tsx');
    expect(editor).toContain('birthDateError');
    expect(editor).toMatch(/if \(futureBirthError \|\| birthDateError\)/);
  });

  it('draft recovery is wired into animal editor, breeding logger and onboarding', () => {
    expect(read('src/components/AnimalEditorModal.tsx')).toContain('Draft restored');
    expect(read('src/components/breeding/useBreedingBindings.tsx')).toContain('breedingDraftRestored');
    expect(read('src/components/GettingStartedScreen.tsx')).toContain('getting-started');
  });

  it('back from animal detail returns to the herd list (detail history entry)', () => {
    const store = read('src/hooks/useWorkspaceStore.ts');
    expect(store).toContain('pedigreeAnimalDetail');
  });

  it('herd search announces its count and explains non-name matches', () => {
    const list = read('src/components/herd/HerdListCard.tsx');
    expect(list).toMatch(/aria-live="polite"/);
    expect(list).toContain('Matched:');
  });

  it('duplicate breeding control names name the pairing', () => {
    const ledger = read('src/components/breeding/BreedingLedgerSection.tsx');
    expect(ledger).toMatch(/aria-label=\{`Delete breeding record for/);
    expect(ledger).toMatch(/aria-label=\{`Record births \/ counts for/);
  });

  it('weight field summons a decimal keypad except in hash notation', () => {
    expect(read('src/components/WeightUnitSelect.tsx')).toMatch(
      /inputMode=\{unit === 'lbs_oz_hash' \? 'text' : 'decimal'\}/
    );
  });

  it('touch targets get a 48px glove floor', () => {
    const css = read('src/index.css');
    const touch = /@media \(hover: none\) \{([\s\S]*?)\n\}/.exec(css)?.[1] ?? '';
    expect(touch).toContain('min-height: 48px');
    expect(touch).toContain('min-width: 48px');
  });

  it('primary actions stick within reach on breeding, weight and backup', () => {
    expect(read('src/components/breeding/PairingLoggerSection.tsx')).toContain('sticky');
    expect(read('src/components/herd/HerdCareJournal.tsx')).toContain('sticky');
    expect(read('src/components/hub/HubBackupPanel.tsx')).toContain('sticky');
  });

  it('animal detail heading takes focus when the detail opens', () => {
    expect(read('src/components/herd/AnimalProfileView.tsx')).toContain('detailHeadingRef');
  });
});
