/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The photo readers extracted to `src/storage/webSqlitePhotoReads.ts`: they read the same payloads
 * from a database or from the in-memory fallback snapshot, sanitize receipts and tags, and never
 * return a value for an unknown id.
 */
import path from "node:path";
import initSqlJs, { type Database, type SqlJsStatic } from "sql.js";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sql.js/dist/sql-wasm.wasm?url", () => ({
  default: path.resolve(
    process.cwd(),
    "node_modules/sql.js/dist/sql-wasm.wasm",
  ),
}));

import { makeEmptySnapshot } from "../../domain/__tests__/testFixtures";
import { PEDIGREE_SQLITE_SCHEMA } from "../sqliteSchema";
import {
  loadAnimalPhotoDataUrlFromDb,
  loadAnimalPhotoDataUrlsBatchFromDb,
  loadFeedBatchTagPhotoDataUrlFromDb,
  loadFeedBatchTagPhotoDataUrlsBatchFromDb,
  loadLedgerEntryReceiptPhotoDataUrlFromDb,
  loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb,
} from "../webSqlitePhotoReads";

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

let SQL: SqlJsStatic;
let db: Database;

beforeAll(async () => {
  SQL = await initSqlJs({
    locateFile: (file: string) =>
      path.resolve(process.cwd(), "node_modules/sql.js/dist", file),
  });
});

function insertRow(table: string, values: Record<string, string>) {
  const info = db.exec(`PRAGMA table_info(${table})`)[0].values as Array<
    [number, string, string, number, unknown, number]
  >;
  const names = info.map((row) => row[1]);
  const types = info.map((row) => String(row[2] || ""));
  const notNull = info.map((row) => Number(row[3]) === 1);
  const params = info.map((row, index) => {
    const name = names[index];
    if (name in values) return values[name];
    return notNull[index]
      ? types[index].toUpperCase().includes("INT")
        ? 0
        : ""
      : null;
  });
  db.run(
    `INSERT INTO ${table} (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`,
    params,
  );
}

beforeEach(() => {
  db = new SQL.Database();
  db.exec(PEDIGREE_SQLITE_SCHEMA);
  insertRow("animal_photos", {
    id: "ph1",
    animal_id: "a1",
    data_url: PNG,
    thumbnail_data_url: "",
  });
  insertRow("feed_batches", {
    id: "fb1",
    tag_photo_data_url: PNG,
    tag_photo_thumbnail_data_url: "",
  });
  insertRow("ledger_entries", {
    id: "le1",
    receipt_photo_data_url: "javascript:alert(1)",
    receipt_photo_thumbnail_data_url: "",
  });
});

describe("webSqlitePhotoReads", () => {
  it("reads a single animal photo by id", async () => {
    expect(await loadAnimalPhotoDataUrlFromDb(db, null, "ph1")).toContain(PNG);
    expect(await loadAnimalPhotoDataUrlFromDb(db, null, "missing")).toBeNull();
    expect(await loadAnimalPhotoDataUrlFromDb(db, null, "")).toBeNull();
  });

  it("batches animal photos and skips unknown ids", async () => {
    expect(
      await loadAnimalPhotoDataUrlsBatchFromDb(db, null, ["ph1", "missing"]),
    ).toEqual({
      ph1: PNG,
    });
    expect(await loadAnimalPhotoDataUrlsBatchFromDb(db, null, [])).toEqual({});
  });

  it("reads feed-bag tag photos singly and in batch", async () => {
    expect(await loadFeedBatchTagPhotoDataUrlFromDb(db, null, "fb1")).toContain(
      PNG,
    );
    expect(
      await loadFeedBatchTagPhotoDataUrlFromDb(db, null, "missing"),
    ).toBeNull();
    expect(
      await loadFeedBatchTagPhotoDataUrlsBatchFromDb(db, null, ["fb1"]),
    ).toEqual({ fb1: PNG });
  });

  it("drops unsanitizable ledger receipt photos and reads the rest", async () => {
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlFromDb(db, null, "le1"),
    ).toBeNull();
    db.run(
      "UPDATE ledger_entries SET receipt_photo_data_url = ? WHERE id = ?",
      [PNG, "le1"],
    );
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlFromDb(db, null, "le1"),
    ).toContain(PNG);
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(db, null, ["le1"]),
    ).toEqual({
      le1: PNG,
    });
    // Batch hydration is id-only by design; there is no full-table mode. The reader must answer
    // from the empty guard alone, so a re-introduced full-table sweep shows up as a prepared query.
    const prepare = vi.spyOn(db, "prepare");
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(db, null),
    ).toEqual({});
    expect(prepare).not.toHaveBeenCalled();
    prepare.mockRestore();
  });

  it("falls back to the snapshot when no database is open", async () => {
    const snapshot = makeEmptySnapshot({
      animals: [
        {
          ...makeEmptySnapshot().animals[0],
          id: "a1",
        },
      ],
      animalPhotos: [
        { id: "ph1", animalId: "a1", dataUrl: PNG, thumbnailDataUrl: "" },
      ],
    } as never);
    const withPhoto = makeEmptySnapshot();
    expect(
      await loadAnimalPhotoDataUrlFromDb(
        null,
        {
          ...withPhoto,
          animalPhotos: [
            { id: "ph1", animalId: "a1", dataUrl: PNG, thumbnailDataUrl: "" },
          ],
        } as never,
        "ph1",
      ),
    ).toContain(PNG);
    expect(await loadAnimalPhotoDataUrlFromDb(null, null, "ph1")).toBeNull();
    expect(
      await loadAnimalPhotoDataUrlsBatchFromDb(null, snapshot as never, [
        "ph1",
      ]),
    ).toBeDefined();
    expect(
      await loadFeedBatchTagPhotoDataUrlFromDb(null, null, "fb1"),
    ).toBeNull();
    expect(
      await loadFeedBatchTagPhotoDataUrlsBatchFromDb(null, null, ["fb1"]),
    ).toEqual({});
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlFromDb(null, null, "le1"),
    ).toBeNull();
    expect(
      await loadLedgerEntryReceiptPhotoDataUrlsBatchFromDb(null, null, ["le1"]),
    ).toEqual({});
  });
});
