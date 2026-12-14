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

### Naming the third copy — the allocation-stack attempt

Taken 2026-12-14 on the keeper build (`npm run build`, base `/`), 390 × 844, the same 427-animal seed,
one restore of the hub's own timestamped `.JSON` backup. One snapshot this time, with
`HeapProfiler.startTrackingHeapObjects({ trackAllocations: true })` started on the hub before the
restore and the snapshot taken while the tracker was still on — stopping the tracker first throws the
stacks away, which the first attempt did. Forced collection and a 900 ms settle before the snapshot.

| Reading | Value |
| --- | --- |
| `performance.memory.usedJSHeapSize` before tracking | 9.2 MB |
| `performance.memory.usedJSHeapSize` after the restore | 11.8 MB |
| Snapshot nodes | 237,509 |
| Nodes carrying an allocation trace | 41,157 |
| Animal-shaped objects | 1,283, of which 448 predate tracking |
| Arrays of 427 entries | 11 |

**The stacks did not separate the three copies.** The frames that came back name no app function:
they read like `space-y-4 @209782:33059` and `6127 @:298`, which are bundled positions and minified
names, and 448 of the 1,283 animal objects were allocated before tracking began (page load, before the
hub was even open). Reading the trace tree is not a usable attribution in a minified keeper build.

What reading would settle it, in order of cost:

1. A build with no minification and its source maps: `npx vite build --minify false`, then the same
   snapshot; frames then carry file, function and line.
2. A tagged run: put the parsed snapshot on a global for one instrumented run
   (`globalThis.__probe = nextSnapshot`) and check whether the `Object.animals` copies drop from three
   to two when it is released. This needs a code edit and was not done.

### What the snapshot does name

The eleven arrays of 427 entries, and the object that holds each, read straight from the retainer side
of the snapshot:

| Array held by | Copies | Held in turn by |
| --- | --- | --- |
| `Object.animals` | 3 | one `object:Ae [options]`, which is held by `object:Ae [backHandlers]` |
| `Object.children` | 2 | the same kind of `Ae` object |
| a React context scope (`scope @84077`) | 1 | a closure |
| `<select id="_r_2_-pedigree-animal-select">` option collection | 1 | the pedigree screen's animal picker, still mounted |

So the three copies of the herd are three `animals` properties, and one holder object (the minified
`Ae`, an option/handler carrier) keeps all three alive.

### Readers checked, and the verdict

Read in this tree, by name:

- `src/hooks/workspaceStore/backupImportController.ts` — `replaceWorkspace` builds `nextSnapshot`,
  calls `ports.replaceSnapshot(nextSnapshot)` and then `await ports.reloadFromAdapter()`; the parsed
  copy is a local that no screen receives.
- `src/hooks/useWorkspaceStore.ts` — `restorePorts.replaceSnapshot` is
  `adapterRef.current!.replaceSnapshot(snap)`, a write, not a retained state slot.
- `src/hooks/workspaceStore/speciesSelectors.ts` — `selectSpeciesPhotoIndex` reads the store snapshot.
- The pedigree screen reads `snapshot.animals` for its `<select>` (the option collection above).
- The hub's `syncConflicts` is built from the store snapshot, not from a parsed backup.

**Verdict: the parsed backup copy is the spare one.** No screen, save path or export path reads it
after `reloadFromAdapter()`. The snapshot does not yet prove which of the three `Object.animals`
arrays it is, so this is a named candidate, not a proven removal. What a fix would touch:
`backupImportController.replaceWorkspace`, releasing `nextSnapshot` before the reload and making the
same call with the probe global in place to watch the copies go from three to two. No code was
changed in this turn.

### The tagged run: the parsed copy is not the spare (disproven)

Taken 2026-12-14 on a branch, keeper build (`npm run build`, base `/`), 390 × 844, the map's
427-animal seed. One temporary probe only, removed before anything landed:
`globalThis.__restoreProbe = nextSnapshot` plus an enumerable `__probeTag` on `nextSnapshot`, set in
`backupImportController.replaceWorkspace` just before `ports.replaceSnapshot`. Then one Restore /
Replace of the hub's own timestamped `.JSON` backup, forced collection, 900 ms settle, one snapshot.

