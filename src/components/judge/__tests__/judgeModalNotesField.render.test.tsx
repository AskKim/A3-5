// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { JudgeModalNotesField } from '../JudgeModalNotesField';

describe('JudgeModalNotesField', () => {
  it('renders the Notes label, value and wired change handler', () => {
    const onChange = vi.fn();
    render(
      <JudgeModalNotesField
        id="judge-club-cNotes"
        value="Bring rosettes"
        onChange={onChange}
      />
    );

    const field = screen.getByLabelText('Notes') as HTMLTextAreaElement;
    expect(field.id).toBe('judge-club-cNotes');
    expect(field.value).toBe('Bring rosettes');
    expect(field.getAttribute('rows')).toBe('2');

    fireEvent.change(field, { target: { value: 'Bring ribbons' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target).toBe(field);
  });
});
