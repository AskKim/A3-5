# `src/domain/improvements/entries/` — One File Per Improvement

A new registry entry is a new file in this folder, so two chats logging work at the same time
never edit the same lines. `index.ts` and this README are generated:

```bash
npm run regen:entries   # rewrite index.ts and this README from the modules here
npm run verify:entries  # fail on drift, a duplicate id or an id a frozen part holds
```

A new entry is two files: this folder’s `imp-<NNN>.ts` (id, title, files, invariants, token) and
`../prose/imp-<NNN>.ts` exporting `PROSE_IMP_<NNN>: ImprovementProse` with its `summary`,
`userIntent` and `restorePlaybook`. Prose never lives in the entry module: `loadImprovementsProse()`
dynamic-imports the generated `../prose/index.ts`, which is what keeps it out of the data chunk,
and `verify:entries` fails on a prose field left inline here or a prose module with no entry.

Reserve the number first with `npm run improvements:id -- claim`, which writes a claim (with a
token) under `../claims/`; push that claim to `main`, then add `imp-<NNN>.ts` exporting
`IMP_<NNN>: ImprovementEntry` **with that token as `claimToken`**, and run
`npm run regen:entries`. From id 322 on, `verify:entries` refuses an entry with no claim or with
a token that is not the claim’s — so an id someone else reserved cannot be taken by writing
the file anyway. A duplicate id is still refused and fixed by
`npx tsx scripts/registry-entries.ts --fix-ids`, which renumbers and renames the module; that
renumbered entry needs a fresh claim, and `--fix-ids` never takes a number a live claim holds.

