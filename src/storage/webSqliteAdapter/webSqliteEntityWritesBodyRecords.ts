/**
 * PART 1 — FOR HUMANS: Entity-write methods for the remaining processing, contact, reservation, wool, mileage, journal and judge records.
 * PART 2 — FOR AI / DEVELOPERS: Entity writers split from webSqliteEntityWritesBody.ts; inherits the shared write helpers from the base sibling.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Entity-write records for the web SQLite adapter: processing, youth project, client contact,
 * waitlist, reservation, wool harvest, mileage, journal and judge save/delete methods.
 */

import {
  AnimalReservation,
  ClientContact,
  JournalEntry,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  MileageLog,
  ProcessingLog,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../../domain/models';
import {
  upsertAnimalReservationRow,
  upsertClientContactRow,
  upsertJournalEntryRow,
  upsertJudgeAssignmentRow,
  upsertJudgeClubRow,
  upsertJudgeExpenseRow,
  upsertMileageLogRow,
  upsertProcessingLogRow,
  upsertWaitlistEntryRow,
  upsertWoolHarvestRow,
  upsertYouthProjectBookRow,
} from '../sqliteRowWriters';
import { WebSqliteEntityWritesBodyBase } from './webSqliteEntityWritesBodyBase';

export abstract class WebSqliteEntityWritesBody extends WebSqliteEntityWritesBodyBase {
  async saveProcessingLog(log: ProcessingLog): Promise<void> {
    await this.saveEntity('saveProcessingLog', log, upsertProcessingLogRow, (snap, pl) => {
      snap.processingLogs = this.upsertFallbackList(snap.processingLogs, [pl]);
    });
  }

  async saveProcessingLogsBatch(logs: ProcessingLog[]): Promise<void> {
    await this.saveEntityBatch(
      'saveProcessingLogsBatch',
      logs,
      upsertProcessingLogRow,
      (snap, items) => {
        snap.processingLogs = this.upsertFallbackList(snap.processingLogs, items);
      }
    );
  }

  async deleteProcessingLog(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteProcessingLog',
      (db) => db.run('DELETE FROM processing_logs WHERE id = ?', [id]),
      (snap) => {
        snap.processingLogs = (snap.processingLogs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveYouthProjectBook(project: YouthProjectBook): Promise<void> {
    await this.saveEntity(
      'saveYouthProjectBook',
      project,
      upsertYouthProjectBookRow,
      (snap, yp) => {
        snap.youthProjectBooks = this.upsertFallbackList(snap.youthProjectBooks, [yp]);
      }
    );
  }

  async saveYouthProjectBooksBatch(projects: YouthProjectBook[]): Promise<void> {
    await this.saveEntityBatch(
      'saveYouthProjectBooksBatch',
      projects,
      upsertYouthProjectBookRow,
      (snap, items) => {
        snap.youthProjectBooks = this.upsertFallbackList(snap.youthProjectBooks, items);
      }
    );
  }

  async deleteYouthProjectBook(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteYouthProjectBook',
      (db) => db.run('DELETE FROM youth_project_books WHERE id = ?', [id]),
      (snap) => {
        snap.youthProjectBooks = (snap.youthProjectBooks ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveClientContact(client: ClientContact): Promise<void> {
    await this.saveEntity('saveClientContact', client, upsertClientContactRow, (snap, cc) => {
      snap.clientContacts = this.upsertFallbackList(snap.clientContacts, [cc]);
    });
  }

  async saveClientContactsBatch(clients: ClientContact[]): Promise<void> {
    await this.saveEntityBatch(
      'saveClientContactsBatch',
      clients,
      upsertClientContactRow,
      (snap, items) => {
        snap.clientContacts = this.upsertFallbackList(snap.clientContacts, items);
      }
    );
  }

  async deleteClientContact(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteClientContact',
      (db) => db.run('DELETE FROM client_contacts WHERE id = ?', [id]),
      (snap) => {
        snap.clientContacts = (snap.clientContacts ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveWaitlistEntry(entry: WaitlistEntry): Promise<void> {
    await this.saveEntity('saveWaitlistEntry', entry, upsertWaitlistEntryRow, (snap, wl) => {
      snap.waitlistEntries = this.upsertFallbackList(snap.waitlistEntries, [wl]);
    });
  }

  async saveWaitlistEntriesBatch(entries: WaitlistEntry[]): Promise<void> {
    await this.saveEntityBatch(
      'saveWaitlistEntriesBatch',
      entries,
      upsertWaitlistEntryRow,
      (snap, items) => {
        snap.waitlistEntries = this.upsertFallbackList(snap.waitlistEntries, items);
      }
    );
  }

  async deleteWaitlistEntry(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteWaitlistEntry',
      (db) => db.run('DELETE FROM waitlist_entries WHERE id = ?', [id]),
      (snap) => {
        snap.waitlistEntries = (snap.waitlistEntries ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveAnimalReservation(reservation: AnimalReservation): Promise<void> {
    await this.saveEntity(
      'saveAnimalReservation',
      reservation,
      upsertAnimalReservationRow,
      (snap, ar) => {
        snap.animalReservations = this.upsertFallbackList(snap.animalReservations, [ar]);
      }
    );
  }

  async saveAnimalReservationsBatch(reservations: AnimalReservation[]): Promise<void> {
    await this.saveEntityBatch(
      'saveAnimalReservationsBatch',
      reservations,
      upsertAnimalReservationRow,
      (snap, items) => {
        snap.animalReservations = this.upsertFallbackList(snap.animalReservations, items);
      }
    );
  }

  async deleteAnimalReservation(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteAnimalReservation',
      (db) => db.run('DELETE FROM animal_reservations WHERE id = ?', [id]),
      (snap) => {
        snap.animalReservations = (snap.animalReservations ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveWoolHarvest(harvest: WoolHarvest): Promise<void> {
    await this.saveEntity('saveWoolHarvest', harvest, upsertWoolHarvestRow, (snap, wh) => {
      snap.woolHarvests = this.upsertFallbackList(snap.woolHarvests, [wh]);
    });
  }

  async saveWoolHarvestsBatch(harvests: WoolHarvest[]): Promise<void> {
    await this.saveEntityBatch(
      'saveWoolHarvestsBatch',
      harvests,
      upsertWoolHarvestRow,
      (snap, items) => {
        snap.woolHarvests = this.upsertFallbackList(snap.woolHarvests, items);
      }
    );
  }

  async deleteWoolHarvest(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteWoolHarvest',
      (db) => db.run('DELETE FROM wool_harvests WHERE id = ?', [id]),
      (snap) => {
        snap.woolHarvests = (snap.woolHarvests ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveMileageLog(log: MileageLog): Promise<void> {
    await this.saveEntity('saveMileageLog', log, upsertMileageLogRow, (snap, ml) => {
      snap.mileageLogs = this.upsertFallbackList(snap.mileageLogs, [ml]);
    });
  }

  async saveMileageLogsBatch(logs: MileageLog[]): Promise<void> {
    await this.saveEntityBatch('saveMileageLogsBatch', logs, upsertMileageLogRow, (snap, items) => {
      snap.mileageLogs = this.upsertFallbackList(snap.mileageLogs, items);
    });
  }

  async deleteMileageLog(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteMileageLog',
      (db) => db.run('DELETE FROM mileage_logs WHERE id = ?', [id]),
      (snap) => {
        snap.mileageLogs = (snap.mileageLogs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJournalEntry(entry: JournalEntry): Promise<void> {
    await this.saveEntity('saveJournalEntry', entry, upsertJournalEntryRow, (snap, je) => {
      snap.journalEntries = this.upsertFallbackList(snap.journalEntries, [je]);
    });
  }

  async saveJournalEntriesBatch(entries: JournalEntry[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJournalEntriesBatch',
      entries,
      upsertJournalEntryRow,
      (snap, items) => {
        snap.journalEntries = this.upsertFallbackList(snap.journalEntries, items);
      }
    );
  }

  async deleteJournalEntry(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJournalEntry',
      (db) => db.run('DELETE FROM journal_entries WHERE id = ?', [id]),
      (snap) => {
        snap.journalEntries = (snap.journalEntries ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeClub(club: JudgeClubContact): Promise<void> {
    await this.saveEntity('saveJudgeClub', club, upsertJudgeClubRow, (snap, jc) => {
      snap.judgeClubs = this.upsertFallbackList(snap.judgeClubs, [jc]);
    });
  }

  async saveJudgeClubsBatch(clubs: JudgeClubContact[]): Promise<void> {
    await this.saveEntityBatch('saveJudgeClubsBatch', clubs, upsertJudgeClubRow, (snap, items) => {
      snap.judgeClubs = this.upsertFallbackList(snap.judgeClubs, items);
    });
  }

  async deleteJudgeClub(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeClub',
      (db) => db.run('DELETE FROM judge_clubs WHERE id = ?', [id]),
      (snap) => {
        snap.judgeClubs = (snap.judgeClubs ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeAssignment(assignment: JudgeAssignment): Promise<void> {
    await this.saveEntity(
      'saveJudgeAssignment',
      assignment,
      upsertJudgeAssignmentRow,
      (snap, ja) => {
        snap.judgeAssignments = this.upsertFallbackList(snap.judgeAssignments, [ja]);
      }
    );
  }

  async saveJudgeAssignmentsBatch(assignments: JudgeAssignment[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJudgeAssignmentsBatch',
      assignments,
      upsertJudgeAssignmentRow,
      (snap, items) => {
        snap.judgeAssignments = this.upsertFallbackList(snap.judgeAssignments, items);
      }
    );
  }

  async deleteJudgeAssignment(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeAssignment',
      (db) => db.run('DELETE FROM judge_assignments WHERE id = ?', [id]),
      (snap) => {
        snap.judgeAssignments = (snap.judgeAssignments ?? []).filter((x) => x.id !== id);
      }
    );
  }

  async saveJudgeExpense(expense: JudgeExpense): Promise<void> {
    await this.saveEntity('saveJudgeExpense', expense, upsertJudgeExpenseRow, (snap, jx) => {
      snap.judgeExpenses = this.upsertFallbackList(snap.judgeExpenses, [jx]);
    });
  }

  async saveJudgeExpensesBatch(expenses: JudgeExpense[]): Promise<void> {
    await this.saveEntityBatch(
      'saveJudgeExpensesBatch',
      expenses,
      upsertJudgeExpenseRow,
      (snap, items) => {
        snap.judgeExpenses = this.upsertFallbackList(snap.judgeExpenses, items);
      }
    );
  }

  async deleteJudgeExpense(id: string): Promise<void> {
    await this.deleteEntity(
      'deleteJudgeExpense',
      (db) => db.run('DELETE FROM judge_expenses WHERE id = ?', [id]),
      (snap) => {
        snap.judgeExpenses = (snap.judgeExpenses ?? []).filter((x) => x.id !== id);
      }
    );
  }
}