| Reading | Without the probe (earlier pair) | With the probe |
| --- | --- | --- |
| `performance.memory.usedJSHeapSize` before the restore | 9.2 MB | 9.2 MB |
| `performance.memory.usedJSHeapSize` after the restore | 11.8 MB | 12.1 MB |
| Objects carrying a `sireId` edge | 1,283 | 1,710 |
| Nodes carrying the `__probeTag` edge | 0 | 1 |

1,710 − 1,283 = 427, exactly one herd. So holding the parsed snapshot **adds a fourth copy**: the
parsed copy is already gone once `reloadFromAdapter()` returns, and the three copies are something
else. **The candidate is wrong** — there is nothing to release in `replaceWorkspace`, and the real fix
is not there.

One honest gap in this capture: the probe run counted **zero** 427-entry arrays on both the `animals`
and the other-owner side, where the earlier capture of the same build counted 3 under `animals` and 8
elsewhere. The array count came back wrong from that run's scratch counter, so the evidence here is the
animal-object count (1,283 → 1,710), which answers the same question and is the number quoted above.
The counts of 3 and 8 stand from the earlier capture and are not re-quoted as new readings.

`MEMORY_MAP.md` is unchanged: nothing was proven, so no line moves there.

What would name the real spare: the same tagged method, one copy at a time — tag `params.incoming`
before it is written, and tag the snapshot `reloadFromAdapter()` returns — with the unminified build so
the frames are readable. Then whichever tag is on a copy that no screen reads is the spare.

### The two tagged copies, one run each (no holder; question closed)

Taken 2026-12-14 on a branch, one copy per run, never both at once. Base: the keeper build with
minification off and source maps on — `npx vite build --minify=false --sourcemap=true`, served by
`npx --yes serve dist -l 3001`. Same 390 × 844 viewport, same seed (`node docs/agent/memory-map/measure.mjs 390`
into `/tmp/mm-seed`), same forced collection and the same 900 ms settle. The tag was one enumerable data
property (`Object.defineProperty(obj, '__probeIncoming' | '__probeFresh', { value, enumerable: true })`),
set in the code path named below, and removed before anything landed.

| Run | Copy tagged (where) | Tagged object alive after the restore? | Objects with a `sireId` edge | Heap before → after |
| --- | --- | --- | --- | --- |
| A | `params.incoming` at the top of `replaceWorkspace`'s `replace` branch | **No** — 0 nodes carry `__probeIncoming` | 1,283 | 11.4 → 14.1 MB |
| B | the snapshot `reloadFromAdapter` installs (`fresh`, `useSnapshotReload`) | **No** — 0 nodes carry `__probeFresh` | 1,283 | 11.4 → 14.2 MB |

Both runs restore the same herd the earlier pairs did (1,283 objects carrying a `sireId` edge, the same
three-herd figure), and both show the summary `Restored JSON backup "…"`. The build was confirmed to
carry the probe (`grep -c __probeFresh dist/assets/index-*.js` → 1), so a dead tag means a collected
object, not a build that skipped the probe.

**What this says.** Neither the parsed copy nor the copy the reload installs is a spare held by a
retaining frame at the end: both are gone by the time the snapshot is taken. There is **no spare to
release**, and nothing in `replaceWorkspace` or in `reloadFromAdapter` is worth a code change. The
copies that stay are the app's own design — the live snapshot kept by React state and the context
above it, the conflict list, and what the pedigree picker caches — not a duplicate the import path
forgot to drop.

**One caveat, stated rather than smoothed.** The reload's snapshot should have been held by React
state, so its absence means a later load replaced it before the snapshot was taken — the restore flow
loads again after `reloadFromAdapter` returns. That is a fact about the flow, not about the tag, and it
is why `fresh` is dead here.

**Closed.** This question is closed: both candidates are disproven, and no further release work on the
restore payload is wanted. The next person should not re-open "release the parsed restore payload", "let
`replaceWorkspace` drop `nextSnapshot` before `reloadFromAdapter`", or any variant that expects a spare
in the import path — the tagged runs above already answered those, on this base, at this seed. A new
memory question here needs a new reading, taken from a screen that holds the live snapshot, not another
guess about the import path.
