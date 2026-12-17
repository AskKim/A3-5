# DEPLOY-CHUNKS-BUDGET-1 — Admin-only icons pushed boot over 1217 KiB

## PART 1 — FOR HUMANS

**Base:** `origin/main` `49afd1f08` on 2026-12-17; merged with `origin/main` `55d0b5f6e` before
landing. **Defect:** Deploy to GitHub Pages run `49982255876`, job `154066030206` ("build"),
failed at `verify:chunks` on the dev preview build (base `/A3-5/`): boot closure was 1218 KiB
against the 1217 KiB budget.

**Why it failed on Deploy but passed locally.** The unmodified tree without
`VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` measured boot `1,246,189 B = 1216.981 KiB` (reported as
1217 KiB), only 19 B under the `1,246,208 B` ceiling. Setting a deploy-like 72-character
`VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` inlines those bytes into `pedigreeAppWiring` and raised the
same tree to `1,246,261 B = 1217.052 KiB`, reported as 1218 KiB and failed by 53 B. The budget was
already at its edge: `devPreview.margin` said the next Admin change must find its own room rather
than raise `bootAllowanceKiB`.

**What changed.** Ten lucide icons imported only by the Admin cluster — `CircleDot`, `Flame`,
`FolderTree`, `Gauge`, `LifeBuoy`, `Play`, `ScanEye`, `ScrollText`, `Workflow` and `ClipboardCopy` —
were replaced with icons the rest of the app already loads (`Circle`, `AlertTriangle`,
`FileCode2`, `Lightbulb`, `Activity`, `HelpCircle`, `Eye`, `FileText`, `ClipboardList` and `Copy`).
No allowance, ceiling or budget number was raised. `vendor-icons` fell from `43,873 B` to
`40,990 B` (−2,883 B), and the entry chunk fell 1 B on the pre-merge fix tree (`379,436 B` →
`379,435 B`); the same deploy-like build measured boot
`1,243,377 B = 1214.235 KiB` (reported as 1215 KiB), **2,831 B under the unchanged 1,246,208 B
ceiling**. On the merged tree with `origin/main` `55d0b5f6e` the same deploy-like build measured
boot `1,243,385 B = 1214.243 KiB` (reported as 1215 KiB), **2,823 B under** the unchanged ceiling,
with the entry chunk at `379,443 B` (+7 B against base; the +8 B from main's `useKeyboardInset`
fix landed in the entry chunk).

**Before and after on the dev preview build** (base `/A3-5/`, `GITHUB_REPOSITORY` and
`DEV_PAGES_REPO` set, `VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID` set to the 72-character test ID):

| Measure | Before | After |
| --- | --- | --- |
| `verify:chunks` boot line | 25 chunks / 1218 KiB | 25 chunks / 1215 KiB |
| Boot closure bytes | 1,246,261 B (1217.052 KiB) | 1,243,385 B (1214.243 KiB, merged tree) |
| Ceiling / headroom | 1,246,208 B / 53 B over | 1,246,208 B / 2,823 B under |
| `vendor-icons` | 43,873 B | 40,990 B |
| Entry chunk | 379,436 B | 379,443 B (merged tree) |
| `verify:chunks` verdict | FAIL (boot size) | PASS |

The normal env build also moved from boot 1217 KiB to 1215 KiB. The keeper build (base `/`),
which omits Admin, remained within its 1213 KiB keeper ceiling at boot 1212 KiB. The 4 KiB
`devPreview.bootAllowanceKiB` is unchanged.

**Regression guard.** `src/components/__tests__/adminClusterIcons.test.ts` scans the Admin cluster's
source files and fails when one imports a `lucide-react` icon that no other source file imports.
Run red first on the unmodified tree, it failed naming the ten Admin-only icons; after the edits it
passed. That keeps a new Admin-only icon from silently joining the boot `vendor-icons` chunk again.

**Seen in the browser.** Built dev preview served at base `/A3-5/` with the Admin module active.
Admin at 390 × 844 and 1280 × 900: no horizontal overflow (`scrollWidth` equals `innerWidth` on
Admin; table sub-panels scroll inside their own boxes), all replaced door and heading icons render.
Storage Stress and Lost & Found checked at both widths; Prompts Directory and Suggestion Backlog
breadcrumbs checked at 390; Hide Module Helper expanded checked at 390; Workflows checked at 1280;
all changed child routes measured without page overflow at both widths. No app runtime console
errors; the preview-host `manifest.webmanifest` 403 and the injected Cloudflare beacon CSP block are
preview-host artifacts, not the app.

