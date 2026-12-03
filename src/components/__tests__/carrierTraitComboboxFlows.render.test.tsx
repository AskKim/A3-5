// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Carrier trait combobox: the searchable multi-select's listbox, keyboard navigation (arrow wrap,
 * Home/End, the disabled-trait skip), free-text entry through Enter and the custom option, the
 * duplicate and disabled guards, the clear actions and the count/tone the breeder reads.
 */

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CarrierTraitCombobox } from '../CarrierTraitCombobox';

afterEach(() => {
  cleanup();
});

interface RenderOptions {
  selected?: string[];
  suggestions?: string[];
  disabledTraits?: string[];
  disabledReason?: string;
  tone?: 'confirmed' | 'suspected' | 'cleared';
  helperText?: string;
  placeholder?: string;
}

function renderCombobox(options: RenderOptions = {}) {
  const onChange = vi.fn();
  const view = render(
    <CarrierTraitCombobox
      label="Suspected Carrier Of"
      helperText={options.helperText}
      selected={options.selected ?? []}
      suggestions={options.suggestions ?? ['ELB', 'CVM', 'FGF5']}
      disabledTraits={options.disabledTraits}
      disabledReason={options.disabledReason}
      tone={options.tone}
      placeholder={options.placeholder}
      onChange={onChange}
    />
  );
  const input = screen.getByRole('combobox') as HTMLInputElement;
  return { onChange, input, view };
}

function optionNames(): string[] {
  return screen.queryAllByRole('option').map((option) => option.textContent ?? '');
}

