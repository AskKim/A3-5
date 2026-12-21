import { describe, expect, it } from 'vitest';
import { getCullKind } from '../../../domain/models/helpers';
import type { Animal } from '../../../domain/models/herdRecords';

/**
 * The archive rule the owner set on 2026-12-12, proved from the fields a record already carries:
 * an archived animal marked `Hard` is finished and must not return to breeding; one marked `Soft`
 * (or carrying no kind at all, the older records) was marked for sale and keeps its restore.
 */
const archived = (culled: boolean, cullKind?: 'Soft' | 'Hard', status: Animal['status'] = 'Archived') => ({
  culled,
  cullKind,
  archived: true,
  status,
}) as Pick<Animal, 'culled' | 'cullKind' | 'archived' | 'status'>;

const breedingStatusesLocked = (a: Pick<Animal, 'culled' | 'cullKind'>) => getCullKind(a) === 'Hard';

describe('which archive an animal is looking at', () => {
  it('locks a finished hard cull and keeps it out of breeding', () => {
    expect(breedingStatusesLocked(archived(true, 'Hard'))).toBe(true);
    expect(breedingStatusesLocked(archived(true, 'Hard', 'Sold'))).toBe(true);
  });

  it('reads an older archived record with no kind as a soft cull', () => {
    expect(breedingStatusesLocked(archived(true))).toBe(false);
  });

});
