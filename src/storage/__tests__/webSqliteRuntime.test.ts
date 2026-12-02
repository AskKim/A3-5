/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The lazy `sql.js` loader extracted to `src/storage/webSqliteRuntime.ts`: the runtime is fetched once
 * and shared, and a caller that gets it can open a database and run a statement through it.
 */
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("sql.js/dist/sql-wasm.wasm?url", () => ({
  default: path.resolve(
    process.cwd(),
    "node_modules/sql.js/dist/sql-wasm.wasm",
  ),
}));

import { createSqlJsStatic } from "../webSqliteRuntime";

describe("webSqliteRuntime", () => {
  it("memoizes one runtime across callers", async () => {
    const first = await createSqlJsStatic();
    const second = await createSqlJsStatic();
    expect(second).toBe(first);
    expect(typeof first.Database).toBe("function");
  });

  it("runs SQL through the loaded runtime", async () => {
    const SQL = await createSqlJsStatic();
    const db = new SQL.Database();
    const result = db.exec("SELECT 1 + 1 AS answer");
    expect(result[0].values).toEqual([[2]]);
    db.close();
  });
});
