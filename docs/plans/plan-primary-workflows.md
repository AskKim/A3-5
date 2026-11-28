# CPP - Primary Workflows Implementation Guide

Created: November 22, 2026 (10:08 PM CST) | Last Edited: November 22, 2026 (10:15 PM CST)

Saved to `docs/plans/plan-primary-workflows.md` on 2026-11-28. **Not started:** no workflow file has been created or modified.

This implementation guide provides complete, copy-paste-ready reusable (workflow_call) GitHub Actions YAML definitions for all 13 Primary ([Priority]) workflows covering Core Pedigree (CP), Community Pedigree Project (CPP), and future repositories.

## Execution checklist (unbuilt)

- [DONE] `.github/workflows/reusable-repo-guard.yml` — unified AI Studio & import guardrail (§1.1). Shipped 2026-11-28: PR-only, `hasOverride` derived from labels, two-dot diff against the PR base, the fixed `**` glob matcher, and a `check-confinement` step enforcing the wrapper boundary (`android-wrapper/`, `apple-wrapper/` hold native code only; `src/` imports no wrapper code).
- [DONE] `.github/workflows/reusable-release.yml` — dual-artifact release pipeline (§1.2). Written 2026-11-28, **not wired** by owner decision; `release.yml` stays the live path. The APK job now builds and stages the web bundle first, which the plan's snippet omitted.
- [DONE] `.github/workflows/reusable-pwa-audit.yml` — static & PWA verification gate (§1.3). Shipped 2026-11-28: manifest icons, `sw.js`, external-URL scan honouring `require-local-only`, and the gzip budget. This repo runs it with `require-local-only: false` because the bundle legitimately links FDA recalls, Google Fonts and Graph/Outlook deeplinks.
- [DONE] `.github/workflows/reusable-build.yml` — parameterized build & typecheck (§2.1). Shipped 2026-11-28 with `NODE_OPTIONS=--max-old-space-size=1536`; the repo override (`typecheck-command: npm run lint`) lives in the caller, not the library.
- [DONE] `.github/workflows/reusable-branch-promote.yml` — branch promotion / release sync (§2.2). Written 2026-11-28, **not wired**; refuses any branch listed in `live-branches` unless `allow-live-target: true`, so a mis-wired caller fails instead of republishing Pages.
- [DONE] `.github/workflows/reusable-paths-filter.yml` — smart change-filter gate (§2.3). Shipped 2026-11-28: diffs `origin/$GITHUB_BASE_REF…HEAD` so a multi-commit PR is seen whole, with `HEAD~1` only as the push/dispatch fallback.
- [DONE] `.github/workflows/reusable-smoke-test.yml` — post-deploy smoke test (§2.4). Shipped 2026-11-28: waits for `navigator.serviceWorker.ready` before cutting the network, so the offline leg tests the cache rather than the network. Wired dispatch-only in `ci-reusable.yml` against the live Pages URL.
- [DONE] `.github/workflows/reusable-android-apk.yml` — conditional Android APK builder (§2.5). Shipped 2026-11-28: stages `dist/` into `app/src/main/assets/www/` before Gradle runs (the plan's snippet assembled an empty shell), and `ci-reusable.yml` runs it only when `android-wrapper/**` changes.
- [DONE] `.github/workflows/reusable-roundtrip-test.yml` — backup & export round-trip (§2.6). Shipped 2026-11-28 and wired, scoped to the five backup/import/export suites rather than the whole unit run: `npm test -- resilienceAndUniversalImport postImportHardening syncAndExports backupVault crmReportsAndBackupSanitization` (5 files, 60 tests, 2.8 s locally), so a round-trip regression is named instead of re-running what `ci.yml` already covers.
- [DONE] `.github/workflows/reusable-schema-guard.yml` — storage schema migration guard (§2.7). Shipped 2026-11-28, wired **advisory** (`version-file: src/storage/webSqliteAdapter.ts`). Diffs against the PR base rather than `HEAD~1`, so a multi-commit PR is seen whole, and reuses the guard's `**` matcher.
- [DONE] `.github/workflows/reusable-pii-scrub.yml` — fixture PII scrubber (§2.8). Shipped 2026-11-28, **not wired**: this repo has no `tests/fixtures` or `public/samples`, so the job would be a guaranteed no-op. It skips missing directories and reports the file count it scanned.
- [DONE] `.github/workflows/reusable-archive-snapshot.yml` — archive snapshot & pruning (§2.9). Shipped 2026-11-28, **not wired**: it creates and deletes tags, which is an owner decision like branch promotion. `dry-run: true` prints the tag it would create and the ones it would prune.
- [DEFERRED] `.github/workflows/reusable-core-sync.yml` — split-repo / core-extract sync (§2.10). **Deferred indefinitely** by owner (2026-11-28): the `/engine` extraction is being decided elsewhere and will not land in this version, so no `SYNC_TOKEN` and no target repository exist.
- [DONE] `.github/workflows/reusable-license-check.yml` — AGPL source-offer & header check (§2.11). Shipped 2026-11-28 and wired: `LICENSE` is AGPL-3.0 and is verified by substring; `check-headers: false` because `src/` carries no SPDX headers, so turning it on today would fail on every file.
- [DONE] `.github/workflows/reusable-actionlint.yml` — workflow linter (§2.12). Shipped 2026-11-28 pinned to actionlint 1.7.12, no reviewdog dependency; verified locally against all 15 workflows (exit 0).
- [DONE] `.github/workflows/reusable-triage-core.yml` — issue-to-release queue & label sync (§2.13). Shipped 2026-11-28, **not wired**: both modes write (a changelog commit, a label sync) and `workflow_call` needs an issue-context caller that does not exist yet.
- [DONE] `.github/workflows/ci-reusable.yml` — thin caller trial (§3). Shipped 2026-11-28 as a parallel workflow on `pull_request` + `workflow_dispatch` only; the existing `ci.yml` is untouched and still gates `main`. Guard, PWA audit and the Android artifact join it in later milestones.

## Notes on this saved copy

- Paste corruption repaired on save: invisible private-use block markers removed, stray table rule / `l` / split-`if` artifacts removed, and the indentation of the §2.4, §2.9 and §2.13 YAML blocks restored. Logic and defaults are otherwise unchanged.
- YAML validated 2026-11-28: all 17 fenced blocks parse cleanly with `js-yaml` 4 (0 failures). Parsing proves structure only — it does not prove GitHub Actions semantics.
- Gaps closed 2026-11-28: §1.1 now derives `hasOverride` from `PR_LABELS` + `ALLOW_LABEL` (as supplied the guard would have thrown `hasOverride is not defined` on the first protected path it saw), and §1.3 now honours `require-local-only` — external URLs fail the job when it is `true` and emit a warning when it is `false`, instead of failing unconditionally.

---

## Architectural Design Pillars

### 1. Reusability (workflow_call & Convention Over Configuration)

- **Centralized Callees, Thin Callers:** Store all `reusable-*.yml` files in a shared `.github/workflows/` library (or central template repository) and invoke them from each site via 15-to-25-line caller files.
- **Sensible Defaults:** Every input declares a safe default (`dist`, `main`, `release`, `android-wrapper`, `AGPL-3.0`) so repositories only override values that differ.
- **Guard-Based Portability:** Steps check `hashFiles(...) != ''` or boolean flags (`build-apk`, `check-confinement`) so identical YAML runs cleanly across plain static sites, React PWAs, and Kotlin WebView APK repositories.

### 2. Memory Management (Low-Footprint Runners & Bounded State)

- **Node.js Heap Caps:** Set `NODE_OPTIONS: "--max-old-space-size=1536"` on build, audit, and test jobs to prevent V8 heap bloat and OOM kills on standard 2-vCPU GitHub runners.
- **Gradle & JVM Memory Discipline:** Enforce `GRADLE_OPTS: "-Dorg.gradle.daemon=false -Dorg.gradle.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=512m -XX:+HeapDumpOnOutOfMemoryError"` so Gradle builds never leave background daemons consuming runner RAM or exceed container memory limits.
- **Shallow Git Clones & Streaming File Scans:** Use `fetch-depth: 1` (or `2` for PR base diffs) everywhere unless full tag history is required, and stream file scans via `find` / `grep` / node streams rather than loading entire directory trees into memory.
- **Bounded Retention & Concurrency:** Apply `concurrency: { group: ..., cancel-in-progress: true }` on branch/PR runs and `retention-days: 5` on intermediate build artifacts.

### 3. Future-Proofing (Forward Compatibility & Zero-Churn Upgrades)

- **Non-Breaking workflow_call Contracts:** Never remove or rename existing inputs or outputs; add new capabilities as optional inputs with backward-compatible defaults.
- **Runtime & Action Version Resilience:** Target `ubuntu-latest` with explicit Node LTS (`node-version: "22"`), Java LTS (`java-version: "17"`), and major action tags (`@v4`/`@v5`) documented with SHA-pinning guidance so runner image updates do not break builds.
- **Decoupled Tooling Hooks:** Delegate app-specific test/migration commands through configurable inputs (`test-command`, `build-command`) rather than hardcoding framework internals inside CI YAML.

## Rollout Precautions & Operational Safeguards

- **Phased Integration Strategy:** Start with two or three high-impact callers first (`reusable-repo-guard.yml`, `reusable-build.yml`, and `reusable-pwa-audit.yml`) to protect `android-wrapper/` and `.github/workflows/` during AI Studio syncs and catch offline/asset issues early before adding extras.
- **Dry-Run & Advisory Tuning Period:** Keep `dry-run: true` and advisory modes active initially so thresholds and path filters can be tuned without accidental disruptions.
- **Resource & Artifact Storage Monitoring:** Watch runner minutes and artifact storage across split/sibling repos (such as Core Pedigree and Community Pedigree Project sharing `android-wrapper/`) using shallow clones (`fetch-depth: 1` where full history is unneeded) and short artifact retention (`retention-days: 5`).
- **Single Source of Truth:** Use a single canonical source for reusable workflows (shared branch or central template repo) rather than copying edits across every site manually.
- **AI Studio & Import Safeguards:** Safeguard AI Studio / external code exports and zip imports against accidental overwrites of native wrappers, license headers, and custom workflows, and verify `main` -> `release` GitHub Pages promotion order so broken builds or mismatched versions do not go live.
- **Least Privilege & Concurrency Control:** Respect least-privilege job `permissions:` and concurrency cancellation (`cancel-in-progress: true`) so rapid pushes or PRs do not waste runner resources or race on branch pushes.
- **Cross-Referencing Documentation:** Cross-reference *Workflow Deployment* for step-by-step development, staging, and deployment notes.

---

## 1. Consolidated Multi-Job Primary Workflows

### 1.1 Unified AI Studio & Import Guardrail (`reusable-repo-guard.yml`)

> **Shipped 2026-11-28 reduced to two checks, at `contents: read`.** Deleted on owner instruction: `auto-format` + `file-globs` (the whitespace normalizer, unused, and the only step needing a write token) and the version-sync step with its `check-android` / `wrapper-dir` inputs (a weaker duplicate of `verify:android`, which `ci.yml` already runs on push and PR). Protected paths with the label override and wrapper confinement remain: neither has a native GitHub equivalent. The snippet below is the original design; the workflow file is authoritative.

```yaml
name: Reusable Repo Guardrail

on:
  workflow_call:
    inputs:
      protected-paths:
        description: Comma-separated globs protected from deletion or unauthorized edits
        type: string
        default: "*-wrapper/**,.github/workflows/**,LICENSE"   # every native shell, present and future
      allow-label:
        description: PR label required to modify protected paths
        type: string
        default: "allow-infra-edit"
      banned-globs:
        description: Comma-separated globs disallowed in repository commits
        type: string
        default: "**/*.zip,**/*.bak,**/.DS_Store,**/Thumbs.db,**/tmp/**"
      check-android:
        description: Verify Android Gradle versionName/versionCode sync
        type: boolean
        default: false
      wrapper-dir:
        description: Path to Android wrapper directory
        type: string
        default: "android-wrapper"
      auto-format:
        description: Normalize CRLF and trailing whitespace on same-repo PRs
        type: boolean
        default: false
      file-globs:
        description: Paths to normalize when auto-format is enabled
        type: string
        default: "src,docs"

permissions:
  contents: write
  pull-requests: read

jobs:
  guard:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - name: Checkout Shallow Diff
        uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - name: Enforce Protected Paths & Banned Globs
        shell: bash
        env:
          PROTECTED_PATHS: ${{ inputs.protected-paths }}
          ALLOW_LABEL: ${{ inputs.allow-label }}
          BANNED_GLOBS: ${{ inputs.banned-globs }}
          PR_LABELS: ${{ join(github.event.pull_request.labels.*.name, ',') }}
        run: |
          node -e '
            const { execSync } = require("child_process");
            const path = require("path");
            const base = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : "HEAD~1";
            try { execSync(`git fetch --depth=1 origin ${process.env.GITHUB_BASE_REF}`, { stdio: "ignore" }); } catch {}
            const diff = execSync(`git diff --name-status ${base}...HEAD`, { encoding: "utf8" }).trim();
            if (!diff) process.exit(0);

            // Glob -> RegExp with real `**` semantics: `**/` spans zero or more directories,
            // a trailing `/**` also matches the directory itself, and `*` never crosses a `/`.
            const globToRegExp = (glob) => {
              const parts = [];
              for (let i = 0; i < glob.length; i++) {
                const c = glob[i];
                if (c === "*") {
                  if (glob[i + 1] === "*") {
                    const atSegmentStart = i === 0 || glob[i - 1] === "/";
                    const atEnd = i + 2 === glob.length;
                    const followedBySlash = glob[i + 2] === "/";
                    if (atSegmentStart && atEnd) {
                      if (parts[parts.length - 1] === "/") parts.pop();
                      parts.push("(?:/.*)?");
                      i += 1;
                    } else if (atSegmentStart && followedBySlash) {
                      parts.push("(?:[^/]+/)*");
                      i += 2;
                    } else {
                      parts.push(".*");
                      i += 1;
                    }
                  } else {
                    parts.push("[^/]*");
                  }
                } else if (c === "?") {
                  parts.push("[^/]");
                } else if ("\\^$.|+()[]{}".includes(c)) {
                  parts.push("\\" + c);
                } else {
                  parts.push(c);
                }
              }
              return new RegExp("^" + parts.join("") + "$");
            };

            const protectedRe = process.env.PROTECTED_PATHS.split(",").filter(Boolean).map(globToRegExp);
            const bannedRe = process.env.BANNED_GLOBS.split(",").filter(Boolean).map(globToRegExp);

            const labels = (process.env.PR_LABELS || "").split(",").map(l => l.trim());
            const hasOverride = labels.includes(process.env.ALLOW_LABEL);

            const violations = [];
            for (const line of diff.split("\n")) {
              const [status, ...rest] = line.split("\t");
              const file = rest[rest.length - 1];
              if (!file) continue;
              if (!hasOverride && protectedRe.some((r) => r.test(file))) {
                violations.push(`Protected path touched without "${process.env.ALLOW_LABEL}": [${status}] ${file}`);
              }
              if (status !== "D" && bannedRe.some((r) => r.test(file))) {
                violations.push(`Banned file pattern added/modified: ${file}`);
              }
            }
            if (violations.length) {
              console.error(violations.join("\n"));
              process.exit(1);
            }
          '

      - name: Verify Package, Manifest & Android Version Sync
        if: ${{ inputs.check-android }}
        shell: bash
        env:
          WRAPPER_DIR: ${{ inputs.wrapper-dir }}
        run: |
          node -e '
            const fs = require("fs");
            if (!fs.existsSync("package.json")) process.exit(0);
            const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
            const gradleFiles = [
              `${process.env.WRAPPER_DIR}/app/build.gradle.kts`,
              `${process.env.WRAPPER_DIR}/app/build.gradle`
            ].filter(fs.existsSync);
            if (!gradleFiles.length) process.exit(0);
            const gradle = fs.readFileSync(gradleFiles[0], "utf8");
            const vName = (gradle.match(/versionName\s*=?\s*["'\'']([^"'\'']+)["'\'']/) || [])[1];
            const vCode = (gradle.match(/versionCode\s*=?\s*(\d+)/) || [])[1];
            if (!vName || !vCode) {
              console.error("Missing versionName or versionCode in Gradle config.");
              process.exit(1);
            }
            if (pkg.version && vName !== pkg.version) {
              console.error(`Version mismatch: package.json=${pkg.version} vs Gradle versionName=${vName}`);
              process.exit(1);
            }
          '

      - name: Normalize CRLF & Trailing Whitespace
        if: ${{ inputs.auto-format && github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository }}
        shell: bash
        env:
          FILE_GLOBS: ${{ inputs.file-globs }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const exts = new Set([".ts", ".tsx", ".js", ".jsx", ".json", ".md", ".yml", ".yaml", ".css", ".html", ".kt"]);
            const walk = (dir) => {
              if (!fs.existsSync(dir)) return;
              for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) walk(full);
                else if (exts.has(path.extname(entry.name))) {
                  const orig = fs.readFileSync(full, "utf8");
                  const clean = orig.replace(/\r\n/g, "\n").replace(/[ \t]+$/gm, "");
                  if (clean !== orig) fs.writeFileSync(full, clean, "utf8");
                }
              }
            };
            process.env.FILE_GLOBS.split(",").map(s => s.trim()).filter(Boolean).forEach(walk);
          '
          if ! git diff --quiet; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git commit -am "chore: normalize line endings and trailing whitespace"
            git push
          fi
```

### 1.2 Unified Release, Packaging & Dual-Artifact Pipeline (`reusable-release.yml`)

```yaml
name: Reusable Dual-Artifact Release

on:
  workflow_call:
    inputs:
      archive-prefix:
        description: Prefix for release zip and APK filenames
        type: string
        required: true
      dist-dir:
        description: Built web output directory
        type: string
        default: "dist"
      build-apk:
        description: Build and attach Android APK alongside web bundle
        type: boolean
        default: false
      wrapper-dir:
        description: Android wrapper directory
        type: string
        default: "android-wrapper"
      gradle-task:
        description: Gradle assemble task
        type: string
        default: "assembleDebug"
      apk-output-glob:
        description: Glob pattern to locate compiled APK
        type: string
        default: "**/build/outputs/apk/**/*.apk"
      prerelease-pattern:
        description: Regex identifying prerelease tags
        type: string
        default: "(alpha|beta|rc)"
      unreleased-file:
        description: Rolling unreleased changelog file to prepend and clear
        type: string
        default: "UNRELEASED.md"
      node-version:
        description: Node.js LTS version
        type: string
        default: "22"
      java-version:
        description: JDK version for Android builds
        type: string
        default: "17"

permissions:
  contents: write

jobs:
  package-web:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1536"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ inputs.node-version }}
          cache: "npm"

      - run: npm ci
      - run: npm run build

      - name: Archive Web Bundle & SHA-256
        shell: bash
        run: |
          mkdir -p release-artifacts
          TAG="${GITHUB_REF_NAME}"
          ZIP_NAME="${{ inputs.archive-prefix }}-${TAG}-web.zip"
          (cd "${{ inputs.dist-dir }}" && zip -qr "../release-artifacts/${ZIP_NAME}" .)
          (cd release-artifacts && sha256sum "${ZIP_NAME}" > "${ZIP_NAME}.sha256")

      - uses: actions/upload-artifact@v4
        with:
          name: web-release-bundle
          path: release-artifacts/*
          retention-days: 5

  package-apk:
    if: ${{ inputs.build-apk }}
    runs-on: ubuntu-latest
    env:
      GRADLE_OPTS: "-Dorg.gradle.daemon=false -Dorg.gradle.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=512m"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - uses: actions/setup-java@v4
        with:
          distribution: "temurin"
          java-version: ${{ inputs.java-version }}

      - uses: gradle/actions/setup-gradle@v4
        with:
          cache-read-only: ${{ github.ref_name != 'main' }}

      - name: Build Android APK & SHA-256
        shell: bash
        run: |
          cd "${{ inputs.wrapper-dir }}"
          chmod +x gradlew
          ./gradlew ${{ inputs.gradle-task }} --no-daemon --max-workers=2
          cd ..
          mkdir -p release-artifacts
          APK_SRC=$(find "${{ inputs.wrapper-dir }}" -path "${{ inputs.apk-output-glob }}" | head -n 1)
          test -n "$APK_SRC"
          APK_NAME="${{ inputs.archive-prefix }}-${GITHUB_REF_NAME}.apk"
          cp "$APK_SRC" "release-artifacts/${APK_NAME}"
          (cd release-artifacts && sha256sum "${APK_NAME}" > "${APK_NAME}.sha256")

      - uses: actions/upload-artifact@v4
        with:
          name: android-release-apk
          path: release-artifacts/*
          retention-days: 5

  publish-release:
    needs: [package-web, package-apk]
    if: ${{ always() && needs.package-web.result == 'success' && (needs.package-apk.result == 'success' || needs.package-apk.result == 'skipped') }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - uses: actions/download-artifact@v4
        with:
          path: collected-artifacts
          merge-multiple: true

      - name: Compile Notes & Publish GitHub Release
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          TAG: ${{ github.ref_name }}
          PRERELEASE_RE: ${{ inputs.prerelease-pattern }}
          UNRELEASED: ${{ inputs.unreleased-file }}
        run: |
          PREV_TAG=$(git describe --tags --abbrev=0 "${TAG}^" 2>/dev/null || echo "")
          RANGE="${PREV_TAG:+${PREV_TAG}..}${TAG}"
          NOTES_FILE=$(mktemp)
          if [ -f "$UNRELEASED" ] && [ -s "$UNRELEASED" ]; then
            cat "$UNRELEASED" >> "$NOTES_FILE"
            echo "" >> "$NOTES_FILE"
          fi
          echo "### Changes" >> "$NOTES_FILE"
          git log "$RANGE" --pretty=format:"- %s (%h)" --no-merges >> "$NOTES_FILE"

          PRERELEASE_FLAG=""
          if [[ "$TAG" =~ $PRERELEASE_RE ]]; then
            PRERELEASE_FLAG="--prerelease"
          fi

          gh release create "$TAG" collected-artifacts/* \
            --title "$TAG" \
            --notes-file "$NOTES_FILE" \
            $PRERELEASE_FLAG
```

### 1.3 Unified Static & PWA Verification Gate (`reusable-pwa-audit.yml`)

```yaml
name: Reusable Static & PWA Verification Gate

on:
  workflow_call:
    inputs:
      dist-dir:
        description: Compiled static directory to audit
        type: string
        default: "dist"
      manifest-path:
        description: Path to built web app manifest
        type: string
        default: "dist/manifest.webmanifest"
      sw-path:
        description: Path to built service worker
        type: string
        default: "dist/sw.js"
      allowed-origins:
        description: Comma-separated allowed external origins (empty = strictly offline)
        type: string
        default: ""
      max-gzip-kb:
        description: Gzipped total bundle size threshold in KB
        type: number
        default: 500
      fail-on-exceed:
        description: Fail job if gzipped bundle size exceeds budget
        type: boolean
        default: false
      require-local-only:
        description: Fail if external script/stylesheet tags exist
        type: boolean
        default: true
      strict-csp:
        description: Enforce strict CSP meta directives
        type: boolean
        default: false
      artifact-name:
        description: Optional prebuilt artifact name to download instead of building
        type: string
        default: ""

permissions:
  contents: read

jobs:
  audit-pwa:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Download Prebuilt Dist Artifact
        if: ${{ inputs.artifact-name != '' }}
        uses: actions/download-artifact@v4
        with:
          name: ${{ inputs.artifact-name }}
          path: ${{ inputs.dist-dir }}

      - name: Build Dist Inline When No Artifact Provided
        if: ${{ inputs.artifact-name == '' }}
        shell: bash
        run: |
          npm ci
          npm run build

      - name: Verify Manifest, Service Worker, External URLs, CSP & Gzip Budget
        shell: bash
        env:
          DIST_DIR: ${{ inputs.dist-dir }}
          MANIFEST_PATH: ${{ inputs.manifest-path }}
          SW_PATH: ${{ inputs.sw-path }}
          ALLOWED_ORIGINS: ${{ inputs.allowed-origins }}
          MAX_GZIP_KB: ${{ inputs.max-gzip-kb }}
          FAIL_ON_EXCEED: ${{ inputs.fail-on-exceed }}
          REQUIRE_LOCAL: ${{ inputs.require-local-only }}
          STRICT_CSP: ${{ inputs.strict-csp }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const zlib = require("zlib");
            const dist = process.env.DIST_DIR;
            const errors = [];

            // 1. Manifest & Icon Integrity
            if (fs.existsSync(process.env.MANIFEST_PATH)) {
              const m = JSON.parse(fs.readFileSync(process.env.MANIFEST_PATH, "utf8"));
              for (const key of ["name", "short_name", "start_url", "display", "icons"]) {
                if (!m[key]) errors.push(`Manifest missing required field: ${key}`);
              }
              for (const icon of m.icons || []) {
                const iconFile = path.join(dist, icon.src.replace(/^\.?\//, ""));
                if (!fs.existsSync(iconFile)) errors.push(`Missing manifest icon file: ${icon.src}`);
              }
            } else {
              errors.push(`Manifest not found at ${process.env.MANIFEST_PATH}`);
            }

            // 2. Service Worker Existence
            if (!fs.existsSync(process.env.SW_PATH)) {
              errors.push(`Service worker not found at ${process.env.SW_PATH}`);
            }

            // 3. Walk dist/ in streaming loop for External URLs, CSP & Gzip size
            const allowed = process.env.ALLOWED_ORIGINS.split(",").map(s => s.trim()).filter(Boolean);
            let rawBytes = 0;
            let gzipBytes = 0;

            const walk = (dir) => {
              for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) { walk(full); continue; }
                const buf = fs.readFileSync(full);
                rawBytes += buf.length;
                gzipBytes += zlib.gzipSync(buf, { level: 9 }).length;

                if (/\.(html|css|js)$/.test(entry.name)) {
                  const text = buf.toString("utf8");
                  const urls = text.match(/https?:\/\/[^\s"'\''`)>]+/g) || [];
                  for (const u of urls) {
                    if (u.startsWith("http://www.w3.org/")) continue;
                    if (allowed.some(origin => u.startsWith(origin))) continue;
                    if (process.env.REQUIRE_LOCAL === "true") {
                      errors.push(`External URL in ${full}: ${u}`);
                    } else {
                      console.warn(`::warning::External URL in ${full}: ${u}`);
                    }
                  }
                  if (entry.name.endsWith(".html") && process.env.STRICT_CSP === "true") {
                    if (!/http-equiv=["'\'']Content-Security-Policy["'\'']/i.test(text)) {
                      errors.push(`Missing Content-Security-Policy meta tag in ${full}`);
                    }
                  }
                }
              }
            };
            walk(dist);

            const gzipKb = (gzipBytes / 1024).toFixed(1);
            fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
              `### PWA & Payload Audit\n- Raw size: ${(rawBytes / 1024).toFixed(1)} KB\n- Gzipped size: ${gzipKb} KB (Budget: ${process.env.MAX_GZIP_KB} KB)\n`);

            if (Number(gzipKb) > Number(process.env.MAX_GZIP_KB) && process.env.FAIL_ON_EXCEED === "true") {
              errors.push(`Gzipped bundle (${gzipKb} KB) exceeds budget (${process.env.MAX_GZIP_KB} KB)`);
            }
            if (errors.length) {
              console.error(errors.join("\n"));
              process.exit(1);
            }
          '
```

---

## 2. Standalone Primary Workflows

### 2.1 Parameterized Build & Typecheck (`reusable-build.yml`)

```yaml
name: Reusable Build & Typecheck

on:
  workflow_call:
    inputs:
      working-directory:
        type: string
        default: "."
      node-version:
        type: string
        default: "22"
      install-command:
        type: string
        default: "npm ci"
      typecheck-command:
        type: string
        default: "npx tsc --noEmit"
      build-command:
        type: string
        default: "npm run build"
      dist-dir:
        type: string
        default: "dist"
      artifact-name:
        type: string
        default: "web-dist"

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ${{ inputs.working-directory }}
    env:
      NODE_OPTIONS: "--max-old-space-size=1536"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ inputs.node-version }}
          cache: "npm"
          cache-dependency-path: "${{ inputs.working-directory }}/package-lock.json"

      - run: ${{ inputs.install-command }}
      - run: ${{ inputs.typecheck-command }}
      - run: ${{ inputs.build-command }}

      - uses: actions/upload-artifact@v4
        with:
          name: ${{ inputs.artifact-name }}
          path: "${{ inputs.working-directory }}/${{ inputs.dist-dir }}"
          retention-days: 5
```

### 2.2 Branch Promotion / Release Sync (`reusable-branch-promote.yml`)

```yaml
name: Reusable Branch Promotion

on:
  workflow_call:
    inputs:
      source-branch:
        type: string
        default: "main"
      target-branch:
        type: string
        default: "release"
      strategy:
        description: fast-forward | merge | open-pr
        type: string
        default: "fast-forward"

permissions:
  contents: write
  pull-requests: write

jobs:
  promote:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Promote Source to Target Branch
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          SRC: ${{ inputs.source-branch }}
          DST: ${{ inputs.target-branch }}
          STRATEGY: ${{ inputs.strategy }}
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git fetch origin "$SRC" "$DST"
          if [ "$STRATEGY" = "open-pr" ]; then
            gh pr create --base "$DST" --head "$SRC" --title "chore: promote $SRC to $DST" --body "Automated branch promotion." || true
          elif [ "$STRATEGY" = "merge" ]; then
            git checkout -B "$DST" "origin/$DST"
            git merge --no-edit "origin/$SRC"
            git push origin "$DST"
          else
            git push origin "origin/${SRC}:refs/heads/${DST}"
          fi
```

### 2.3 Smart Change-Filter Gate (`reusable-paths-filter.yml`)

```yaml
name: Reusable Smart Change-Filter Gate

on:
  workflow_call:
    inputs:
      web-paths:
        type: string
        default: "src/**,public/**,index.html,package*.json,vite.config.*"
      android-paths:
        type: string
        default: "android-wrapper/**"
      docs-paths:
        type: string
        default: "**/*.md,docs/**"
      ci-paths:
        type: string
        default: ".github/**"
    outputs:
      web:
        description: True if web files changed
        value: ${{ jobs.filter.outputs.web }}
      android:
        description: True if Android wrapper files changed
        value: ${{ jobs.filter.outputs.android }}
      docs:
        description: True if docs changed
        value: ${{ jobs.filter.outputs.docs }}
      ci:
        description: True if workflow files changed
        value: ${{ jobs.filter.outputs.ci }}

permissions:
  contents: read

jobs:
  filter:
    runs-on: ubuntu-latest
    outputs:
      web: ${{ steps.detect.outputs.web }}
      android: ${{ steps.detect.outputs.android }}
      docs: ${{ steps.detect.outputs.docs }}
      ci: ${{ steps.detect.outputs.ci }}
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - id: detect
        shell: bash
        env:
          WEB_PATHS: ${{ inputs.web-paths }}
          ANDROID_PATHS: ${{ inputs.android-paths }}
          DOCS_PATHS: ${{ inputs.docs-paths }}
          CI_PATHS: ${{ inputs.ci-paths }}
        run: |
          # Compare the whole pull-request diff: `origin/<base>` when the caller runs on a PR,
          # `HEAD~1` only as the push or dispatch fallback.
          BASE="HEAD~1"
          if [ -n "$GITHUB_BASE_REF" ]; then
            git fetch --no-tags --depth=1 origin "$GITHUB_BASE_REF" >/dev/null 2>&1 || true
            if git rev-parse --verify "origin/${GITHUB_BASE_REF}" >/dev/null 2>&1; then
              BASE="origin/${GITHUB_BASE_REF}"
            fi
          fi
          export BASE
          node -e '
            const { execSync } = require("child_process");
            const fs = require("fs");
            const files = execSync(`git diff --name-only ${process.env.BASE} HEAD`, { encoding: "utf8" }).trim().split("\n").filter(Boolean);
            const globToRegExp = (glob) => {
              const parts = [];
              for (let i = 0; i < glob.length; i++) {
                const c = glob[i];
                if (c === "*") {
                  if (glob[i + 1] === "*") {
                    const atSegmentStart = i === 0 || glob[i - 1] === "/";
                    const atEnd = i + 2 === glob.length;
                    const followedBySlash = glob[i + 2] === "/";
                    if (atSegmentStart && atEnd) {
                      if (parts[parts.length - 1] === "/") parts.pop();
                      parts.push("(?:/.*)?");
                      i += 1;
                    } else if (atSegmentStart && followedBySlash) {
                      parts.push("(?:[^/]+/)*");
                      i += 2;
                    } else {
                      parts.push(".*");
                      i += 1;
                    }
                  } else {
                    parts.push("[^/]*");
                  }
                } else if (c === "?") {
                  parts.push("[^/]");
                } else if ("\\^$.|+()[]{}".includes(c)) {
                  parts.push("\\" + c);
                } else {
                  parts.push(c);
                }
              }
              return new RegExp("^" + parts.join("") + "$");
            };
            const matchGroup = (globs) => {
              const res = globs.split(",").map(g => g.trim()).filter(Boolean).map(globToRegExp);
              return files.some(f => res.some(r => r.test(f)));
            };
            const out = [
              `web=${matchGroup(process.env.WEB_PATHS)}`,
              `android=${matchGroup(process.env.ANDROID_PATHS)}`,
              `docs=${matchGroup(process.env.DOCS_PATHS)}`,
              `ci=${matchGroup(process.env.CI_PATHS)}`
            ].join("\n") + "\n";
            fs.appendFileSync(process.env.GITHUB_OUTPUT, out);
          '
```

### 2.4 Post-Deploy Smoke Test (`reusable-smoke-test.yml`)

```yaml
name: Reusable Post-Deploy Smoke Test

on:
  workflow_call:
    inputs:
      site-url:
        type: string
        required: true
      required-selector:
        type: string
        default: "#root"
      test-offline:
        type: boolean
        default: true

permissions:
  contents: read

jobs:
  smoke:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - name: Run Headless Online & Offline Smoke Check
        shell: bash
        env:
          SITE_URL: ${{ inputs.site-url }}
          SELECTOR: ${{ inputs.required-selector }}
          TEST_OFFLINE: ${{ inputs.test-offline }}
        run: |
          npm install --no-save playwright
          npx playwright install --with-deps chromium
          node -e '
          const { chromium } = require("playwright");
          (async () => {
            const browser = await chromium.launch();
            const context = await browser.newContext();
            const page = await context.newPage();
            const errors = [];
            page.on("pageerror", e => errors.push(e.message));
            await page.goto(process.env.SITE_URL, { waitUntil: "networkidle" });
            await page.waitForSelector(process.env.SELECTOR, { timeout: 10000 });
            if (process.env.TEST_OFFLINE === "true") {
              await page.waitForTimeout(1500);
              await context.setOffline(true);
              await page.reload({ waitUntil: "domcontentloaded" });
              await page.waitForSelector(process.env.SELECTOR, { timeout: 10000 });
            }
            await browser.close();
            if (errors.length) { console.error(errors); process.exit(1); }
          })();
          '
```

### 2.5 Conditional Android APK Builder (`reusable-android-apk.yml`)

```yaml
name: Reusable Android Wrapper APK Builder

on:
  workflow_call:
    inputs:
      wrapper-dir:
        type: string
        default: "android-wrapper"
      gradle-task:
        type: string
        default: "assembleDebug"
      java-version:
        type: string
        default: "17"
      artifact-name:
        type: string
        default: "android-debug-apk"
      artifact-path:
        type: string
        default: "android-wrapper/app/build/outputs/apk/**/*.apk"

permissions:
  contents: read

jobs:
  build-apk:
    runs-on: ubuntu-latest
    env:
      GRADLE_OPTS: "-Dorg.gradle.daemon=false -Dorg.gradle.jvmargs=-Xmx1536m -XX:MaxMetaspaceSize=512m"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - uses: actions/setup-java@v4
        with:
          distribution: "temurin"
          java-version: ${{ inputs.java-version }}

      - uses: gradle/actions/setup-gradle@v4

      - name: Assemble APK
        working-directory: ${{ inputs.wrapper-dir }}
        run: |
          chmod +x gradlew
          ./gradlew ${{ inputs.gradle-task }} --no-daemon --max-workers=2

      - uses: actions/upload-artifact@v4
        with:
          name: ${{ inputs.artifact-name }}
          path: ${{ inputs.artifact-path }}
          retention-days: 5
```

### 2.6 Backup & Export Round-Trip Tester (`reusable-roundtrip-test.yml`)

```yaml
name: Reusable Backup & Export Round-Trip Tester

on:
  workflow_call:
    inputs:
      fixture-dir:
        type: string
        default: "tests/fixtures"
      test-command:
        type: string
        default: "npm test -- --run"
      node-version:
        type: string
        default: "22"

permissions:
  contents: read

jobs:
  roundtrip:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1536"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - uses: actions/setup-node@v4
        with:
          node-version: ${{ inputs.node-version }}
          cache: "npm"

      - run: npm ci

      - name: Execute Round-Trip Serialization & Migration Tests
        env:
          FIXTURE_DIR: ${{ inputs.fixture-dir }}
        run: ${{ inputs.test-command }}
```

### 2.7 Database / Local-Storage Schema Migration Diff Check (`reusable-schema-guard.yml`)

```yaml
name: Reusable Storage Schema Migration Guard

on:
  workflow_call:
    inputs:
      schema-globs:
        type: string
        default: "src/**/schema*,src/**/db*,src/**/storage*,src/**/migrations*"
      version-file:
        type: string
        default: "src/db/schema.ts"

permissions:
  contents: read

jobs:
  check-migration:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - name: Require Schema Version Bump When Storage Files Change
        shell: bash
        env:
          SCHEMA_GLOBS: ${{ inputs.schema-globs }}
          VERSION_FILE: ${{ inputs.version-file }}
        run: |
          node -e '
            const { execSync } = require("child_process");
            const files = execSync("git diff --name-only HEAD~1 HEAD", { encoding: "utf8" }).trim().split("\n").filter(Boolean);
            const globToRegExp = (glob) => {
              const parts = [];
              for (let i = 0; i < glob.length; i++) {
                const c = glob[i];
                if (c === "*") {
                  if (glob[i + 1] === "*") {
                    const atSegmentStart = i === 0 || glob[i - 1] === "/";
                    const atEnd = i + 2 === glob.length;
                    const followedBySlash = glob[i + 2] === "/";
                    if (atSegmentStart && atEnd) {
                      if (parts[parts.length - 1] === "/") parts.pop();
                      parts.push("(?:/.*)?");
                      i += 1;
                    } else if (atSegmentStart && followedBySlash) {
                      parts.push("(?:[^/]+/)*");
                      i += 2;
                    } else {
                      parts.push(".*");
                      i += 1;
                    }
                  } else {
                    parts.push("[^/]*");
                  }
                } else if (c === "?") {
                  parts.push("[^/]");
                } else if ("\\^$.|+()[]{}".includes(c)) {
                  parts.push("\\" + c);
                } else {
                  parts.push(c);
                }
              }
              return new RegExp("^" + parts.join("") + "$");
            };
            const res = process.env.SCHEMA_GLOBS.split(",").map(g => g.trim()).filter(Boolean).map(globToRegExp);
            const schemaTouched = files.some(f => res.some(r => r.test(f)));
            if (!schemaTouched) process.exit(0);
            const diff = execSync(`git diff HEAD~1 HEAD -- "${process.env.VERSION_FILE}"`, { encoding: "utf8" });
            if (!/^[+-].*(version|SCHEMA_VERSION|DB_VERSION)/m.test(diff)) {
              console.error(`Schema files changed without incrementing version in ${process.env.VERSION_FILE}`);
              process.exit(1);
            }
          '
```

### 2.8 CSV / JSON Fixture Sanitizer & PII Scrubber (`reusable-pii-scrub.yml`)

```yaml
name: Reusable Fixture PII Scrubber

on:
  workflow_call:
    inputs:
      fixture-globs:
        type: string
        default: "tests/fixtures,public/samples"
      allowlist-regex:
        type: string
        default: "@example\\.(com|org|net)|555-\\d{4}"

permissions:
  contents: read

jobs:
  scrub-pii:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Scan Fixtures for Unredacted Emails or Phone Numbers
        shell: bash
        env:
          FIXTURE_DIRS: ${{ inputs.fixture-globs }}
          ALLOW_RE: ${{ inputs.allowlist-regex }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const allow = new RegExp(process.env.ALLOW_RE, "i");
            const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
            const phoneRe = /\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}\b/g;
            const hits = [];

            const walk = (dir) => {
              if (!fs.existsSync(dir)) return;
              for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) walk(full);
                else if (/\.(json|csv|txt|ts|js)$/i.test(entry.name)) {
                  const content = fs.readFileSync(full, "utf8");
                  for (const m of [...(content.match(emailRe) || []), ...(content.match(phoneRe) || [])]) {
                    if (!allow.test(m)) hits.push(`${full}: ${m}`);
                  }
                }
              }
            };
            process.env.FIXTURE_DIRS.split(",").map(s => s.trim()).filter(Boolean).forEach(walk);
            if (hits.length) { console.error("Potential PII in fixtures:\n" + hits.join("\n")); process.exit(1); }
          '
