# Restore retainers — what the hub keeps after a restore

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

A restore of the 427-animal backup adds 2.6 MB to the open page. This memo asks the question the map
could not: what holds it? Two heap snapshots, one before the restore and one after, answer it.

The short answer is that the summary card is not the cost. Most of the rise is **code**: the restore
path compiles functions the hub did not need before — 420 instruction streams, 486 bytecode arrays
and one 323 KiB JavaScript module source — and V8 keeps them for the life of the page. A smaller part
is **records**: after a restore the 427 animals exist about three times over, not twice.

Each row below says whether it is a bug, a design choice, or something the next person can free.

## PART 2 — FOR AI / DEVELOPERS

### How the two readings were taken

- Build: `npm run build`, keeper build, base `/`, served as static files on port 3001.
- Seed: the map's own 427-animal profile (`docs/agent/memory-map/seed.mjs`, built by
  `node docs/agent/memory-map/measure.mjs 390` once so `/tmp/mm-seed` exists).
- Width: 390 × 844, one tab, headless Chromium, one fresh profile copy of the seed.
- Steps: open `/import-export/`, wait 9 s, force collection, wait 900 ms, take snapshot 1; export the
  timestamped `.JSON` backup, restore it through the hub's own Restore / Replace control, wait 20 s for
  the write and the reload to finish with the summary on screen, force collection, wait 900 ms, take
  snapshot 2.
- Snapshots: `HeapProfiler.takeHeapSnapshot` over CDP (the browser's own snapshot), written to disk;
  analysed with a local script that reads nodes, edges and strings and counts nodes by shape. The
  analysis script was scratch and is not committed.
- Shallow total is the sum of every node's self size in the snapshot: it is larger than the JavaScript
  heap reading because the snapshot also carries engine-side nodes.

| Reading | Before the restore | After the restore |
| --- | --- | --- |
| `performance.memory.usedJSHeapSize` | 9.2 MB | 11.8 MB |
| Snapshot shallow total (sum of node self sizes) | 36.02 MB | 39.11 MB |
| Snapshot nodes | 196,523 | 237,321 |
| Objects carrying a `sireId` edge (animal records) | 428 | 1,283 |
| Arrays with 427 entries | 6 | 11 |
| Summary on screen | — | `Restored JSON backup "snap-backup.json".` |

### The biggest retainers that arrived, by shallow bytes

Shallow bytes are additive, so these column sums are the honest split of the rise. Retained sizes in
the snapshot's own tree were not usable from the analysis script (its dominator pass did not converge
cleanly), so this table does not claim them.

| Node name | New nodes | Bytes |
| --- | --- | --- |
| `InstructionStream` (compiled code) | +420 | +864 KiB |
| one JavaScript module source string, starting `(() => { const module = {}; var __commonJS = obj => {` | +1 | +323 KiB |
| `Object` | +5,821 | +296 KiB |
| `TrustedByteArray` | +995 | +147 KiB |
| `CppGCManaged (WasmNativeModule)` | 0 | +125 KiB |
| `BytecodeArray` | +486 | +114 KiB |
| `FunctionTemplateInfo` | +1,487 | +93 KiB |
| `Array` | +4,983 | +78 KiB |
| `FeedbackVector` | +332 | +78 KiB |

### The rows, and what each one is

1. **Compiled code for the restore path — about 1.1 MB across `InstructionStream`, `BytecodeArray`,
   `FeedbackVector`, `FunctionTemplateInfo` and the module source string. Design choice, not a leak.**
   The restore runs code the hub did not run before it (the backup reader, the merge and the reload),
   so V8 compiles it and keeps it. A page that did the same work twice would not pay twice.
2. **Animal records held about three times — 428 objects before, 1,283 after.** The 427 entries sit in
   eleven arrays after the restore (six before). Owners named in the snapshot include React context
   scopes (`object:system / Context / scope`) and an object with a `syncConflicts` field. One copy is
   the restored workspace and one is the parsed backup the restore read from; the third is the
   candidate to free. Needs a follow-up that names its exact holder before it is touched — this memo
   does not prove which of the three is the spare.
3. **`syncConflicts` on the hub — a 427-entry map.** Design choice for this measurement: the hub's
   conflict panel is meant to show a per-animal conflict state, so the map follows the herd.
4. **The summary card — not in this table.** Its eight lines are a few hundred bytes. The card moves
   no heap figure, which is why it was built as a card and not as a cure.

### What the next person can do

- Free safely: nothing in this list without a named holder. The records row is the one worth chasing,
  and the chase starts by naming which of the three arrays is spare, not by clearing caches.
- Do not read this memo as "the restore leaks 2.6 MB": most of the rise is code that any page would
  pay after running the same work, and a reload drops all of it.
- Re-read the pair with the same recipe before and after any change here; the numbers above belong to
  the build described under "How the two readings were taken" and to no other.