| File | Entry |
| --- | --- |
| `index.ts` | The generated import list (`NEW_ENTRIES`). |
| `imp-069.ts` | `IMP-069` |
| `imp-070.ts` | `IMP-070` |
| `imp-071.ts` | `IMP-071` |
| `imp-072.ts` | `IMP-072` |
| `imp-073.ts` | `IMP-073` |
| `imp-074.ts` | `IMP-074` |
| `imp-075.ts` | `IMP-075` |
| `imp-076.ts` | `IMP-076` |
| `imp-077.ts` | `IMP-077` |
| `imp-078.ts` | `IMP-078` |
| `imp-079.ts` | `IMP-079` |
| `imp-080.ts` | `IMP-080` |
| `imp-081.ts` | `IMP-081` |
| `imp-082.ts` | `IMP-082` |
| `imp-083.ts` | `IMP-083` |
| `imp-084.ts` | `IMP-084` |
| `imp-085.ts` | `IMP-085` |
| `imp-086.ts` | `IMP-086` |
| `imp-087.ts` | `IMP-087` |
| `imp-088.ts` | `IMP-088` |
| `imp-089.ts` | `IMP-089` |
| `imp-090.ts` | `IMP-090` |
| `imp-091.ts` | `IMP-091` |
| `imp-092.ts` | `IMP-092` |
| `imp-093.ts` | `IMP-093` |
| `imp-094.ts` | `IMP-094` |
| `imp-095.ts` | `IMP-095` |
| `imp-096.ts` | `IMP-096` |
| `imp-097.ts` | `IMP-097` |
| `imp-098.ts` | `IMP-098` |
| `imp-099.ts` | `IMP-099` |
| `imp-100.ts` | `IMP-100` |
| `imp-101.ts` | `IMP-101` |
| `imp-102.ts` | `IMP-102` |
| `imp-103.ts` | `IMP-103` |
| `imp-104.ts` | `IMP-104` |
| `imp-105.ts` | `IMP-105` |
| `imp-106.ts` | `IMP-106` |
| `imp-107.ts` | `IMP-107` |
| `imp-108.ts` | `IMP-108` |
| `imp-109.ts` | `IMP-109` |
| `imp-110.ts` | `IMP-110` |
| `imp-111.ts` | `IMP-111` |
| `imp-112.ts` | `IMP-112` |
| `imp-113.ts` | `IMP-113` |
| `imp-114.ts` | `IMP-114` |
| `imp-115.ts` | `IMP-115` |
| `imp-116.ts` | `IMP-116` |
| `imp-117.ts` | `IMP-117` |
| `imp-118.ts` | `IMP-118` |
| `imp-119.ts` | `IMP-119` |
| `imp-120.ts` | `IMP-120` |
| `imp-121.ts` | `IMP-121` |
| `imp-122.ts` | `IMP-122` |
| `imp-123.ts` | `IMP-123` |
| `imp-124.ts` | `IMP-124` |
| `imp-125.ts` | `IMP-125` |
| `imp-126.ts` | `IMP-126` |
| `imp-127.ts` | `IMP-127` |
| `imp-128.ts` | `IMP-128` |
| `imp-129.ts` | `IMP-129` |
| `imp-130.ts` | `IMP-130` |
| `imp-131.ts` | `IMP-131` |
| `imp-132.ts` | `IMP-132` |
| `imp-133.ts` | `IMP-133` |
| `imp-134.ts` | `IMP-134` |
| `imp-136.ts` | `IMP-136` |
| `imp-137.ts` | `IMP-137` |
| `imp-138.ts` | `IMP-138` |
| `imp-139.ts` | `IMP-139` |
| `imp-140.ts` | `IMP-140` |
| `imp-141.ts` | `IMP-141` |
| `imp-142.ts` | `IMP-142` |
| `imp-143.ts` | `IMP-143` |
| `imp-144.ts` | `IMP-144` |
| `imp-145.ts` | `IMP-145` |
| `imp-146.ts` | `IMP-146` |
| `imp-147.ts` | `IMP-147` |
| `imp-148.ts` | `IMP-148` |
| `imp-149.ts` | `IMP-149` |
| `imp-150.ts` | `IMP-150` |
| `imp-151.ts` | `IMP-151` |
| `imp-152.ts` | `IMP-152` |
| `imp-153.ts` | `IMP-153` |
| `imp-154.ts` | `IMP-154` |
| `imp-155.ts` | `IMP-155` |
| `imp-310.ts` | `IMP-310` |
| `imp-311.ts` | `IMP-311` |
| `imp-312.ts` | `IMP-312` |
| `imp-313.ts` | `IMP-313` |
| `imp-314.ts` | `IMP-314` |
| `imp-315.ts` | `IMP-315` |
| `imp-317.ts` | `IMP-317` |
| `imp-318.ts` | `IMP-318` |
| `imp-319.ts` | `IMP-319` |
| `imp-320.ts` | `IMP-320` |
| `imp-321.ts` | `IMP-321` |
| `imp-322.ts` | `IMP-322` |
| `imp-323.ts` | `IMP-323` |
| `imp-325.ts` | `IMP-325` |
| `imp-326.ts` | `IMP-326` |
| `imp-327.ts` | `IMP-327` |
| `imp-328.ts` | `IMP-328` |
| `imp-330.ts` | `IMP-330` |
| `imp-331.ts` | `IMP-331` |
| `imp-332.ts` | `IMP-332` |
| `imp-333.ts` | `IMP-333` |
| `imp-334.ts` | `IMP-334` |
| `imp-335.ts` | `IMP-335` |
| `imp-336.ts` | `IMP-336` |
| `imp-337.ts` | `IMP-337` |
| `imp-338.ts` | `IMP-338` |
| `imp-339.ts` | `IMP-339` |
| `imp-340.ts` | `IMP-340` |
| `imp-341.ts` | `IMP-341` |
| `imp-342.ts` | `IMP-342` |
| `imp-343.ts` | `IMP-343` |
| `imp-344.ts` | `IMP-344` |
| `imp-345.ts` | `IMP-345` |
| `imp-346.ts` | `IMP-346` |
| `imp-347.ts` | `IMP-347` |
| `imp-348.ts` | `IMP-348` |
| `imp-349.ts` | `IMP-349` |
| `imp-350.ts` | `IMP-350` |
| `imp-351.ts` | `IMP-351` |
| `imp-352.ts` | `IMP-352` |
| `imp-353.ts` | `IMP-353` |
| `imp-354.ts` | `IMP-354` |
| `imp-355.ts` | `IMP-355` |
| `imp-356.ts` | `IMP-356` |
| `imp-357.ts` | `IMP-357` |
| `imp-358.ts` | `IMP-358` |
| `imp-359.ts` | `IMP-359` |
| `imp-360.ts` | `IMP-360` |
| `imp-369.ts` | `IMP-369` |
| `imp-370.ts` | `IMP-370` |
| `imp-371.ts` | `IMP-371` |
| `imp-372.ts` | `IMP-372` |
| `imp-373.ts` | `IMP-373` |
| `imp-374.ts` | `IMP-374` |
| `imp-375.ts` | `IMP-375` |
| `imp-376.ts` | `IMP-376` |
| `imp-377.ts` | `IMP-377` |
| `imp-378.ts` | `IMP-378` |
| `imp-379.ts` | `IMP-379` |
| `imp-380.ts` | `IMP-380` |
| `imp-381.ts` | `IMP-381` |
| `imp-382.ts` | `IMP-382` |
| `imp-383.ts` | `IMP-383` |
| `imp-384.ts` | `IMP-384` |
| `imp-385.ts` | `IMP-385` |
| `imp-386.ts` | `IMP-386` |
| `imp-387.ts` | `IMP-387` |
| `imp-388.ts` | `IMP-388` |
| `imp-389.ts` | `IMP-389` |
| `imp-392.ts` | `IMP-392` |
| `imp-393.ts` | `IMP-393` |
| `imp-394.ts` | `IMP-394` |
| `imp-395.ts` | `IMP-395` |
| `imp-396.ts` | `IMP-396` |
| `imp-397.ts` | `IMP-397` |
| `imp-398.ts` | `IMP-398` |
| `imp-399.ts` | `IMP-399` |
| `imp-400.ts` | `IMP-400` |
| `imp-401.ts` | `IMP-401` |
| `imp-402.ts` | `IMP-402` |
| `imp-403.ts` | `IMP-403` |
| `imp-404.ts` | `IMP-404` |
| `imp-406.ts` | `IMP-406` |
| `imp-407.ts` | `IMP-407` |
| `imp-408.ts` | `IMP-408` |
| `imp-409.ts` | `IMP-409` |
| `imp-410.ts` | `IMP-410` |
| `imp-411.ts` | `IMP-411` |
| `imp-412.ts` | `IMP-412` |
| `imp-414.ts` | `IMP-414` |
| `imp-415.ts` | `IMP-415` |
| `imp-416.ts` | `IMP-416` |
| `imp-417.ts` | `IMP-417` |
| `imp-418.ts` | `IMP-418` |
| `imp-419.ts` | `IMP-419` |
| `imp-420.ts` | `IMP-420` |
| `imp-421.ts` | `IMP-421` |
| `imp-422.ts` | `IMP-422` |
| `imp-423.ts` | `IMP-423` |
| `imp-424.ts` | `IMP-424` |
| `imp-425.ts` | `IMP-425` |
| `imp-426.ts` | `IMP-426` |
| `imp-427.ts` | `IMP-427` |
| `imp-428.ts` | `IMP-428` |
| `imp-429.ts` | `IMP-429` |
| `imp-431.ts` | `IMP-431` |