```

### 2.9 Automated Archive Snapshot & Pruning (`reusable-archive-snapshot.yml`)

```yaml
name: Reusable Archive Snapshot

on:
  workflow_call:
    inputs:
      source-branch:
        type: string
        default: "main"
      prefix:
        type: string
        default: "archive/"
      keep-count:
        type: number
        default: 10

permissions:
  contents: write

jobs:
  snapshot:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Create Timestamped Snapshot Tag & Prune Old Snapshots
        shell: bash
        env:
          SRC: ${{ inputs.source-branch }}
          PREFIX: ${{ inputs.prefix }}
          KEEP: ${{ inputs.keep-count }}
        run: |
          git fetch origin "$SRC"
          STAMP=$(date -u +"%Y%m%d-%H%M%S")
          TAG="${PREFIX}${STAMP}"
          git tag "$TAG" "origin/$SRC"
          git push origin "$TAG"

          mapfile -t TAGS < <(git ls-remote --tags origin "${PREFIX}*" | awk '{print $2}' | sed 's|refs/tags/||' | sort -r)
          if [ "${#TAGS[@]}" -gt "$KEEP" ]; then
            for OLD in "${TAGS[@]:$KEEP}"; do
              git push origin ":refs/tags/${OLD}" || true
            done
          fi
