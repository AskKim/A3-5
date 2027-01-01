// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeciesMemoScreen } from '../SpeciesMemoScreen';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const species = makeSpeciesProfile('Rabbit');

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('TAB-CLOSE-SAVE-TEST-GAP-1 tab-close save path', () => {
  it('flushes a pending change once on unmount and does not save a clean screen', () => {
    const onSaveMemo = vi.fn();
    const { unmount } = render(
      <SpeciesMemoScreen
        speciesProfile={species}
        onSaveMemo={onSaveMemo}
        onBackToHub={vi.fn()}
      />
    );
    const notes = screen.getByLabelText('Rabbit Memo Pad') as HTMLTextAreaElement;
    fireEvent.change(notes, { target: { value: 'Pending note' } });

    unmount();
    expect(onSaveMemo).toHaveBeenCalledTimes(1);
    expect(onSaveMemo).toHaveBeenCalledWith(species.id, 'Pending note', { silent: true });

    const onSaveMemo2 = vi.fn();
    const view2 = render(
      <SpeciesMemoScreen
        speciesProfile={{ ...species, memoText: 'Clean' }}
        onSaveMemo={onSaveMemo2}
        onBackToHub={vi.fn()}
      />
    );
    view2.unmount();
    expect(onSaveMemo2).not.toHaveBeenCalled();
  });
});
