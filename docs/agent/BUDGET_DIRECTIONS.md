# Which build a bundle number came from

## PART 1 — FOR HUMANS

Two chats quoted "boot" as 1,213 and 1,214 KiB and both were right, because they measured different
builds. The same thing happened to the biggest chunk: a local build says 372 KiB and fails its 371 KiB
ceiling, the Merge Train says 372 KiB and passes its 372 KiB ceiling. Neither is lying. The local build
is the **keeper** build; the train builds the **dev preview**, which carries the Admin cluster.

What the train does, in its own lines:

- `scripts/merge-train.ts` — `{ label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget'] }`. So yes, the train runs a ceiling check.
- `scripts/verify-bundle-budget.ts` — `budgetDirections()`: two builds, both measured before the merge is pushed. The dev preview is `npx vite build --base /<repo>/` with `DEV_PAGES_REPO` naming this repo (the identity `.github/workflows/land-queue.yml` passes); the keeper is `npx vite build --base /` with `DEV_PAGES_REPO` removed from the child environment.
- `scripts/chunk-budget.json` — `devPreview.*` is the number the preview build is compared against; the top-level numbers are the keeper's.

The keeper direction used to be measured only by CI, after the merge, so a keeper regression landed
green and was found on the next run. Both directions are measured now — by this step before the push,
and by the `build-size` job in CI, which runs beside the cheap gates rather than behind them — and
each failure line names its direction, so a quarantine reason cannot be read against the wrong block.

## PART 2 — FOR AI / DEVELOPERS

Quote a size with three things: direction (keeper or dev preview), base path (`/` or `/<repo>/`), and
the command that measured it. Without all three the number cannot be compared with a ceiling, because
`scripts/chunk-budget.json` holds two blocks and they carry different numbers.

| Build | Direction | Base | Env | Chunks | Largest | Ceiling used | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `npm run build` then `verify:chunks` | keeper | `/` | none | 112 | 371 KiB | 371 | PASS |
| `verify:bundle-budget`, first build | dev preview | `/A3-5/` | `GITHUB_REPOSITORY`, `DEV_PAGES_REPO` | 118 | 372 KiB | `devPreview.largestChunkKiB` | PASS |
| `verify:bundle-budget`, second build | keeper | `/` | `GITHUB_REPOSITORY`, no `DEV_PAGES_REPO` | 112 | 371 KiB | `largestChunkKiB` | PASS |

The two rows `verify:bundle-budget` prints are the two directions the Merge Train measures on the
tree about to land. The counts in the keeper row are the 2026-12-13 reading and move with the tree;
the ceilings do not. Do not "fix" a keeper failure by re-recording a dev-preview number, and do not
compare a keeper measurement with `devPreview.*`.
