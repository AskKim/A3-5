/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-563.
 * PART 2 — FOR AI / DEVELOPERS: Lazily resolved prose, see `loadImprovementsProse()`.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_563: ImprovementProse = {
  summary:
    'Both bundle digests (the FNV checksum and the SHA-256) were computed over `${key}:${encoding}:${value}` joined with newlines, a layout a stored value can imitate: exporting one key whose value was "x\\ny:utf8:z" and rebuilding the bundle as two keys {a:"x"} and {y:"z"} produced byte-identical canonical text, so the original digests verified and a restore wrote two keys instead of the one that was exported. Workspace values are JSON strings, where colons and newlines are ordinary. The canonical bytes are now `JSON.stringify` of `[key, encoding, value]` triples, so the structure is part of what is signed. Two adjacent trusts were closed in the same pass: a restore rejected no encoding other than `base64`, so `{encoding: "weird", value: "QQ=="}` verified and restored the literal text "QQ==" instead of decoded bytes, and the declared `entryCount` was written by an export and never read by a restore.',
  userIntent:
    'The portable bundle is what a breeder carries off the device when storage is failing. Its digest is the only thing separating a real backup from a hand-edited one, so it has to bind what will be written, not a text form that stored data can forge.',
  restorePlaybook: [
    'Keep accepting the legacy line layout: refusing bundles exported before this change would turn a digest improvement into data loss. The legacy path is proven by the "still restores a backup exported under the legacy line layout" case.',
    'Every rejection happens before `clearExisting`, so a bad bundle cannot empty a store on its way to failing.',
    'Still open, and named rather than guessed: the export path writes `schemaVersion: 1` for both layouts, so a consumer cannot tell from the file which digest form it carries, and `restorePortableStorageBundle` accepts a missing or non-numeric `entryCount` for compatibility with bundles already on user devices. Distinguishing the two layouts with a new schema version would need a migration decision, not a patch.',
  ],
};
