import { describe, expect, it } from 'vitest';
import { shouldRunIdleMaintenance } from '../workspaceStore/useIdleMaintenance';

const ready = {
  isLoading: false,
  hasSnapshot: true,
  wipedRecoveryDetected: false,
  opfsSupported: true,
};

describe('shouldRunIdleMaintenance', () => {
  it('runs once the workspace is loaded and OPFS is available', () => {
    expect(shouldRunIdleMaintenance(ready)).toBe(true);
  });

  it('waits for the first snapshot', () => {
    expect(shouldRunIdleMaintenance({ ...ready, isLoading: true })).toBe(false);
    expect(shouldRunIdleMaintenance({ ...ready, hasSnapshot: false })).toBe(false);
  });

  it('never writes a backup while wiped storage is being recovered', () => {
    expect(shouldRunIdleMaintenance({ ...ready, wipedRecoveryDetected: true })).toBe(false);
  });

  it('skips browsers without OPFS', () => {
    expect(shouldRunIdleMaintenance({ ...ready, opfsSupported: false })).toBe(false);
  });
});
