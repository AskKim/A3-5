/**
 * PART 1 — FOR HUMANS: Entity-write entry module. The write methods live in webSqliteEntityWritesBodyBase and webSqliteEntityWritesBodyRecords.
 * PART 2 — FOR AI / DEVELOPERS: Entity-write entry module. Re-exports WebSqliteEntityWritesBody from the records sibling.
 */
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Entity-write entry module. Re-exports the body class with the same name and order.
 */
export { WebSqliteEntityWritesBody } from './webSqliteAdapter/webSqliteEntityWritesBodyRecords';
