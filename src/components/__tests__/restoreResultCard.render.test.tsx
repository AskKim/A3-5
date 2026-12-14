// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The restore result card says exactly what the restore said, and says nothing
 * when there is nothing to report.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `RestoreResultCard` takes the summary lines as strings and renders them in the same status block the
 * import panel used for them. These cases hold the contract the move depends on: the words are the
 * lines, in order, unchanged; an empty or absent summary renders nothing; and the block is still
 * announced as a status region.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { RestoreResultCard } from '../hub/RestoreResultCard';

afterEach(cleanup);

describe('RestoreResultCard', () => {
  it('says exactly the lines the restore returned, in order', () => {
    const lines = ['Restored 527 animals.', 'Merged 0 records; 2 conflicts kept both sides.'];
    render(<RestoreResultCard lines={lines} />);
    const status = screen.getByRole('status');
    expect(status.textContent).toBe(lines.join('\n'));
    expect(status.className).toContain('whitespace-pre-line');
  });

  it('renders nothing when a restore has not happened or said nothing', () => {
    const { container, rerender } = render(<RestoreResultCard lines={null} />);
    expect(container.firstChild).toBeNull();
    rerender(<RestoreResultCard lines={[]} />);
    expect(container.firstChild).toBeNull();
  });
});
