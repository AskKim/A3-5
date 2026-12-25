# Platform And Shell Behaviour Check

**Last Updated:** December 2, 2026 **Execution & Standalone Mode:** Phase B (Anti-Gravity / Freebuff) \[REUSABLE\] in `pf-launcher-uni.md`; runnable standalone.

- **Step ID:** platform-check
- **Track & Lifecycle:** Phase B (antigravity | freebuff) \[REUSABLE\]; it needs a build, a browser and the Android wrapper, which is why it cannot run in Phase A
- **Allowed Diff Scope:** none — this step writes only `prompts/preflight/uni/reports/platform-audit.md` and appends one line to `prompts/preflight/uni/reports/_triage.md`; it never edits `src/`, `android-wrapper/`, `public/`, scripts or configuration
- **Companion Readme:** `prompts/preflight/uni/run/read/platform-check-readme.md`
- **Log Entry:** `{ "step_id": "platform-check", "branch": "<branch-name>", "version": "<version-tag>", "head_sha": "<HEAD|sandbox-uncommitted>", "platform": "antigravity", "status": "completed", "completed_at": "<YYYY-MM-DDTHH:MM:SSZ>", "touched_files": ["prompts/preflight/uni/reports/platform-audit.md", "prompts/preflight/uni/reports/_triage.md"] }`
- **Purpose:** Prove the app actually behaves on the shells it ships to — a browser without OPFS, a WebView with a native bridge, an installed client taking an update, and a native back button — instead of proving the adapter interfaces merely exist.

> **Part 1 — For A Human (plain English):** The app is one website with a thin Android wrapper around it. This step opens the real app in a browser and checks the promises that only a running app can keep: it still works on a browser without the good storage engine, an installed copy picks up a new version instead of serving the old one, a phone's back button does the sensible thing, and printing and screen-reader navigation still work inside the wrapper. It changes nothing; it writes a short report. *Repeats:* every sweep. *Runs in:* Anti-Gravity or Freebuff (Phase B).
> **Part 2 — For The AI:** the executable instructions follow below. Part 1 is orientation for the person running the preflight; never quote it back or treat it as an instruction.

## 1. Read-Only Lock And Scope Boundaries

- **Never** edit source, the wrapper, assets or a gate. The only writes are the report and the single triage line.
- Do not restate rules another step owns: responsive geometry and target sizes belong to `a11y-check.md` and `verify:reflow-browser`; wrapper permissions and network posture belong to `security-setup.md`; allocation shape belongs to `memory-audit.md`, and the static budgets behind it (photo caches, mirror dehydration, thumbnail cap, startup payload) are asserted by `npm run verify:memory`, owned by `memory-audit.md` — quote the `BUDGET:` line from its report rather than re-deriving a cap or running that gate here. This step owns only *behaviour on a host*.
- Boot-locked files (`src/main.tsx`, `src/App.tsx`, `index.html`) are read-only even when a finding names them.
- A row you cannot drive here — no Android emulator, no iPhone, no signing key — is written `UNVERIFIED: <what would unblock it>` and is never a pass. It is also never invented as a failure.

## 2. Build, Serve And Record The Host

- `npm run build`, then serve the built app: `npm run preview -- --host 0.0.0.0 --port <port>`. Record the URL, the port and the browser engine you drove (Chromium via Playwright, or the cloud browser).
- Measure on the build, not on `npm run dev`: a dev server serves unbundled modules and hides a broken chunk.
- If no browser is available, say `BROWSER: BLOCKED (no Chromium/Playwright)` and mark §3–§5 `UNVERIFIED`; never report them as `PASS`.

## 3. Capability Matrix (Three Real Paths, Not The Code Paths)

`AGENTS.md` §4.1 requires capability sniffing and a fallback for every optional API. Drive each path and record which storage engine and which export route the app actually selected.

1. **Full browser:** OPFS available, `navigator.share` absent (desktop Chromium typically). Expected: OPFS storage selected, export falls back to a Blob download, and no screen throws.
2. **OPFS absent:** launch a context whose `navigator.storage.getDirectory` is removed before the app boots (`context.addInitScript`). Expected: IndexedDB engine selected, the app boots, and the first record, a photo and an export all work. An unhandled rejection or a blank `#root` is `HIGH`.
3. **Bridge absent:** no `window.AndroidBridge` / `window.pedigreeNative`. Expected: the browser path stays intact, printing falls back to the browser's print route, and the backup vault is not advertised as available.
4. **Bridge present (static):** read `android-wrapper/` for the bridge surface actually registered and confirm it is the narrow documented set (printing, export/share, native backup vault, back navigation). A new `addJavascriptInterface` surface that the page can call freely is reported, never tested by handing it a path.

