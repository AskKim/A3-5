/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The banner shares one slot between real errors and the newer-database warning.
 * These are the rules for who gets it: an error always wins, the warning comes back when the error is
 * gone, and Dismiss clears exactly the text on screen.
 * PART 2 — FOR AI / DEVELOPERS: The matrix behind `resolveBannerMessage` / `resolveBannerDismissal`.
 */

import { describe, expect, it } from 'vitest';
import {
  resolveBannerDismissal,
  resolveBannerMessage,
} from '../workspaceStore/startupSchemaNotice';

const notice = 'This database was written by a newer version of the app.';
const error = 'The vault backup could not be written.';

describe('resolveBannerMessage', () => {
  it('shows a live error ahead of the warning', () => {
    expect(
      resolveBannerMessage({
        errorMessage: error,
        schemaNotice: notice,
        schemaNoticeDismissed: false,
      })
    ).toBe(error);
  });

  it('shows the warning when there is no error', () => {
    expect(
      resolveBannerMessage({ errorMessage: null, schemaNotice: notice, schemaNoticeDismissed: false })
    ).toBe(notice);
  });

  it('brings the warning back after an error is cleared, because the risk has not changed', () => {
    expect(
      resolveBannerMessage({ errorMessage: null, schemaNotice: notice, schemaNoticeDismissed: false })
    ).toBe(notice);
  });

  it('hides a dismissed warning while keeping errors visible', () => {
    expect(
      resolveBannerMessage({ errorMessage: null, schemaNotice: notice, schemaNoticeDismissed: true })
    ).toBeNull();
    expect(
      resolveBannerMessage({ errorMessage: error, schemaNotice: notice, schemaNoticeDismissed: true })
    ).toBe(error);
  });

  it('shows nothing when there is neither an error nor a warning', () => {
    expect(
      resolveBannerMessage({ errorMessage: null, schemaNotice: null, schemaNoticeDismissed: false })
    ).toBeNull();
  });
});

describe('resolveBannerDismissal', () => {
  it('clears the error only when an error is on screen', () => {
    expect(resolveBannerDismissal(true)).toEqual({ clearError: true, dismissSchemaNotice: false });
  });

  it('dismisses the warning only when the warning is what is on screen', () => {
    expect(resolveBannerDismissal(false)).toEqual({ clearError: false, dismissSchemaNotice: true });
  });
});
