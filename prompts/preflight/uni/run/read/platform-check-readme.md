# Platform Check Readme

**Step prompt:** `prompts/preflight/uni/run/platform-check.md` · **Phase:** B · **Runs in:** Anti-Gravity or Freebuff

## Part 1: Plain-English Guide

The app is one website plus a thin Android wrapper, and a lot of its promises only hold on a real machine: it works on a browser that lacks the preferred storage engine, an installed copy picks up a new version instead of serving the old one, the phone's back button does something sensible, and printing and screen-reader navigation still work inside the wrapper.

This step opens the built app and checks those promises. It drives three real paths — a full browser, a browser with the good storage engine removed, and a browser with no native bridge — and records which engine and export route the app chose in each. Then it takes the previous release, installs it, swaps in this build, and records whether the installed copy really moved to the new version or kept serving the old shell. Finally it reads the wrapper's back button and print bridge, and names the device-only checks (TalkBack, the encrypted native vault) as rows only a person can sign.

It changes nothing and writes one report. Anything it cannot prove here — no Android emulator, no iPhone, no signing key — is marked `UNVERIFIED`, never passed.

## Part 2: Technical Reference

- **Read-only audit.** Writes only `prompts/preflight/uni/reports/platform-audit.md` plus one `_triage.md` line. No source, wrapper or asset is edited; boot-locked files stay read-only even when a finding names them. The report is written every run, a blocked one included, with the required headings `## Verdict`, `## Inventory`, `## Unresolved` (an explicit `None.` when clear), `## Files Changed` and a closing `SEVERITY:` line matching the counts passed to `preflight-log.mjs --severity`.
- **Measure the build:** `npm run build`, then `npm run preview -- --host 0.0.0.0 --port <n>`. A dev server hides a broken chunk, so it is not the surface measured here.
- **Capability paths:** full browser (OPFS + Blob export); OPFS removed via `context.addInitScript` (IndexedDB must be selected and everything must still work); no native bridge (browser paths intact, print falls back); and a static read of the registered `addJavascriptInterface` surface, which must stay the narrow printing/export/vault/back set.
- **Installed-client upgrade:** build the previous tag in a worktree (`git worktree add`), install it, serve this build, then record `controllerchange`, the new version string, and that every precache entry belongs to the new build. Never `git stash` the owner's tree to make the comparison.
- **Native rows:** back-button handler order, print bridge content, iOS/WebKit native-SQLite routing (`AGENTS.md` §4.2, which cannot be proven on this VM), TalkBack and the encrypted native vault (`HUM-3`).
- **Boundaries:** responsive geometry and target sizes belong to `a11y-check` (owner of `verify:reflow-browser`); wrapper permissions and network posture belong to `security-setup`; allocation shape and `verify:memory` belong to `memory-audit` (quote its `BUDGET:` line). This step owns behaviour on a host.
- **Exit:** `OK [platform-check] rows=<n> high=<n> unverified=<n> severity=crit<n>/high<n>/med<n>/low<n>/info<n> report=prompts/preflight/uni/reports/platform-audit.md`, and one dated `PLATFORM:` triage line.