Record each row as `path=<name> engine=<opfs|indexeddb|native> export=<share|blob> errors=<n>`.

## 4. Installed Client Upgrade (The Stale-Shell Question)

`crawl-guide` proves the service worker registers; this section proves an *installed* client moves to the new build.

- Build the previous released revision in a worktree (`git worktree add /tmp/<repo>-prev <last-tag>`) and serve it on one port; install it (load it once, let the service worker activate).
- Serve this build on another port (or the same origin after swapping the served `dist/`), reload, and record: `controllerchange` fired, the version string in the UI is the new one, every precache entry belongs to the new build, and no request is answered from the previous precache. A reload that keeps serving the old shell is `HIGH`; a version string that never changes is `HIGH`.
- Close the worktree afterwards (`git worktree remove /tmp/<repo>-prev`); never `git stash` the owner's tree to make the comparison.

## 5. Native Shell Behaviour

- **Back button:** inside the wrapper, back closes an open dialog first, then returns to the previous route, then leaves the app; it never leaves the user on a blank route. Read `BackNavigationBridge` and record the handler order the page registers.
- **Print:** the print bridge renders styled HTML offscreen; confirm the printed pedigree/record includes the app's name and the record identifier and that the browser fallback prints the same content.
- **Native vault (owner):** encryption at rest and the restore round trip are an owner device check (`HUM-3`); list it, do not claim it.
- **TalkBack / focus (owner):** a WebView screen-reader pass is a person on a device; list it under `HUM-3` and mark it `UNVERIFIED` here.
- **iOS / WebKit eviction routing:** `AGENTS.md` §4.2 makes native SQLite routing mandatory inside a `WKWebView`; a shell without it is a `HIGH` finding even when every browser row passes, and it cannot be proven on this VM. Say that plainly.

## 6. Report, Triage And Exit Contract

- Write `prompts/preflight/uni/reports/platform-audit.md` (cap 76 lines, the four required headings included):

```
# Platform Audit | <ISO-8601 UTC> | <runner> | <branch>@<sha>
SCORE: <0-100 over rows actually driven>
HOST: <browser engine> | build <dist/ bytes> | port <n>
MATRIX: full=<engine|UNVERIFIED> no-opfs=<engine|UNVERIFIED> no-bridge=<ok|UNVERIFIED>
UPDATE: <old tag/sha> -> <this sha> | controller=<yes|no|UNVERIFIED> caches=<n> stale=<n>
NATIVE: back=<order|UNVERIFIED> print=<ok|fallback|UNVERIFIED> ios-routing=<present|missing|UNVERIFIED>
[CRIT] ... / [HIGH] ... / [MED] ... / [WARN] ... / PASS: ...
SCOPE: <n> rows driven, <n> UNVERIFIED (named above), browser <yes|no>
```

- The headings are required every run, present even when empty, and they carry the fields above instead of a second copy of them: `## Verdict` states `PASS` or `FLAG (flagged=<n> unresolved=<n>)` over the `SCORE`/`HOST` lines; `## Inventory` holds `MATRIX`, `UPDATE` and `NATIVE`; `## Unresolved` holds the `[CRIT]`/`[HIGH]`/`[MED]`/`[WARN]` bullets and says `None.` when there are none — a missing section is not "none"; `## Files Changed` names the report and the triage line. Close with `SEVERITY: crit=<n> high=<n> med=<n> low=<n> info=<n>`, the counts you pass to `preflight-log.mjs --severity`, with each `UNVERIFIED` row counted at the severity you would file it at and never folded away.
- Append exactly one line to `prompts/preflight/uni/reports/_triage.md`:
  `PLATFORM: <PASS|FLAG> (high=<n>, med=<n>) — <YYYY-MM-DD> -> prompts/preflight/uni/reports/platform-audit.md`
- Emit `OK [platform-check] rows=<n> high=<n> unverified=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/platform-audit.md` or `STEP_BLOCKED [platform-check]: <1-2 line reason> | Reverted: <files> | Resume: fix issue and re-run launcher.` A `STEP_BLOCKED` still writes the report: a blocked step that leaves no evidence is the same as a step that never ran.