## PART 2 — FOR AI / DEVELOPERS

**Reproduction commands.** From a clean `origin/main` `49afd1f08` tree:

```bash
GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 \
VITE_GOOGLE_CALENDAR_OAUTH_CLIENT_ID=123456789012-abcdefghijklmnopqrstuvwxyz123456.apps.googleusercontent.com \
npx vite build --base /A3-5/
GITHUB_REPOSITORY=AskKim/A3-5 DEV_PAGES_REPO=AskKim/A3-5 npx tsx scripts/verify-chunk-graph.ts
```

Before the fix: exit 1, `boot 25 chunks / 1218 KiB`, then:

```text
[verify:chunks] FAIL — 1 bundle budget failure(s):
  - boot closure size: 1218KiB exceeds the 1217KiB budget — biggest file: index-DplfaKbR.js (371 KiB)
```

After the fix: exit 0, `115
chunks, 673 static edges, 0 distinct cycle(s)`, `largest code chunk 371 KiB`, `precache 130 entries
/ 4401 KiB`, `boot 25 chunks / 1215 KiB`, `PASS — no new circular chunk imports, every bundle
budget held.`

**Files changed (app and guard):**

- `src/components/AdminScreen.tsx` — `Flame` → `AlertTriangle`, `LifeBuoy` → `HelpCircle`,
  `ScrollText` → `FileText`, `Workflow` → existing `ClipboardList`.
- `src/components/AdminWorkflowsScreen.tsx` — `Workflow` → `ClipboardList`.
- `src/components/StorageStressPage.tsx` — `Flame` → existing `AlertTriangle`, `Gauge` →
  `Activity`.
- `src/components/PromptsDirectoryScreen.tsx` — `FolderTree` → existing `FileCode2` in the
  breadcrumb; `Archive` was already used elsewhere.
- `src/components/SuggestionsBacklogScreen.tsx` — `FolderTree` → existing `Lightbulb` in the
  breadcrumb.
- `src/components/LostAndFoundPage.tsx` — `LifeBuoy` → `HelpCircle`, `Play` → `Eye`.
- `src/components/RunPage.tsx` — `CircleDot` → `Circle` in the plan card icon prop.
- `src/components/ModuleMaintenanceSection.tsx` — `ScanEye` → `Eye`, `ClipboardCopy` → `Copy`.
- `src/components/UiItemSwitchesSection.tsx` — `ClipboardCopy` → `Copy`.
- `src/components/__tests__/adminClusterIcons.test.ts` — new static guard. It walks non-test
  source files under `src/`, parses named imports from `lucide-react`, and asserts every icon
  imported by the listed Admin-cluster files is also imported outside that cluster.

**Other files changed:** `scripts/chunk-budget.json` (`devPreview.reason` appended and
`devPreview.margin` updated to record the freed room; no numeric budget field changed),
`docs/agent/team/LANDED.md`, this state page, `docs/README.md`, `docs/agent/README.md`, one
`chats` wire entry, and the generated `KNOWLEDGE_BASE.md` / preflight outputs if their generators
changed them. No gate, allowance, ceiling, deploy workflow, release branch or live repo was touched.

**Checks run on the changed tree:**

- `npx tsc --noEmit` — clean.
- `npx vitest run` on `adminClusterIcons.test.ts` plus the Admin cluster render tests
  (`adminScreen`, `adminWorkflowsScreen`, `moduleMaintenanceSection`, `hideModuleHelperPage`,
  `moduleReferenceScreen`, `storageStressPage.render`, `lostAndFoundPage`,
  `promptsDirectoryScreenFlows`, `suggestionsBacklogWorkflows`, `suggestionsIdeasPort`,
  `humanAttentionRegisterPage`, `moduleOwnershipInventory`) — 13 files, 94 tests passed.
- `npm run verify:bundle-budget` — PASS in both directions: dev preview (base `/A3-5/`) 115 chunks
  / 673 edges / 371 KiB / 130 precache entries / 4400 KiB / boot 25 chunks / 1215 KiB; keeper
  (base `/`) 108 chunks / 630 edges / 370 KiB / 128 precache entries / 4397 KiB / boot 25 chunks /
  1212 KiB.
- `npm run verify:gates`, `npm run preflight:lint`, `npm run preflight:gen`,
  `npm run verify:landing-tree`, `npm run verify:merge-integrity`, `npm run verify:knowledge-base`,
  `npm run verify:wire`, `npm run verify:wire-index`, `npm run audit:docs -- --check`,
  `npm run check:doc-claims` and `npm run verify:agent-doc-links` — see the landing report for
  final status.
