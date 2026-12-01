# `src/domain/improvements/prose/` — One Prose Module Per Entry

`summary`, `userIntent` and `restorePlaybook` live here, not in the entry modules: the registry
is loaded at boot, so prose kept in it would ride in the data chunk. `index.ts` and this README
are generated:

```bash
npm run regen:entries   # rewrite index.ts and this README from the modules here
npm run verify:entries  # fail on drift, inline prose or a prose module with no entry
```

A new entry is two files — `../entries/imp-<NNN>.ts` for the code side, and `imp-<NNN>.ts` here
exporting `PROSE_IMP_<NNN>: ImprovementProse` — then `npm run regen:entries`. Frozen legacy
parts still carry their prose inline until their own slice of the handoff moves it.

| File | Entry |
| --- | --- |
| `index.ts` | The generated import list (`IMPROVEMENTS_PROSE`). |
| `imp-001.ts` | `IMP-001` |
| `imp-002.ts` | `IMP-002` |
| `imp-003.ts` | `IMP-003` |
| `imp-004.ts` | `IMP-004` |
| `imp-005.ts` | `IMP-005` |
| `imp-006.ts` | `IMP-006` |
| `imp-007.ts` | `IMP-007` |
| `imp-008.ts` | `IMP-008` |
| `imp-009.ts` | `IMP-009` |
| `imp-010.ts` | `IMP-010` |
| `imp-011.ts` | `IMP-011` |
| `imp-012.ts` | `IMP-012` |
| `imp-013.ts` | `IMP-013` |
| `imp-014.ts` | `IMP-014` |
| `imp-015.ts` | `IMP-015` |
| `imp-016.ts` | `IMP-016` |
| `imp-017.ts` | `IMP-017` |
| `imp-018.ts` | `IMP-018` |
| `imp-019.ts` | `IMP-019` |
| `imp-020.ts` | `IMP-020` |
| `imp-021.ts` | `IMP-021` |
| `imp-022.ts` | `IMP-022` |
| `imp-023.ts` | `IMP-023` |
| `imp-024.ts` | `IMP-024` |
| `imp-025.ts` | `IMP-025` |
| `imp-026.ts` | `IMP-026` |
| `imp-027.ts` | `IMP-027` |
| `imp-028.ts` | `IMP-028` |
| `imp-029.ts` | `IMP-029` |
| `imp-030.ts` | `IMP-030` |
| `imp-031.ts` | `IMP-031` |
| `imp-032.ts` | `IMP-032` |
| `imp-033.ts` | `IMP-033` |
| `imp-034.ts` | `IMP-034` |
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
