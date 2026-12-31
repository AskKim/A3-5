// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { LinebreedingMap } from '../LinebreedingMap';
import { buildPedigreeSlots } from '../../domain/pedigreeCalculator';
import { makeAnimal } from '../../domain/__tests__/testFixtures';
import {
  clearSandboxModuleOverrides,
  resetSandboxModuleOverridesCache,
  setSandboxModuleOverride,
} from '../../app/moduleHiderIds';

function makeHerd() {
  const grandsire = makeAnimal('gs', { name: 'Founder Buck', sex: 'Male' });
  const paternalGranddam = makeAnimal('pgd', { name: 'Pat Granddam', sex: 'Female' });
  const maternalGranddam = makeAnimal('mgd', { name: 'Mat Granddam', sex: 'Female' });
  const sire = makeAnimal('s1', {
    name: 'Sire One',
    sex: 'Male',
    sireId: 'gs',
    damId: 'pgd',
  });
  const dam = makeAnimal('d1', {
    name: 'Dam One',
    sex: 'Female',
    sireId: 'gs',
    damId: 'mgd',
  });
  const subject = makeAnimal('sub', {
    name: 'Subject One',
    sex: 'Female',
    sireId: 's1',
    damId: 'd1',
  });
  return [grandsire, paternalGranddam, maternalGranddam, sire, dam, subject];
}

function Harness({ slots, coords }: { slots: ReturnType<typeof buildPedigreeSlots>; coords: Map<string, any> }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  return (
    <div>
      <div ref={stageRef} data-testid="stage" />
      <LinebreedingMap
        slots={slots}
        nodeCoords={coords}
        stageRef={stageRef}
        cardWidth={120}
        cardHeight={60}
      />
    </div>
  );
}

function makeCoords(slots: ReturnType<typeof buildPedigreeSlots>) {
  const coords = new Map<string, any>();
  for (const slot of slots) {
    coords.set(`${slot.generation}:${slot.slotIndex}`, {
      x: 20 + slot.slotIndex * 140,
      y: 20 + slot.generation * 90,
      slot,
    });
  }
  return coords;
}

afterEach(() => {
  cleanup();
  clearSandboxModuleOverrides();
  resetSandboxModuleOverridesCache();
});

describe('LinebreedingMap', () => {
  it('renders nothing while the module is hidden, and the rootless map renders no controls', () => {
    const herd = makeHerd();
    const slots = buildPedigreeSlots(herd[5], new Map(herd.map((a) => [a.id, a])), 3);
    const { container } = render(<Harness slots={slots} coords={makeCoords(slots)} />);
    expect(container.querySelector('[data-linebreeding-bar]')).toBeNull();

    setSandboxModuleOverride('linebreeding-map', 'active');
    const { container: empty } = render(<Harness slots={[]} coords={new Map()} />);
    expect(empty.querySelector('[data-linebreeding-bar]')).toBeNull();
  });

  it('shows repeated-ancestor badges, highlights one ancestor, and clears on Escape or toggle', () => {
    setSandboxModuleOverride('linebreeding-map', 'active');
    const herd = makeHerd();
    const slots = buildPedigreeSlots(herd[5], new Map(herd.map((a) => [a.id, a])), 3);
    const coords = makeCoords(slots);
    const { container } = render(<Harness slots={slots} coords={coords} />);

    expect(screen.getByRole('region', { name: 'Linebreeding Map controls' })).toBeTruthy();
    expect(screen.getByText(/repeated/)).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Repeated ancestors legend' })).toBeTruthy();
    expect(screen.getAllByText('Founder Buck').length).toBeGreaterThan(0);

    const badgeButtons = screen.getAllByRole('button', {
      name: /Highlight repeated ancestor Founder Buck/,
    });
    expect(badgeButtons.length).toBeGreaterThan(0);
    fireEvent.click(badgeButtons[0]);
    expect(screen.getByRole('status').textContent).toContain('Highlighted');
    expect(screen.getByRole('button', { name: 'Clear highlight' })).toBeTruthy();
    expect(container.querySelector('[data-linebreeding-overlay]')).toBeTruthy();
    expect(container.querySelectorAll('path').length).toBeGreaterThan(0);

    const legend = screen.getByRole('button', {
      name: /Founder Buck.*1× Sire · 1× Dam/,
    });
    expect(legend.getAttribute('aria-pressed')).toBe('true');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('status').textContent).toBe('Highlight cleared.');
    expect(screen.queryByRole('button', { name: 'Clear highlight' })).toBeNull();

    fireEvent.click(legend);
    expect(screen.getByRole('button', { name: 'Clear highlight' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear highlight' }));
    expect(screen.getByRole('status').textContent).toBe('Highlight cleared.');

    fireEvent.click(badgeButtons[0]);
    fireEvent.click(badgeButtons[0]);
    expect(screen.getByRole('status').textContent).toBe('Highlight cleared.');
  });

  it('toggles the map off and back on, and reports when there are no repeated ancestors', () => {
    setSandboxModuleOverride('linebreeding-map', 'active');
    const herd = makeHerd();
    const slots = buildPedigreeSlots(herd[5], new Map(herd.map((a) => [a.id, a])), 3);
    const { container } = render(<Harness slots={slots} coords={makeCoords(slots)} />);
    const toggle = screen.getByRole('button', { name: 'Linebreeding Map' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('status').textContent).toBe('Linebreeding map hidden.');
    expect(container.querySelector('[data-linebreeding-overlay]')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe('');
    expect(container.querySelector('[data-linebreeding-overlay]')).toBeTruthy();

    cleanup();
    const plain = [
      makeAnimal('p1', { name: 'Plain One', sex: 'Female' }),
      makeAnimal('p2', { name: 'Plain Two', sex: 'Male' }),
    ];
    const plainSlots = buildPedigreeSlots(plain[0], new Map(plain.map((a) => [a.id, a])), 3);
    render(<Harness slots={plainSlots} coords={makeCoords(plainSlots)} />);
    expect(screen.getByText(/No repeated ancestors in this/)).toBeTruthy();
  });
});