```

### 2.10 Split-Repo / Core-Extract Synchronizer (`reusable-core-sync.yml`)

```yaml
name: Reusable Core-Extract Synchronizer

on:
  workflow_call:
    inputs:
      include-paths:
        description: Comma-separated paths to export to sibling repo
        type: string
        required: true
      exclude-paths:
        description: Comma-separated paths to omit from export
        type: string
        default: ""
      target-repo:
        description: Target owner/repo (e.g., AskKim/Core-Pedigree)
        type: string
        required: true
      target-branch:
        type: string
        default: "main"
    secrets:
      SYNC_TOKEN:
        required: true

permissions:
  contents: read

jobs:
  sync-core:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Export Subset & Open Sync PR in Target Repo
        shell: bash
        env:
          GH_TOKEN: ${{ secrets.SYNC_TOKEN }}
          INCLUDES: ${{ inputs.include-paths }}
          EXCLUDES: ${{ inputs.exclude-paths }}
          TARGET_REPO: ${{ inputs.target-repo }}
          TARGET_BRANCH: ${{ inputs.target-branch }}
        run: |
          git clone --depth=1 "https://x-access-token:${GH_TOKEN}@github.com/${TARGET_REPO}.git" target-dir
          IFS=',' read -ra INC <<< "$INCLUDES"
          for P in "${INC[@]}"; do
            P=$(echo "$P" | xargs)
            [ -e "$P" ] && mkdir -p "target-dir/$(dirname "$P")" && cp -R "$P" "target-dir/$(dirname "$P")/"
          done
          IFS=',' read -ra EXC <<< "$EXCLUDES"
          for E in "${EXC[@]}"; do
            E=$(echo "$E" | xargs)
            [ -n "$E" ] && rm -rf "target-dir/${E}"
          done
          cd target-dir
          if ! git status --porcelain | grep -q .; then
            echo "No changes to sync."
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          SYNC_BRANCH="sync/core-$(date -u +%Y%m%d-%H%M)"
          git checkout -b "$SYNC_BRANCH"
          git add -A
          git commit -m "chore(sync): propagate shared core modules from ${GITHUB_REPOSITORY}"
          git push -u origin "$SYNC_BRANCH"
          gh pr create --base "$TARGET_BRANCH" --head "$SYNC_BRANCH" \
            --title "chore(sync): update shared core modules" \
            --body "Automated core module synchronization from ${GITHUB_REPOSITORY}@${GITHUB_SHA::7}."