describe('CarrierTraitCombobox — listbox, keyboard and free-text entry', () => {
  it('renders the label, helper text and placeholder with nothing selected', () => {
    renderCombobox({ helperText: 'Suspected carriers are disclosed on the sale listing.' });
    expect(screen.getByText('Suspected Carrier Of')).toBeTruthy();
    expect(screen.getByText('Suspected carriers are disclosed on the sale listing.')).toBeTruthy();
    expect((screen.getByRole('combobox') as HTMLInputElement).placeholder).toBe(
      'Type to search or add custom genetic trait...'
    );
    expect(screen.queryByText(/selected$/)).toBeNull();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens the listbox on focus with every suggestion and the expanded/controls wiring', () => {
    const { input } = renderCombobox();
    fireEvent.focus(input);
    const listbox = screen.getByRole('listbox');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-controls')).toBe(listbox.id);
    expect(listbox.getAttribute('aria-multiselectable')).toBe('true');
    expect(optionNames()).toEqual(['ELB', 'CVM', 'FGF5']);
  });

  it('shows the selected chips and count, and removes one through its own button', () => {
    const { onChange } = renderCombobox({ selected: ['ELB', 'CVM'], tone: 'confirmed' });
    expect(screen.getByText('2 selected')).toBeTruthy();
    expect(screen.getByText('ELB')).toBeTruthy();
    expect(screen.getByText('CVM')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Remove ELB from Suspected Carrier Of' }));
    expect(onChange).toHaveBeenCalledWith(['CVM']);
  });

  it('selects a suggestion on click and clears it again on the next click', () => {
    const { onChange } = renderCombobox({ suggestions: ['ELB', 'CVM'] });
    fireEvent.focus(screen.getByRole('combobox'));

    fireEvent.click(screen.getByRole('option', { name: /^ELB$/ }));
    expect(onChange).toHaveBeenLastCalledWith(['ELB']);

    cleanup();
    const second = renderCombobox({ selected: ['ELB'], suggestions: ['ELB', 'CVM'] });
    fireEvent.focus(second.input);
    const selectedOption = screen.getByRole('option', { name: /^ELB$/ });
    expect(selectedOption.getAttribute('aria-selected')).toBe('true');
    fireEvent.click(selectedOption);
    expect(second.onChange).toHaveBeenLastCalledWith([]);
  });

  it('normalises a typed trait (trim and collapse) when added with Enter', () => {
    const { onChange, input } = renderCombobox();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '  New   trait  ' } });
    expect(screen.getByRole('option', { name: /Add custom trait/ })).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['New trait']);
    expect(input.value).toBe('');
  });

  it('adds the custom entry by clicking its own option row', () => {
    const { onChange, input } = renderCombobox();
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'Silver' } });

    fireEvent.click(screen.getByRole('option', { name: /Add custom trait/ }));
    expect(onChange).toHaveBeenLastCalledWith(['Silver']);
  });

  it('matches an existing preset exactly instead of creating a duplicate custom trait', () => {
    const { onChange, input } = renderCombobox({ suggestions: ['ELB', 'CVM'] });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'elb' } });

    expect(screen.queryByRole('option', { name: /Add custom trait/ })).toBeNull();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['ELB']);
  });

  it('never adds a disabled trait, whether typed or picked', () => {
    const { onChange, input } = renderCombobox({
      disabledTraits: ['CVM'],
      disabledReason: 'Recorded on the sire',
    });
    fireEvent.focus(input);

    const disabledOption = screen.getByRole('option', { name: /CVM/ }) as HTMLButtonElement;
    expect(disabledOption.disabled).toBe(true);
    expect(screen.getByText('Recorded on the sire')).toBeTruthy();
    fireEvent.click(disabledOption);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: 'cvm' } });
    expect(screen.queryByRole('option', { name: /Add custom trait/ })).toBeNull();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not add a trait that is already selected', () => {
    const { onChange, input } = renderCombobox({ selected: ['ELB'], suggestions: ['ELB'] });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'ELB' } });

    expect(screen.queryByRole('option', { name: /Add custom trait/ })).toBeNull();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('merges suggestions with selected values without showing a duplicate option', () => {
    renderCombobox({ selected: ['elb'], suggestions: ['ELB', 'CVM'] });
    fireEvent.focus(screen.getByRole('combobox'));
    const elbOptions = screen
      .queryAllByRole('option')
      .filter((option) => (option.textContent ?? '').trim() === 'ELB');
    expect(elbOptions).toHaveLength(1);
  });

  it('filters the list case-insensitively by substring', () => {
    const { input } = renderCombobox({ suggestions: ['ELB', 'CVM', 'FGF5'] });
    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'fg' } });

    expect(optionNames().join(' ')).toContain('FGF5');
    expect(screen.queryByRole('option', { name: /^ELB$/ })).toBeNull();
  });

  it('explains an empty suggestion list instead of rendering an empty box', () => {
    const { input } = renderCombobox({ suggestions: [] });
    fireEvent.focus(input);
    expect(
      screen.getByText('No matching presets. Keep typing to add a custom entry.')
    ).toBeTruthy();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('highlights the first option with ArrowDown and selects it with Enter', () => {
    const { onChange, input } = renderCombobox({ suggestions: ['ELB', 'CVM'] });
    fireEvent.focus(input);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    const activeId = input.getAttribute('aria-activedescendant');
    expect(activeId).toBeTruthy();
    expect(document.getElementById(activeId as string)?.textContent?.trim()).toBe('ELB');

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(['ELB']);
  });

  it('opens the list from a closed input when an arrow is pressed', () => {
    const { input } = renderCombobox({ suggestions: ['ELB', 'CVM'] });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('skips a disabled option when stepping with the arrow keys', () => {
    const { input } = renderCombobox({
      suggestions: ['ELB', 'CVM', 'FGF5'],
      disabledTraits: ['ELB', 'CVM'],
      disabledReason: 'Sire carries it',
    });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowDown' });

    const activeId = input.getAttribute('aria-activedescendant');
    expect(document.getElementById(activeId as string)?.textContent?.trim()).toContain('FGF5');
  });

  it('wraps backwards from no highlight to the last enabled option', () => {
    const { input } = renderCombobox({ suggestions: ['ELB', 'CVM', 'FGF5'] });
    fireEvent.focus(input);
    fireEvent.keyDown(input, { key: 'ArrowUp' });

    const activeId = input.getAttribute('aria-activedescendant');
    expect(document.getElementById(activeId as string)?.textContent?.trim()).toBe('FGF5');
  });

  it('jumps with Home and End to the first and last enabled options', () => {
    const { input } = renderCombobox({ suggestions: ['ELB', 'CVM', 'FGF5'] });
    fireEvent.focus(input);

    fireEvent.keyDown(input, { key: 'Home' });
    expect(document.getElementById(input.getAttribute('aria-activedescendant') as string)?.textContent)
      .toContain('ELB');

    fireEvent.keyDown(input, { key: 'End' });
    expect(document.getElementById(input.getAttribute('aria-activedescendant') as string)?.textContent)
      .toContain('FGF5');
  });

  it('closes the listbox on Escape without changing the selection', () => {
    const { onChange, input } = renderCombobox();
    fireEvent.focus(input);
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('toggles through the chevron button and refocuses the input when opening', () => {
    const { input } = renderCombobox();
    fireEvent.click(screen.getByRole('button', { name: 'Open Suspected Carrier Of options' }));
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(document.activeElement).toBe(input);

    fireEvent.click(screen.getByRole('button', { name: 'Close Suspected Carrier Of options' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes when focus leaves the combobox but not when it moves between its own controls', () => {
    const { input } = renderCombobox();
    fireEvent.focus(input);
    const option = screen.getByRole('option', { name: /^ELB$/ });

    fireEvent.blur(input, { relatedTarget: option });
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.blur(option, { relatedTarget: document.body });
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('renders the selected chips for each tone', () => {
    for (const tone of ['confirmed', 'suspected', 'cleared'] as const) {
      cleanup();
      renderCombobox({ selected: ['ELB'], tone });
      expect(screen.getByText('ELB')).toBeTruthy();
      expect(screen.getByText('1 selected')).toBeTruthy();
    }
  });
});
