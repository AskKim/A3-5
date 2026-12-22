import { describe, expect, it } from 'vitest';
import {
  TRANSFER_PREVIEW_PARENTS_SENTENCE,
  transferPreviewParentsSentence,
  TRANSFER_PARENTS_SENTENCE,
  transferParentsSentence,
  buildTransferPreviewParentsSentence,
} from '../hub/transferPreviewSentence';

describe('transfer preview parents sentence', () => {
  it('holds the exact keeper sentence', () => {
    expect(TRANSFER_PREVIEW_PARENTS_SENTENCE).toBe(
      "This animal's sire and dam are not in this file. Both parent links will be removed, and the reason is saved in the animal's notes."
    );
  });

  it('reads the same from every alias', () => {
    expect(transferPreviewParentsSentence).toBe(TRANSFER_PREVIEW_PARENTS_SENTENCE);
    expect(TRANSFER_PARENTS_SENTENCE).toBe(TRANSFER_PREVIEW_PARENTS_SENTENCE);
    expect(transferParentsSentence).toBe(TRANSFER_PREVIEW_PARENTS_SENTENCE);
    expect(buildTransferPreviewParentsSentence()).toBe(TRANSFER_PREVIEW_PARENTS_SENTENCE);
  });
});