```

### 2.11 AGPL / Open-Source Source-Offer & Header Check (`reusable-license-check.yml`)

```yaml
name: Reusable Open-Source License Check

on:
  workflow_call:
    inputs:
      license-id:
        type: string
        default: "AGPL-3.0"
      check-headers:
        type: boolean
        default: false
      header-substring:
        type: string
        default: "SPDX-License-Identifier: AGPL-3.0"
      source-dir:
        type: string
        default: "src"

permissions:
  contents: read

jobs:
  verify-license:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Verify LICENSE File & Optional Source Headers
        shell: bash
        env:
          LICENSE_ID: ${{ inputs.license-id }}
          CHECK_HEADERS: ${{ inputs.check-headers }}
          HEADER_STR: ${{ inputs.header-substring }}
          SRC_DIR: ${{ inputs.source-dir }}
        run: |
          test -f LICENSE
          if [ "$LICENSE_ID" = "AGPL-3.0" ]; then
            grep -q "GNU AFFERO GENERAL PUBLIC LICENSE" LICENSE
          fi
          if [ "$CHECK_HEADERS" = "true" ] && [ -d "$SRC_DIR" ]; then
            MISSING=$(find "$SRC_DIR" -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.kt" \) -exec grep -L "$HEADER_STR" {} +)
            if [ -n "$MISSING" ]; then
              echo "Files missing SPDX header:"
              echo "$MISSING"
              exit 1
            fi
          fi
```

### 2.12 Workflow Linter (`reusable-actionlint.yml`)

```yaml
name: Reusable Workflow Linter

on:
  workflow_call:

permissions:
  contents: read

jobs:
  lint-workflows:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Run actionlint
        uses: reviewdog/action-actionlint@v1
        with:
          fail_on_error: true
```

### 2.13 Issue-to-Release-Note Queue & Label Taxonomy Sync (`reusable-triage-core.yml`)

```yaml
name: Reusable Triage & Release Queue

on:
  workflow_call:
    inputs:
      mode:
        description: queue-item | sync-labels
        type: string
        required: true
      queue-file:
        type: string
        default: "UNRELEASED.md"
      tracked-labels:
        type: string
        default: "feat,fix,offline,android"
      labels-json:
        description: JSON array of {name,color,description} objects
        type: string
        default: '[{"name":"feat","color":"0e8a16","description":"New feature"},{"name":"fix","color":"d73a4a","description":"Bug fix"},{"name":"offline","color":"1d76db","description":"Offline/PWA behavior"},{"name":"android","color":"5319e7","description":"Kotlin WebView wrapper"},{"name":"docs","color":"0075ca","description":"Documentation"},{"name":"needs-info","color":"fbca04","description":"Awaiting reproduction details"},{"name":"good-first-issue","color":"7057ff","description":"Good starter task"}]'

permissions:
  contents: write
  issues: write

jobs:
  queue-release-note:
    if: ${{ inputs.mode == 'queue-item' && github.event.issue.state_reason == 'completed' }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Append Closed Issue to UNRELEASED.md
        shell: bash
        env:
          QUEUE_FILE: ${{ inputs.queue-file }}
          TRACKED: ${{ inputs.tracked-labels }}
          LABELS: ${{ join(github.event.issue.labels.*.name, ',') }}
          NUM: ${{ github.event.issue.number }}
          TITLE: ${{ github.event.issue.title }}
        run: |
          MATCH=false
          IFS=',' read -ra L_ARR <<< "$LABELS"
          for L in "${L_ARR[@]}"; do
            if [[ ",$TRACKED," == *",$L,"* ]]; then MATCH=true; fi
          done
          [ "$MATCH" = "false" ] && exit 0
          ENTRY="- #${NUM}: ${TITLE}"
          touch "$QUEUE_FILE"
          grep -Fq "$ENTRY" "$QUEUE_FILE" && exit 0
          echo "$ENTRY" >> "$QUEUE_FILE"
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add "$QUEUE_FILE"
          git commit -m "docs(changelog): queue #${NUM}"
          git push

  sync-labels:
    if: ${{ inputs.mode == 'sync-labels' }}
    runs-on: ubuntu-latest
    steps:
      - name: Sync Standard Label Taxonomy
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          LABELS_JSON: ${{ inputs.labels-json }}
        run: |
          node -e '
          const { execFileSync } = require("child_process");
          for (const l of JSON.parse(process.env.LABELS_JSON)) {
            execFileSync("gh", ["label", "create", l.name, "--color", l.color, "--description", l.description, "--force"], { stdio: "inherit" });
          }
          '
```

---

## 3. Minimal Site Caller Example (`.github/workflows/ci.yml`)

Drop this thin caller into **Core Pedigree (CP)**, **Community Pedigree Project (CPP)**, or any future site—only overriding inputs where a site differs:

```yaml
name: Site CI & Guardrails

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  changes:
    uses: ./.github/workflows/reusable-paths-filter.yml

  guard:
    if: ${{ github.event_name == 'pull_request' }}
    uses: ./.github/workflows/reusable-repo-guard.yml
    with:
      check-android: true

  build:
    needs: changes
    if: ${{ needs.changes.outputs.web == 'true' }}
    uses: ./.github/workflows/reusable-build.yml

  pwa-audit:
    needs: build
    uses: ./.github/workflows/reusable-pwa-audit.yml
    with:
      artifact-name: "web-dist"
      max-gzip-kb: 2900
      fail-on-exceed: false

  android-apk:
    needs: changes
    # Wrapper-only: a full Gradle assemble on every web PR is not worth the runner minutes,
    # and the live `build-android-apk.yml` already builds on every push to main.
    if: ${{ needs.changes.outputs.android == 'true' }}
    uses: ./.github/workflows/reusable-android-apk.yml
    with:
      artifact-name: android-debug-trial
```

---

## Repository wiring (this repository)

### Overlap with the workflows that already run

`.github/workflows/` already holds nine live workflows. Nothing below replaces them; the table records what a new caller would duplicate or collide with, so a rollout adds coverage instead of a second copy of the same gate.

| Plan file | Existing workflow | Relationship |
| --- | --- | --- |
| `reusable-repo-guard.yml` (§1.1) | `guardrails.yml` | guardrails parses every workflow YAML and checks protected folders on every push; the guard adds PR-only protected-path + label enforcement. Complementary, no trigger overlap. |
| `reusable-build.yml` (§2.1) | `ci.yml` | `ci.yml` already runs `npm run lint`, `npm run build` and `npm run verify:chunks` inline. The reusable build duplicates that until `ci.yml` is refactored to call it. |
| `reusable-pwa-audit.yml` (§1.3) | `ci.yml` (subpath build + `verify:site-identity`) | Adds what `ci.yml` does not check: manifest icon files exist, `sw.js` exists, no external URLs, gzip budget. |
| `reusable-paths-filter.yml` (§2.3) | none | New; `ci.yml` has no path filtering beyond `paths-ignore: old/**`. |
| `reusable-smoke-test.yml` (§2.4) | none | New; needs a deployed URL, so it belongs to a post-deploy caller, not `ci.yml`. |
| `reusable-branch-promote.yml` (§2.2) | none | New, and it writes to `release` — live hosting, owner decision only. |
| `reusable-release.yml` (§1.2) | `release.yml` | `release.yml` is the live tag-release pipeline (web zip + APK). Do not replace it; treat the reusable version as the template for other sites. |
| `reusable-android-apk.yml` (§2.5) | `build-android-apk.yml` | Same: live APK pipeline. A CI debug-APK artifact is additive; a replacement is not. |
| `reusable-roundtrip-test.yml` (§2.6) | `ci.yml` (`npm test`) | Wired, but scoped to the five backup/import/export suites, so it names a round-trip failure instead of duplicating the unit run. |
| `reusable-schema-guard.yml` (§2.7), `reusable-pii-scrub.yml` (§2.8), `reusable-archive-snapshot.yml` (§2.9), `reusable-license-check.yml` (§2.11), `reusable-triage-core.yml` (§2.13) | none | New. Wired: §2.7 (advisory) and §2.11. Unwired: §2.8 (no fixtures), §2.9 (writes tags), §2.13 (needs an issue caller). |
| `reusable-actionlint.yml` (§2.12) | `guardrails.yml` | guardrails does a PyYAML key check; actionlint is the stricter static analysis. Overlapping but not equivalent. |
| `reusable-core-sync.yml` (§2.10) | none | New; needs a `SYNC_TOKEN` and a target repository that does not exist yet (extraction is an owner decision). |
| `ci.yml` caller (§3) | `ci.yml` | Ship it as `.github/workflows/ci-reusable.yml` for a parallel trial; the existing `ci.yml` stays byte-identical until the trial shows the reusable jobs cover its fourteen gates. |

### Input overrides this repository needs

| Input | Plan default | This repository | Why |
| --- | --- | --- | --- |
| `typecheck-command` | `npx tsc --noEmit` | `npm run lint` | `lint` is exactly `tsc --noEmit`; the script keeps one definition. |
| `install-command` | `npm ci` | `npm ci` (unchanged) | `.npmrc` already sets `legacy-peer-deps=true`, so `npm ci` resolves without the `npm install` fallback `ci.yml` carries. |
| `test-command` (§2.6) | `npm test -- --run` | `npm test -- <five suite names>` | `test` is already `vitest run`, so `--run` is redundant; the filter keeps the job on round-trip suites only. |
| `manifest-path` (§1.3) | `dist/manifest.webmanifest` | matches | vite-plugin-pwa emits `dist/manifest.webmanifest`; `ci.yml` greps the same file. |
| `sw-path` (§1.3) | `dist/sw.js` | matches | `registerType: 'prompt'` produces `sw.js` (dev uses `dev-sw.js`). |
| `max-gzip-kb` (§1.3) | `500` | `2900`, advisory | Measured 2026-11-28: `dist/` is 145 files, 6.32 MiB raw, **2,630 KiB gzipped**. The plan's `350` would fail on the first run and even `500` is under half the real payload. Owner picked **2,900** (measured +10%) on 2026-11-28; advisory until the first run reports its own number. |
| `check-android` (§1.1) | `false` | removed | Deleted 2026-11-28: `verify:android` already compares `package.json`, `public/version.json`, `gradle.properties` and `build.gradle.kts` in one gate, which `ci.yml` runs on push and PR. |
| `auto-format` (§1.1) | `false` | removed | Deleted 2026-11-28 on owner instruction: nothing enabled it, and it was the only step that needed `contents: write`. |
| `node-version` | `22` | `22` (unchanged) | Matches `ci.yml`. |
| `wrapper-dir` (§1.1) | `android-wrapper` | removed | Deleted with the version-sync step; confinement keys on `confinement-dirs` (`*-wrapper`), which needs no per-repo path. |

## Implementation order & verification

Every milestone is ordered so it can be checked with a command that already exists; the reusable YAML is only as trustworthy as the gate it wraps.

1. **`reusable-build.yml` + `reusable-paths-filter.yml`** — the wrapped gates are `npm ci`, `npm run lint`, `npm run build`, `npm run verify:chunks`. Verify before the workflow exists: `npm ci && npm run lint && npm run build && npm run verify:chunks`.
2. **`reusable-repo-guard.yml`** — PR-only, read-only, protected paths + confinement. Verify: a throwaway PR touching `android-wrapper/` without the label fails, then passes once labelled.
3. **`reusable-pwa-audit.yml`** — `fail-on-exceed: false` until a gzip baseline exists. Verify by running the same checks by hand against `dist/` after `npm run build`.
4. **`reusable-actionlint.yml`** — actionlint is not installed in this environment; it runs on the runner, not locally.
5. **`reusable-smoke-test.yml`** — only once a deployed URL exists; it needs Playwright, which is not a dependency here.
6. **`reusable-release.yml` (§1.2) and `reusable-branch-promote.yml` (§2.2)** — not wired: they publish releases and write the `release` branch that serves Pages today. `reusable-android-apk.yml` (§2.5) is wired as a CI debug-artifact job only; `build-android-apk.yml` stays the live APK path.
7. **`reusable-core-sync.yml`** — deferred indefinitely (2026-11-28). Blocked on the `/engine` extraction decision, not on workflow work, and that decision will not be made in this version.

`npm run verify` is the repo's own gate and must stay green at every milestone. It does not lint workflow YAML, so a workflow change is verified by `guardrails.yml` (PyYAML key check) or by actionlint once §2.12 lands.

## Decisions (owner, 2026-11-28)

1. **Library home is local.** Every `reusable-*.yml` lives in this repository's `.github/workflows/`, so callers use `./.github/workflows/reusable-*.yml` and the library travels with a fork. The deployment guide's `pedigree-org/github-workflows@v1` form stays a future option for when a second site actually consumes these files.
2. **Wire everything that does not touch `release`.** Pages already serves `release`, so no caller gains a `release` trigger, nothing publishes a release and nothing promotes a branch.
3. **`ci.yml`: parallel trial under a different name.** The §3 caller ships as `ci-reusable.yml`; the existing `ci.yml` keeps running unchanged until the trial shows parity.
4. **No tokens or mirror exist yet**, so §2.10 stays unwired. `auto-format` is gone, so the guard is read-only.
5. **Measured thresholds only.** `max-gzip-kb` stays advisory (`fail-on-exceed: false`) until `dist/` is measured; an unmeasured number is not a gate.

### Wiring set for this repository

| Workflow | Wired here? | Notes |
| --- | --- | --- |
| §1.1 `reusable-repo-guard.yml` | Yes | PR-only, `contents: read`. Two checks only: protected paths with the label override, and wrapper confinement. Version sync and `auto-format` deleted 2026-11-28. |
| §2.1 `reusable-build.yml` | Yes | `typecheck-command: npm run lint`. |
| §1.3 `reusable-pwa-audit.yml` | Yes | `max-gzip-kb: 2900` with `fail-on-exceed: false` until the first run reports its own number; measured baseline is 2,630 KiB gzipped, so 2,900 leaves 10% headroom. |
| §2.3 `reusable-paths-filter.yml` | Yes | Gates the `ci-reusable.yml` jobs. |
| §2.6 `reusable-roundtrip-test.yml` | Yes | `test-command: npm test`; `fixture-dir` stays unset because this repo has no `tests/fixtures`. |
| §2.7 `reusable-schema-guard.yml` | Yes | Storage schema changes must bump the version. |
| §2.8 `reusable-pii-scrub.yml` | Yes | `fixture-globs: src,public` — the defaults point at directories this repo does not have. |
| §2.5 `reusable-android-apk.yml` | Yes, debug artifact | Additive to the live `build-android-apk.yml`; publishes nothing. |
| §2.9 `reusable-archive-snapshot.yml` | Yes | `archive/*` tags only; `v*` tags remain `release.yml`'s trigger. |
| §2.4 `reusable-smoke-test.yml` | Yes, read-only, `workflow_dispatch` only | Runs against the live Pages URL; Playwright is installed on the runner, never vendored. Never on a PR, where it would test the released build instead of the one under review. |
| §2.11 `reusable-license-check.yml` | Yes | `check-headers: false` first; turning it on is a separate change that would touch source files. |
| §2.12 `reusable-actionlint.yml` | Yes | Stricter than `guardrails.yml`'s PyYAML key check. |
| §2.13 `reusable-triage-core.yml` | Yes, `sync-labels` mode | Queue mode needs an issue-close trigger; labels come first. |
| §1.2 `reusable-release.yml` | No | Publishes releases; unwired by decision. |
| §2.2 `reusable-branch-promote.yml` | No | Writes `release`, which serves Pages. |
| §2.10 `reusable-core-sync.yml` | No | Deferred indefinitely (2026-11-28): no `SYNC_TOKEN`, no target repository, and the `/engine` extraction is not happening in this version. |
