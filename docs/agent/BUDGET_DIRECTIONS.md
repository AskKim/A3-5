# Which build a bundle number came from

## PART 1 — FOR HUMANS

Two chats quoted "boot" as 1,213 and 1,214 KiB and both were right, because they measured different
builds. The same thing happened to the biggest chunk: a local build says 372 KiB and fails its 371 KiB
ceiling, the Merge Train says 372 KiB and passes its 372 KiB ceiling. Neither is lying. The local build
is the **keeper** build; the train builds the **dev preview**, which carries the Admin cluster.

What the train does, in its own lines:

- `scripts/merge-train.ts:183` — `{ label: 'verify:bundle-budget', cmd: 'npm', args: ['run', 'verify:bundle-budget'] }`. So yes, the train runs a ceiling check.
- `scripts/verify-bundle-budget.ts:66` — `npx vite build --base <base>`, with `GITHUB_REPOSITORY` set and `DEV_PAGES_REPO` passed by `.github/workflows/land-queue.yml:134`. That combination is the dev preview: 118 chunks, base `/A3-5/`.
- `scripts/chunk-budget.json:43` — `devPreview.largestChunkKiB` 372, the number that build is compared against.
- `scripts/chunk-budget.json:51` — the keeper `largestChunkKiB` 371, the number a local build is compared against.
- `grep verify:chunks scripts/gates.json` returns nothing: no gate builds a `dist/` and checks these ceilings.

So a run of `npm run build && npm run verify:chunks` in a checkout measures the keeper build (112
chunks, base `/`) and fails today: the entry chunk is 380,378 B, which is 372 KiB after rounding up.
The same tree, twice, at base `/A3-5/` gave byte-identical output (`sha256 2b910fb86d44…`, 380,378 B),
so the number is deterministic; the direction is what differs. The train's landing at `fe4ce3b01`
passed because it measured the dev preview's 372 KiB against the dev preview's 372 KiB ceiling.

The consequence is a hole, not a bug: the keeper ceilings are enforced by nothing in CI, so a
keeper-direction regression can land green. `docs/plans/workorder-keeper-budget-direction.yaml` row K2
asks the owner to choose between a keeper-direction step in the train and a recorded keeper number,
with the numbers above as evidence.

## PART 2 — FOR AI / DEVELOPERS

Quote a size with three things: direction (keeper or dev preview), base path (`/` or `/<repo>/`), and
the command that measured it. Without all three the number cannot be compared with a ceiling, because
`scripts/chunk-budget.json` holds two blocks and they carry different numbers.

| Build | Direction | Base | Env | Chunks | Largest | Ceiling used | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `npm run build` then `verify:chunks` | keeper | `/` | none | 112 | 372 KiB (380,378 B) | 371 | FAIL |
| `verify:bundle-budget` run locally | keeper | `/A3-5/` | no `DEV_PAGES_REPO` | 112 | 372 KiB | 371 | FAIL |
| Merge Train and Pages deploy | dev preview | `/A3-5/` | `GITHUB_REPOSITORY`, `DEV_PAGES_REPO` | 118 | 372 KiB | 372 | PASS |

The train's step is real; what it measures is the deploy's build, which is the dev preview. A keeper
number can therefore be red while the train is green — see K2 for the question and its acceptance.
Do not "fix" a keeper failure by re-recording a dev-preview number, and do not compare a keeper
measurement with `devPreview.*`.
