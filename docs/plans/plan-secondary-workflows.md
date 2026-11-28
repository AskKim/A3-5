# CPP - Secondary Workflows Implementation Guide

Created: November 22, 2026 (10:08 PM CST) | Last Edited: November 22, 2026 (10:15 PM CST)

Saved to `docs/plans/plan-secondary-workflows.md` on 2026-11-28. **Not started:** no workflow file has been created or modified.

This implementation guide provides complete, copy-paste-ready reusable (workflow_call) GitHub Actions YAML definitions for the Secondary ([Secondary]) workflows covering Core Pedigree (CP), Community Pedigree Project (CPP), and future repositories.

## Execution checklist (unbuilt)

- [TODO] `.github/workflows/reusable-repo-health.yml` — unified weekly repo-ops & health digest (§1.1)
- [TODO] `.github/workflows/reusable-docs-sync.yml` — automated docs & inventory sync (§1.2)
- [TODO] `.github/workflows/reusable-build-hygiene.yml` — cache warmer, bundle diff & pruner (§2.1)
- [TODO] `.github/workflows/reusable-web-extras.yml` — quality, media, determinism & sitemap checks (§2.2)
- [TODO] `.github/workflows/reusable-repo-transfer.yml` — zip import, template sync & offsite mirror (§3.1)
- [TODO] `.github/workflows/reusable-security-data.yml` — secret scan, dependency audit & schema validator (§3.2)
- [TODO] `.github/workflows/reusable-doc-generators.yml` — type reference, route catalog, ADR indexer & screenshots (§3.3)
- [TODO] `.github/workflows/reusable-community-ops.yml` — community triage, onboarding & stale needs-info (§4.1)
- [TODO] `.github/workflows/repo-ops.yml` — minimal repo-ops caller template (§5)
- [TODO] `docs/WORKFLOW_DEPLOYMENT.md` — final step: reconcile, re-baseline and (only if warranted) relocate the deployment guide once every workflow above has shipped

## Notes on this saved copy

- Paste corruption repaired on save: invisible private-use block markers removed, the stray `|---|` artifact removed from the §1.1 health-digest script, and the doubled blank lines that came from the document export collapsed to normal YAML spacing. Logic and defaults are otherwise unchanged.
- YAML validated 2026-11-28: all 9 fenced blocks parse cleanly with `js-yaml` 4 (0 failures). Parsing proves structure only — it does not prove GitHub Actions semantics.
- Gaps closed 2026-11-28 — every advertised mode and input now has an implementing step:
  - §3.1 `reusable-repo-transfer.yml` — `mode: sync-templates` implemented: clones each `target-repos` entry at `target-branch`, copies `sync-paths`, and opens a `chore/template-sync-*` PR using `TRANSFER_TOKEN`. A new `dry-run` input (default `true`) logs the diff instead of writing, and `flatten-zip` and `mirror-push` now honour it too, so no mode force-writes by default.
  - §3.3 `reusable-doc-generators.yml` — `mode: adr-index` implemented: builds a decision/status table from `adr-dir` into an `<!-- AUTO-DOC:ADR-INDEX-START -->` block at the new `adr-index-path`, and a new `commit-changes` gate persists it (and the generated type reference), which is why the job's permission is now `contents: write`.
  - §2.2 `reusable-web-extras.yml` — the Lighthouse gate is real: `mode: lighthouse` builds, waits for the preview server, runs Lighthouse against `lighthouse-url`, and fails on any of four category floors (`min-performance`, `min-accessibility`, `min-best-practices`, `min-seo`, all `0.9`).
  - §1.1 `reusable-repo-health.yml` — `expected-pages-branch` is now checked through `gh api repos/{repo}/pages`, and the link scan is capped at 200 URLs with 150 ms spacing plus a `GET` fallback on `405`/`501`.
  - §2.1 `reusable-build-hygiene.yml` — `stale-days` now gates branch deletion: a merged branch is pruned only once its tip commit is older than the window.
  - §3.3 `site-url` now drives the screenshot step and its readiness wait instead of a hardcoded `127.0.0.1:4173`.
- Still an owner decision: the four Lighthouse floors are placeholders. Measure the real scores before enabling `mode: lighthouse`, because an offline-first PWA with a large precache will not reach `performance: 0.9` on a cold runner.

---

## Architectural Design Pillars

### 1. Reusability (Multi-Mode Callees & Non-Invasive Hooks)

- **Mode-Driven Consolidation:** Related operational workflows (such as issue triage, backlog formatting, duplicate matching, and contributor welcomes) are grouped into parameterized multi-mode workflows so repositories only add 1 or 2 thin caller files rather than 20 separate YAML files.
- **Non-Invasive Comment Markers:** Automated documentation updaters write exclusively inside explicit `<!-- AUTO-DOC:... -->` blocks so hand-written prose is never overwritten.

### 2. Memory Management (Consolidated Cron & Streaming Analysis)

- **Single Weekly Cron Allocation:** Six scheduled health checks (uptime, internal links, external release/doc links, repo settings drift, action version pins, and outdated dependencies) execute inside a single `reusable-repo-health.yml` job using streaming Node.js checks with `NODE_OPTIONS: "--max-old-space-size=1024"`, avoiding repeated VM spin-ups and duplicate maintenance issues.
- **Shallow Checkouts & Bounded Diffs:** Every check uses `fetch-depth: 1` (or `2` for PR comparisons) and processes files line-by-line rather than buffering large assets in RAM.

### 3. Future-Proofing (Resilient Contracts & Safe Defaults)

- **Dry-Run & Non-Destructive Defaults:** Branch pruning, stale `needs-info` closure, and automated doc commits default to safe modes (`dry-run: true` or PR-only validation) until explicitly enabled per repository.
- **Backward-Compatible Input Signatures:** All `workflow_call` inputs provide defaults and avoid rigid coupling to specific frameworks or directory layouts.

## Rollout Precautions & Operational Safeguards

- Roll out high-impact core checks first before layering on secondary hygiene, doc, or community workflows.
- Keep `dry-run: true` and non-destructive defaults enabled on branch pruning, stale `needs-info` closure, and automated commits until proven on real repository activity.
- Watch runner minutes and artifact/API rate usage across split/sibling repos (such as Core Pedigree and Community Pedigree Project) by keeping cron schedules weekly and consolidating checks into single digest jobs.
- Maintain a single canonical workflow library/source rather than hand-copying edits across repositories.
- Guard against AI Studio / zip import regressions, rate-limit bursts on external link/uptime checks, and unintended edits outside `<!-- AUTO-DOC:... -->` marker blocks.
- Cross-reference *Workflow Deployment* for step-by-step development, staging, and deployment notes.

---

## 1. Consolidated Multi-Job Secondary Workflows

### 1.1 Unified Weekly Repo-Ops & Health Digest (`reusable-repo-health.yml`)

Consolidates *Live Site Uptime Monitor*, *Built Asset & Internal Link Integrity*, *Dead External Reference & Download Link Watchdog*, *Repository Settings & Branch Protection Drift Guard*, *Pinned Action SHA & Supply-Chain Drift Notifier*, and *Outdated Dependency Digest* into one low-overhead weekly run that opens or updates a single maintenance issue only when findings exist.

```yaml
name: Reusable Weekly Repo-Ops & Health Digest

on:
  workflow_call:
    inputs:
      site-urls:
        description: JSON array of live URLs to verify
        type: string
        default: "[]"
      expected-status:
        type: number
        default: 200
      docs-globs:
        type: string
        default: "README.md,CONTRIBUTING.md,docs"
      ignore-domains:
        type: string
        default: "localhost,127.0.0.1,example.com"
      max-link-checks:
        description: Upper bound on unique URLs checked per run
        type: number
        default: 200
      expected-default-branch:
        type: string
        default: "main"
      expected-pages-branch:
        type: string
        default: "release"
      issue-label:
        type: string
        default: "maintenance"

permissions:
  contents: read
  issues: write

jobs:
  health-digest:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Run Consolidated Uptime, Link, Settings, Action & Dependency Checks
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          SITE_URLS: ${{ inputs.site-urls }}
          EXP_STATUS: ${{ inputs.expected-status }}
          DOCS_PATHS: ${{ inputs.docs-globs }}
          IGNORE_DOMAINS: ${{ inputs.ignore-domains }}
          MAX_LINKS: ${{ inputs.max-link-checks }}
          EXP_DEFAULT: ${{ inputs.expected-default-branch }}
          EXP_PAGES: ${{ inputs.expected-pages-branch }}
          ISSUE_LABEL: ${{ inputs.issue-label }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const { execSync, execFileSync } = require("child_process");

            (async () => {
              const findings = [];

              // 1. Live URL Uptime Check
              for (const url of JSON.parse(process.env.SITE_URLS)) {
                try {
                  const res = await fetch(url, { redirect: "follow" });
                  if (res.status !== Number(process.env.EXP_STATUS)) {
                    findings.push(`- **Uptime:** ${url} returned HTTP ${res.status}`);
                  }
                } catch (err) {
                  findings.push(`- **Uptime:** ${url} failed (${err.message})`);
                }
              }

              // 2. External Docs & Release Link Check
              const ignore = process.env.IGNORE_DOMAINS.split(",").map(s => s.trim()).filter(Boolean);
              const urls = new Set();
              const scanMd = (target) => {
                if (!fs.existsSync(target)) return;
                const stat = fs.statSync(target);
                if (stat.isDirectory()) {
                  for (const e of fs.readdirSync(target)) scanMd(path.join(target, e));
                } else if (target.endsWith(".md")) {
                  const txt = fs.readFileSync(target, "utf8");
                  for (const m of txt.match(/https?:\/\/[^\s)>\]]+/g) || []) urls.add(m);
                }
              };
              process.env.DOCS_PATHS.split(",").map(s => s.trim()).filter(Boolean).forEach(scanMd);

              const MAX_LINKS = Number(process.env.MAX_LINKS);
              const DELAY_MS = 150;
              let checked = 0;
              for (const u of [...urls].slice(0, MAX_LINKS)) {
                if (ignore.some(d => u.includes(d))) continue;
                if (checked++ > 0) await new Promise(r => setTimeout(r, DELAY_MS));
                try {
                  let r = await fetch(u, { method: "HEAD", redirect: "follow" });
                  if (r.status === 405 || r.status === 501) {
                    r = await fetch(u, { method: "GET", redirect: "follow" });
                  }
                  if (r.status === 404 || r.status === 410) {
                    findings.push(`- **Dead Link:** ${u} returned HTTP ${r.status}`);
                  }
                } catch {}
              }
              if (urls.size > MAX_LINKS) {
                console.log(`Link check capped at ${MAX_LINKS} of ${urls.size} unique URLs.`);
              }

              // 3. Repo Settings Drift Check
              try {
                const repo = JSON.parse(execFileSync("gh", ["api", `repos/${process.env.GITHUB_REPOSITORY}`], { encoding: "utf8" }));
                if (repo.default_branch !== process.env.EXP_DEFAULT) {
                  findings.push(`- **Settings Drift:** Default branch is \`${repo.default_branch}\` (expected \`${process.env.EXP_DEFAULT}\`)`);
                }
              } catch {}

              // 3b. Pages Source Drift Check
              try {
                const pages = JSON.parse(execFileSync("gh", ["api", `repos/${process.env.GITHUB_REPOSITORY}/pages`], { encoding: "utf8" }));
                const branch = pages.source && pages.source.branch;
                if (branch && branch !== process.env.EXP_PAGES) {
                  findings.push(`- **Settings Drift:** Pages source branch is \`${branch}\` (expected \`${process.env.EXP_PAGES}\`)`);
                }
              } catch {}

              // 4. Unpinned Workflow Action Tags Check
              if (fs.existsSync(".github/workflows")) {
                for (const wf of fs.readdirSync(".github/workflows")) {
                  if (!/\.ya?ml$/.test(wf)) continue;
                  const yml = fs.readFileSync(path.join(".github/workflows", wf), "utf8");
                  if (/uses:\s*[^\s]+@(main|master)\b/.test(yml)) {
                    findings.push(`- **Action Pinning:** \`.github/workflows/${wf}\` references mutable \`@main\` or \`@master\``);
                  }
                }
              }

              // 5. Outdated npm Dependencies Summary
              if (fs.existsSync("package-lock.json")) {
                try {
                  execSync("npm outdated --json", { encoding: "utf8" });
                } catch (e) {
                  if (e.stdout && e.stdout.trim() !== "{}") {
                    const pkgs = Object.keys(JSON.parse(e.stdout));
                    if (pkgs.length) findings.push(`- **Dependencies:** ${pkgs.length} outdated npm package(s): ${pkgs.slice(0, 10).join(", ")}`);
                  }
                }
              }

              if (!findings.length) {
                console.log("All weekly health checks passed.");
                process.exit(0);
              }

              const title = "Weekly Repository Health & Maintenance Digest";
              const body = `Automated weekly health check detected the following items:\n\n${findings.join("\n")}\n\n_Generated by reusable-repo-health.yml_`;
              const existing = JSON.parse(execFileSync("gh", ["issue", "list", "--label", process.env.ISSUE_LABEL, "--state", "open", "--json", "number,title"], { encoding: "utf8" }));
              const match = existing.find(i => i.title === title);
              if (match) {
                execFileSync("gh", ["issue", "edit", String(match.number), "--body", body], { stdio: "inherit" });
              } else {
                execFileSync("gh", ["label", "create", process.env.ISSUE_LABEL, "--color", "ededed", "--force"], { stdio: "ignore" });
                execFileSync("gh", ["issue", "create", "--title", title, "--body", body, "--label", process.env.ISSUE_LABEL], { stdio: "inherit" });
              }
            })();
          '
```

### 1.2 Unified Automated Docs & Inventory Sync (`reusable-docs-sync.yml`)

Consolidates *Stale Doc & Orphaned Reference Detector*, *Automated Module & File Inventory Generator*, *Offline / PWA Capabilities & Storage Summary*, and *Auto-Updating README & Repo Inventory Table*.

```yaml
name: Reusable Docs & Inventory Sync

on:
  workflow_call:
    inputs:
      source-dirs:
        type: string
        default: "src,android-wrapper"
      architecture-doc:
        type: string
        default: "docs/ARCHITECTURE.md"
      readme-path:
        type: string
        default: "README.md"
      manifest-path:
        type: string
        default: "public/manifest.webmanifest"
      commit-changes:
        type: boolean
        default: false

permissions:
  contents: write

jobs:
  docs-sync:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Validate Doc Paths & Update Marker Blocks
        shell: bash
        env:
          SRC_DIRS: ${{ inputs.source-dirs }}
          ARCH_DOC: ${{ inputs.architecture-doc }}
          README: ${{ inputs.readme-path }}
          MANIFEST: ${{ inputs.manifest-path }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");

            const replaceBlock = (file, marker, content) => {
              if (!fs.existsSync(file)) return;
              const start = `<!-- AUTO-DOC:${marker}-START -->`;
              const end = `<!-- AUTO-DOC:${marker}-END -->`;
              const txt = fs.readFileSync(file, "utf8");
              const re = new RegExp(`${start}[\\s\\S]*?${end}`);
              if (re.test(txt)) {
                fs.writeFileSync(file, txt.replace(re, `${start}\n${content}\n${end}`), "utf8");
              }
            };

            // 1. Validate relative code path references inside Markdown
            const deadRefs = [];
            const checkMd = (p) => {
              if (!fs.existsSync(p)) return;
              const st = fs.statSync(p);
              if (st.isDirectory()) return fs.readdirSync(p).forEach(c => checkMd(path.join(p, c)));
              if (!p.endsWith(".md")) return;
              const txt = fs.readFileSync(p, "utf8");
              const refs = txt.match(/`((?:src|scripts|android-wrapper|docs|\.github)\/[a-zA-Z0-9._\-\/]+)`/g) || [];
              for (const raw of refs) {
                const rel = raw.slice(1, -1).replace(/\/$/, "");
                if (!rel.includes("*") && !fs.existsSync(rel)) deadRefs.push(`${p} -> ${rel}`);
              }
            };
            ["README.md", "docs"].forEach(checkMd);
            if (deadRefs.length) {
              console.error("Broken repository path references in docs:\n" + deadRefs.join("\n"));
              process.exit(1);
            }

            // 2. Generate Module & File Inventory Table
            const rows = ["| Directory | Files | Total Lines |", "| :--- | ---: | ---: |"];
            for (const dir of process.env.SRC_DIRS.split(",").map(s => s.trim()).filter(Boolean)) {
              if (!fs.existsSync(dir)) continue;
              let files = 0, lines = 0;
              const walk = (d) => {
                for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                  const f = path.join(d, e.name);
                  if (e.isDirectory()) walk(f);
                  else {
                    files++;
                    if (/\.(ts|tsx|js|jsx|kt|css|html|json|md)$/.test(e.name)) {
                      lines += fs.readFileSync(f, "utf8").split("\n").length;
                    }
                  }
                }
              };
              walk(dir);
              rows.push(`| \`${dir}/\` | ${files} | ${lines} |`);
            }
            replaceBlock(process.env.ARCH_DOC, "INVENTORY", rows.join("\n"));

            // 3. Summarize PWA Capabilities
            if (fs.existsSync(process.env.MANIFEST)) {
              const m = JSON.parse(fs.readFileSync(process.env.MANIFEST, "utf8"));
              const pwaSummary = `- **App Name:** ${m.name || "N/A"}\n- **Display Mode:** ${m.display || "standalone"}\n- **Start URL:** \`${m.start_url || "/"}\``;
              replaceBlock(process.env.README, "PWA", pwaSummary);
            }
          '

      - name: Commit Updated Generated Doc Sections
        if: ${{ inputs.commit-changes }}
        shell: bash
        run: |
          if ! git diff --quiet; then
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git commit -am "docs: refresh auto-generated inventory and status blocks"
            git push
          fi
```

---

## 2. Standalone Build, Quality & Build-Efficiency Workflows

### 2.1 Cache Warmer, Bundle Diff & Pruner (`reusable-build-hygiene.yml`)

Consolidates *Shared Dependency & Gradle Cache Warmer*, *Preview Bundle & Size Diff Reporter*, *Stale Artifact & Cache Pruner*, and *Stale Branch & PR Cleanup Reminder / Pruner* via a `mode` input.

```yaml
name: Reusable Build & Storage Hygiene

on:
  workflow_call:
    inputs:
      mode:
        description: warm-cache | size-diff | prune-artifacts | prune-branches
        type: string
        required: true
      dist-dir:
        type: string
        default: "dist"
      retention-days:
        type: number
        default: 14
      stale-days:
        type: number
        default: 45
      protected-branches:
        type: string
        default: "main,release,gh-pages"
      dry-run:
        type: boolean
        default: true

permissions:
  contents: write
  actions: write
  pull-requests: write

jobs:
  run-hygiene:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Warm npm Cache
        if: ${{ inputs.mode == 'warm-cache' && hashFiles('package-lock.json') != '' }}
        uses: actions/setup-node@v4
        with:
          node-version: "22"
          cache: "npm"

      - name: Report Bundle Size Summary
        if: ${{ inputs.mode == 'size-diff' }}
        shell: bash
        run: |
          npm ci && npm run build
          SIZE=$(du -sh "${{ inputs.dist-dir }}" | cut -f1)
          echo "### Build Footprint: ${SIZE}" >> "$GITHUB_STEP_SUMMARY"

      - name: Prune Expired Workflow Artifacts
        if: ${{ inputs.mode == 'prune-artifacts' }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          DAYS: ${{ inputs.retention-days }}
        run: |
          node -e '
            const { execFileSync } = require("child_process");
            const cutoff = Date.now() - Number(process.env.DAYS) * 86400000;
            const res = JSON.parse(execFileSync("gh", ["api", `repos/${process.env.GITHUB_REPOSITORY}/actions/artifacts`], { encoding: "utf8" }));
            for (const a of res.artifacts || []) {
              if (new Date(a.created_at).getTime() < cutoff) {
                execFileSync("gh", ["api", "-X", "DELETE", `repos/${process.env.GITHUB_REPOSITORY}/actions/artifacts/${a.id}`]);
              }
            }
          '

      - name: Prune Stale Merged Branches
        if: ${{ inputs.mode == 'prune-branches' }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          PROTECTED: ${{ inputs.protected-branches }}
          DRY_RUN: ${{ inputs.dry-run }}
          STALE_DAYS: ${{ inputs.stale-days }}
        run: |
          git fetch --prune origin
          PROTECTED_LIST=",${PROTECTED},"
          CUTOFF=$(( $(date -u +%s) - STALE_DAYS * 86400 ))
          for BR in $(git branch -r --merged origin/main | sed 's|origin/||' | xargs); do
            [[ "$BR" == "HEAD" || "$BR" == "->" ]] && continue
            [[ "$PROTECTED_LIST" == *",$BR,"* ]] && continue
            LAST=$(git log -1 --format=%ct "origin/$BR" 2>/dev/null || echo 0)
            if [ "$LAST" -gt "$CUTOFF" ]; then
              echo "Keeping recent merged branch: $BR (last commit $(( ( $(date -u +%s) - LAST ) / 86400 ))d old)"
              continue
            fi
            if [ "$DRY_RUN" = "true" ]; then
              echo "[dry-run] Would delete merged branch: $BR"
            else
              git push origin ":refs/heads/$BR" || true
            fi
          done
```

### 2.2 Quality, Media, Determinism & Sitemap Checks (`reusable-web-extras.yml`)

Consolidates *Accessibility & Lighthouse Threshold Gate*, *Image & Media Optimization Check*, *Build Reproducibility & Determinism Check*, and *Automated Sitemap & robots.txt Generator*.

```yaml
name: Reusable Web Quality & Asset Extras

on:
  workflow_call:
    inputs:
      mode:
        description: image-check | determinism | sitemap | lighthouse
        type: string
        required: true
      max-image-kb:
        type: number
        default: 350
      asset-dirs:
        type: string
        default: "public,src/assets"
      dist-dir:
        type: string
        default: "dist"
      base-url:
        type: string
        default: "https://askkim.github.io/Pedigree"
      lighthouse-url:
        type: string
        default: "http://127.0.0.1:4173/"
      min-performance:
        type: number
        default: 0.9
      min-accessibility:
        type: number
        default: 0.9
      min-best-practices:
        type: number
        default: 0.9
      min-seo:
        type: number
        default: 0.9
      lighthouse-advisory:
        description: Report threshold misses without failing the job
        type: boolean
        default: true

permissions:
  contents: read

jobs:
  web-extra:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1536"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Check Image File Size Ceiling
        if: ${{ inputs.mode == 'image-check' }}
        shell: bash
        env:
          MAX_KB: ${{ inputs.max-image-kb }}
          DIRS: ${{ inputs.asset-dirs }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const limit = Number(process.env.MAX_KB) * 1024;
            const oversized = [];
            const walk = (d) => {
              if (!fs.existsSync(d)) return;
              for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                const f = path.join(d, e.name);
                if (e.isDirectory()) walk(f);
                else if (/\.(png|jpe?g|webp|gif|svg)$/i.test(e.name)) {
                  const sz = fs.statSync(f).size;
                  if (sz > limit) oversized.push(`${f} (${(sz / 1024).toFixed(1)} KB)`);
                }
              }
            };
            process.env.DIRS.split(",").map(s => s.trim()).filter(Boolean).forEach(walk);
            if (oversized.length) { console.error("Oversized media assets:\n" + oversized.join("\n")); process.exit(1); }
          '

      - name: Verify Deterministic Build Hashes
        if: ${{ inputs.mode == 'determinism' }}
        shell: bash
        run: |
          npm ci
          npm run build && cp -R "${{ inputs.dist-dir }}" /tmp/build-a
          rm -rf "${{ inputs.dist-dir }}"
          npm run build && cp -R "${{ inputs.dist-dir }}" /tmp/build-b
          diff -rq /tmp/build-a /tmp/build-b

      - name: Enforce Lighthouse Score Thresholds
        if: ${{ inputs.mode == 'lighthouse' }}
        shell: bash
        env:
          LH_URL: ${{ inputs.lighthouse-url }}
          MIN_PERF: ${{ inputs.min-performance }}
          MIN_A11Y: ${{ inputs.min-accessibility }}
          MIN_BP: ${{ inputs.min-best-practices }}
          MIN_SEO: ${{ inputs.min-seo }}
          LH_ADVISORY: ${{ inputs.lighthouse-advisory }}
        run: |
          npm ci
          npm run build
          npx vite preview --port 4173 --host 127.0.0.1 &
          SERVER_PID=$!
          trap 'kill $SERVER_PID 2>/dev/null || true' EXIT
          for i in $(seq 1 30); do
            curl -fsS -o /dev/null "$LH_URL" && break
            sleep 1
          done
          curl -fsS -o /dev/null "$LH_URL" || { echo "Preview server never became ready at $LH_URL" >&2; exit 1; }
          npx --yes lighthouse "$LH_URL" \
            --output=json \
            --output-path=./lighthouse-report.json \
            --only-categories=performance,accessibility,best-practices,seo \
            --chrome-flags="--headless=new --no-sandbox" \
            --quiet
          node -e '
            const fs = require("fs");
            const report = JSON.parse(fs.readFileSync("lighthouse-report.json", "utf8"));
            const floors = {
              performance: Number(process.env.MIN_PERF),
              accessibility: Number(process.env.MIN_A11Y),
              "best-practices": Number(process.env.MIN_BP),
              seo: Number(process.env.MIN_SEO)
            };
            const rows = [];
            const failures = [];
            for (const [key, floor] of Object.entries(floors)) {
              const score = report.categories[key] && report.categories[key].score;
              if (typeof score !== "number") { failures.push(`${key}: category missing from the report`); continue; }
              rows.push(`| ${key} | ${Math.round(score * 100)} | ${Math.round(floor * 100)} |`);
              if (score < floor) failures.push(`${key} scored ${Math.round(score * 100)} (floor ${Math.round(floor * 100)})`);
            }
            fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Lighthouse thresholds\n\n| Category | Score | Floor |\n| --- | ---: | ---: |\n${rows.join("\n")}\n`);
            if (failures.length) {
              console.error("Lighthouse thresholds missed:\n" + failures.join("\n"));
              if (process.env.LH_ADVISORY === "true") {
                console.log("Advisory mode: reporting without failing the job.");
              } else {
                process.exit(1);
              }
            }
          '

      - name: Generate Sitemap & robots.txt
        if: ${{ inputs.mode == 'sitemap' }}
        shell: bash
        env:
          BASE_URL: ${{ inputs.base-url }}
          DIST_DIR: ${{ inputs.dist-dir }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const urls = [];
            const walk = (d) => {
              if (!fs.existsSync(d)) return;
              for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                const f = path.join(d, e.name);
                if (e.isDirectory()) walk(f);
                else if (e.name.endsWith(".html")) {
                  const rel = path.relative(process.env.DIST_DIR, f).replace(/index\.html$/, "");
                  urls.push(`${process.env.BASE_URL.replace(/\/$/, "")}/${rel}`);
                }
              }
            };
            walk(process.env.DIST_DIR);
            const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
              urls.map(u => `  <url><loc>${u}</loc></url>`).join("\n") + `\n</urlset>\n`;
            fs.writeFileSync(path.join(process.env.DIST_DIR, "sitemap.xml"), xml);
            fs.writeFileSync(path.join(process.env.DIST_DIR, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${process.env.BASE_URL.replace(/\/$/, "")}/sitemap.xml\n`);
          '
```

---

## 3. Standalone Data, Recovery & Security Workflows

### 3.1 Zip Import Flattener, Template Sync & Offsite Mirror (`reusable-repo-transfer.yml`)

Consolidates *Zip / Subfolder Import & Flattening Utility*, *Cross-Repo File & Template Sync*, and *Mirror / Secondary Remote Push*.

```yaml
name: Reusable Repo Transfer & Sync Utilities

on:
  workflow_call:
    inputs:
      mode:
        description: flatten-zip | sync-templates | mirror-push
        type: string
        required: true
      zip-path:
        type: string
        default: ""
      target-dir:
        type: string
        default: "."
      target-repos:
        type: string
        default: ""
      sync-paths:
        type: string
        default: ".github/workflows,LICENSE"
      target-branch:
        description: Base branch in each target repository
        type: string
        default: "main"
      dry-run:
        description: Log intended writes without committing, pushing or opening PRs
        type: boolean
        default: true
      branches:
        type: string
        default: "main,release"
    secrets:
      TRANSFER_TOKEN:
        required: false
      MIRROR_URL:
        required: false

permissions:
  contents: write

jobs:
  transfer:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Flatten Uploaded Zip Archive
        if: ${{ inputs.mode == 'flatten-zip' && inputs.zip-path != '' }}
        shell: bash
        env:
          DRY_RUN: ${{ inputs.dry-run }}
        run: |
          TMP=$(mktemp -d)
          unzip -q "${{ inputs.zip-path }}" -d "$TMP"
          TOP=$(find "$TMP" -mindepth 1 -maxdepth 1)
          mkdir -p "${{ inputs.target-dir }}"
          if [ "$(echo "$TOP" | wc -l)" -eq 1 ] && [ -d "$TOP" ]; then
            cp -R "$TOP"/. "${{ inputs.target-dir }}/"
          else
            cp -R "$TMP"/. "${{ inputs.target-dir }}/"
          fi
          rm -rf "$TMP" "${{ inputs.zip-path }}"
          if [ "$DRY_RUN" = "true" ]; then
            echo "[dry-run] Extracted into ${{ inputs.target-dir }}; skipping commit and push."
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add -A
          git commit -m "chore: import and flatten zip archive"
          git push

      - name: Mirror Branches to Secondary Remote
        if: ${{ inputs.mode == 'mirror-push' }}
        shell: bash
        env:
          MIRROR_URL: ${{ secrets.MIRROR_URL }}
          BRANCHES: ${{ inputs.branches }}
          DRY_RUN: ${{ inputs.dry-run }}
        run: |
          git remote add mirror "$MIRROR_URL"
          IFS=',' read -ra BR_ARR <<< "$BRANCHES"
          for B in "${BR_ARR[@]}"; do
            B=$(echo "$B" | xargs)
            if [ -z "$B" ]; then continue; fi
            if [ "$DRY_RUN" = "true" ]; then
              echo "[dry-run] Would force-push origin/${B} to the mirror remote"
            else
              git push mirror "origin/${B}:refs/heads/${B}" --force
            fi
          done

      - name: Sync Template Paths to Target Repositories
        if: ${{ inputs.mode == 'sync-templates' && inputs.target-repos != '' }}
        shell: bash
        env:
          GH_TOKEN: ${{ secrets.TRANSFER_TOKEN }}
          TARGETS: ${{ inputs.target-repos }}
          SYNC_PATHS: ${{ inputs.sync-paths }}
          TARGET_BRANCH: ${{ inputs.target-branch }}
          DRY_RUN: ${{ inputs.dry-run }}
          SOURCE_REPO: ${{ github.repository }}
          SOURCE_SHA: ${{ github.sha }}
        run: |
          IFS=',' read -ra REPOS <<< "$TARGETS"
          IFS=',' read -ra PATHS <<< "$SYNC_PATHS"
          if [ -z "$GH_TOKEN" ]; then
            echo "mode: sync-templates needs TRANSFER_TOKEN (target-repos: $TARGETS)" >&2
            exit 1
          fi
          for REPO in "${REPOS[@]}"; do
            REPO=$(echo "$REPO" | xargs)
            if [ -z "$REPO" ]; then continue; fi
            WORK=$(mktemp -d)
            git clone --depth=1 --branch "$TARGET_BRANCH" "https://x-access-token:${GH_TOKEN}@github.com/${REPO}.git" "$WORK/repo"
            for P in "${PATHS[@]}"; do
              P=$(echo "$P" | xargs)
              if [ -z "$P" ]; then continue; fi
              if [ ! -e "$P" ]; then echo "Skipping missing path: $P"; continue; fi
              mkdir -p "$WORK/repo/$(dirname "$P")"
              cp -R "$P" "$WORK/repo/$(dirname "$P")/"
            done
            cd "$WORK/repo"
            if [ -z "$(git status --porcelain)" ]; then
              echo "No template changes for ${REPO}."
              cd - >/dev/null
              rm -rf "$WORK"
              continue
            fi
            SYNC_BRANCH="chore/template-sync-$(date -u +%Y%m%d-%H%M%S)"
            if [ "$DRY_RUN" = "true" ]; then
              echo "[dry-run] ${REPO}: would push ${SYNC_BRANCH} and open a PR into ${TARGET_BRANCH}"
              git --no-pager diff --stat
              cd - >/dev/null
              rm -rf "$WORK"
              continue
            fi
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git checkout -b "$SYNC_BRANCH"
            git add -A
            git commit -m "chore(sync): sync shared templates from ${SOURCE_REPO}@${SOURCE_SHA:0:7}"
            git push -u origin "$SYNC_BRANCH"
            gh pr create -R "$REPO" --base "$TARGET_BRANCH" --head "$SYNC_BRANCH" \
              --title "chore(sync): sync shared templates" \
              --body "Automated template sync from ${SOURCE_REPO}@${SOURCE_SHA:0:7}."
            cd - >/dev/null
            rm -rf "$WORK"
          done
```

### 3.2 Secret Scan, Dependency Audit & Schema Validator (`reusable-security-data.yml`)

Consolidates *Secret & Credential Scan*, *Dependency & Lockfile Audit*, *License & Third-Party Notice Check*, and *Static Data & Schema Validator*.

```yaml
name: Reusable Security & Static Data Audit

on:
  workflow_call:
    inputs:
      severity-fail-level:
        type: string
        default: "high"
      allowed-licenses:
        type: string
        default: "MIT;ISC;BSD-2-Clause;BSD-3-Clause;Apache-2.0;0BSD;CC0-1.0;AGPL-3.0"
      data-glob:
        type: string
        default: "public/data"

permissions:
  contents: read

jobs:
  audit:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Scan for Accidental Private Keys & Tokens
        shell: bash
        run: |
          if grep -rnE "BEGIN (RSA|OPENSSH|EC|PGP) PRIVATE KEY|ghp_[A-Za-z0-9]{36}|AIza[0-9A-Za-z\-_]{35}" src public android-wrapper 2>/dev/null; then
            echo "Potential secret or private key detected!"
            exit 1
          fi

      - name: Audit npm Dependencies & Licenses
        if: ${{ hashFiles('package-lock.json') != '' }}
        shell: bash
        run: |
          npm ci --ignore-scripts
          npm audit --audit-level="${{ inputs.severity-fail-level }}"
          npx --yes license-checker --summary --onlyAllow "${{ inputs.allowed-licenses }}"

      - name: Validate JSON Data Syntax
        shell: bash
        env:
          DATA_DIR: ${{ inputs.data-glob }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const walk = (d) => {
              if (!fs.existsSync(d)) return;
              for (const e of fs.readdirSync(d, { withFileTypes: true })) {
                const f = path.join(d, e.name);
                if (e.isDirectory()) walk(f);
                else if (e.name.endsWith(".json")) JSON.parse(fs.readFileSync(f, "utf8"));
              }
            };
            walk(process.env.DATA_DIR);
          '
```

### 3.3 Type Reference, Route Catalog, ADR Indexer & Playwright Screenshots (`reusable-doc-generators.yml`)

Consolidates *Type / Schema / Config Reference Extractor*, *Feature & Route / View Catalog Builder*, *ADR & Changelog Indexer*, and *Visual Screenshot & UI State Capture (Playwright)*.

```yaml
name: Reusable Code & UI Documentation Generators

on:
  workflow_call:
    inputs:
      mode:
        description: types | adr-index | screenshots
        type: string
        required: true
      types-glob:
        type: string
        default: "src/types"
      output-doc:
        type: string
        default: "docs/DATA_MODELS.md"
      adr-dir:
        type: string
        default: "docs/adr"
      adr-index-path:
        description: Markdown file that receives the AUTO-DOC ADR index block
        type: string
        default: "docs/adr/README.md"
      commit-changes:
        description: Commit generated reference docs and the ADR index
        type: boolean
        default: false
      site-url:
        type: string
        default: "http://127.0.0.1:4173"
      routes:
        type: string
        default: "/"

permissions:
  contents: write

jobs:
  generate:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: "--max-old-space-size=1024"
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 1

      - name: Extract TypeScript Interfaces to Markdown
        if: ${{ inputs.mode == 'types' }}
        shell: bash
        env:
          TYPES_DIR: ${{ inputs.types-glob }}
          OUT: ${{ inputs.output-doc }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const out = ["# Data Models Reference\n"];
            if (fs.existsSync(process.env.TYPES_DIR)) {
              for (const f of fs.readdirSync(process.env.TYPES_DIR).filter(x => x.endsWith(".ts"))) {
                const txt = fs.readFileSync(path.join(process.env.TYPES_DIR, f), "utf8");
                const blocks = txt.match(/export\s+(interface|type)\s+[^{;]+(\{[\s\S]*?\n\}|[^;]+;)/g) || [];
                if (blocks.length) {
                  out.push(`## \`${f}\`\n\n\`\`\`ts\n${blocks.join("\n\n")}\n\`\`\`\n`);
                }
              }
            }
            fs.mkdirSync(path.dirname(process.env.OUT), { recursive: true });
            fs.writeFileSync(process.env.OUT, out.join("\n"));
          '

      - name: Index Architecture Decision Records
        if: ${{ inputs.mode == 'adr-index' }}
        shell: bash
        env:
          ADR_DIR: ${{ inputs.adr-dir }}
          INDEX_PATH: ${{ inputs.adr-index-path }}
        run: |
          node -e '
            const fs = require("fs");
            const path = require("path");
            const dir = process.env.ADR_DIR;
            const out = process.env.INDEX_PATH;
            if (!fs.existsSync(dir)) {
              console.log(`No ADR directory at ${dir}; nothing to index.`);
              process.exit(0);
            }
            const entries = fs.readdirSync(dir)
              .filter((f) => f.endsWith(".md") && path.resolve(dir, f) !== path.resolve(out))
              .sort();
            const rows = [];
            for (const file of entries) {
              const text = fs.readFileSync(path.join(dir, file), "utf8");
              const title = (text.match(/^#\s+(.+)$/m) || [])[1] || file.replace(/\.md$/, "");
              const status = (text.match(/^\s*(?:[-*]\s*)?\*{0,2}Status\*{0,2}:?\*{0,2}\s*(.+)$/im) || [])[1] || "unknown";
              rows.push(`| [${title}](./${file}) | ${status.trim()} |`);
            }
            const start = "<!-- AUTO-DOC:ADR-INDEX-START -->";
            const end = "<!-- AUTO-DOC:ADR-INDEX-END -->";
            const body = rows.length
              ? ["| Decision | Status |", "| --- | --- |", ...rows].join("\n")
              : "_No ADR files found._";
            const block = `${start}\n${body}\n${end}`;
            fs.mkdirSync(path.dirname(out), { recursive: true });
            const existing = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "# Architecture Decision Records\n";
            const re = new RegExp(`${start}[\\s\\S]*?${end}`);
            const next = re.test(existing) ? existing.replace(re, block) : `${existing.trimEnd()}\n\n${block}\n`;
            fs.writeFileSync(out, next);
            console.log(`Indexed ${rows.length} ADR file(s) into ${out}.`);
          '

      - name: Capture Desktop & Mobile Screenshots
        if: ${{ inputs.mode == 'screenshots' }}
        shell: bash
        env:
          ROUTES: ${{ inputs.routes }}
          SITE_URL: ${{ inputs.site-url }}
        run: |
          npm ci && npm run build
          npm install --no-save playwright
          npx playwright install --with-deps chromium
          npx vite preview --port 4173 --host 127.0.0.1 &
          SERVER_PID=$!
          trap 'kill $SERVER_PID 2>/dev/null || true' EXIT
          for i in $(seq 1 30); do
            curl -fsS -o /dev/null "$SITE_URL" && break
            sleep 1
          done
          node -e '
            const { chromium } = require("playwright");
            const fs = require("fs");
            (async () => {
              fs.mkdirSync("ui-screenshots", { recursive: true });
              const browser = await chromium.launch();
              const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
              for (const r of process.env.ROUTES.split(",").map(s => s.trim()).filter(Boolean)) {
                await page.goto(`${process.env.SITE_URL.replace(/\/$/, "")}${r}`, { waitUntil: "networkidle" });
                const slug = r.replace(/[^a-z0-9]/gi, "_") || "home";
                await page.screenshot({ path: `ui-screenshots/${slug}-desktop.png`, fullPage: true });
              }
              await browser.close();
            })();
          '
          kill $SERVER_PID || true

      - uses: actions/upload-artifact@v4
        if: ${{ inputs.mode == 'screenshots' }}
        with:
          name: ui-screenshots
          path: ui-screenshots
          retention-days: 5

      - name: Commit Generated Reference Docs & ADR Index
        if: ${{ inputs.commit-changes && (inputs.mode == 'types' || inputs.mode == 'adr-index') }}
        shell: bash
        run: |
          if [ -z "$(git status --porcelain)" ]; then
            echo "No generated doc changes to commit."
            exit 0
          fi
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add -A
          git commit -m "docs: refresh generated reference docs and ADR index"
          git push
```

---

## 4. Standalone Issue Triage & Community Workflows

### 4.1 Unified Community Triage, Onboarding & Stale Needs-Info (`reusable-community-ops.yml`)

Consolidates *Issue Template & Bug Report Completeness Triage*, *Duplicate Issue & Related-Item Matcher*, *Feature Idea / Backlog Intake Formatter*, *Good-First-Issue & Contributor Onboarding Guide*, *Stale Needs-Info Follow-Up & Auto-Close*, and *First-Time Contributor Thank-You & Credit Roll*.

```yaml
name: Reusable Community & Issue Operations

on:
  workflow_call:
    inputs:
      mode:
        description: triage-new | onboard-label | stale-needs-info | first-pr-welcome
        type: string
        required: true
      required-headings:
        type: string
        default: "Environment,Steps to Reproduce"
      nudge-days:
        type: number
        default: 14
      close-days:
        type: number
        default: 28
      contributing-path:
        type: string
        default: "CONTRIBUTING.md"

permissions:
  issues: write
  pull-requests: write

jobs:
  community-op:
    runs-on: ubuntu-latest
    steps:
      - name: Triage New Issue Completeness & Related Items
        if: ${{ inputs.mode == 'triage-new' }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          BODY: ${{ github.event.issue.body }}
          TITLE: ${{ github.event.issue.title }}
          NUM: ${{ github.event.issue.number }}
          REQ_HEADINGS: ${{ inputs.required-headings }}
        run: |
          node -e '
            const { execFileSync } = require("child_process");
            const body = process.env.BODY || "";
            const missing = process.env.REQ_HEADINGS.split(",").map(s => s.trim()).filter(h => h && !body.includes(h));
            if (missing.length) {
              execFileSync("gh", ["issue", "edit", process.env.NUM, "--add-label", "needs-info"], { stdio: "inherit" });
              execFileSync("gh", ["issue", "comment", process.env.NUM, "--body", `Thanks for reporting! Please add details for: **${missing.join(", ")}** so we can reproduce this cleanly.`], { stdio: "inherit" });
            }
            const keyword = (process.env.TITLE || "").split(/\s+/).find(w => w.length > 4);
            if (keyword) {
              const dupes = JSON.parse(execFileSync("gh", ["issue", "list", "--search", keyword, "--limit", "4", "--json", "number,title"], { encoding: "utf8" }))
                .filter(i => String(i.number) !== process.env.NUM);
              if (dupes.length) {
                const list = dupes.map(d => `- #${d.number}: ${d.title}`).join("\n");
                execFileSync("gh", ["issue", "comment", process.env.NUM, "--body", `Related issues that may overlap:\n${list}`], { stdio: "inherit" });
              }
            }
          '

      - name: Post Contributor Onboarding Checklist
        if: ${{ inputs.mode == 'onboard-label' && (github.event.label.name == 'good-first-issue' || github.event.label.name == 'help-wanted') }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          NUM: ${{ github.event.issue.number }}
          CONTRIB: ${{ inputs.contributing-path }}
        run: |
          gh issue comment "$NUM" --body "This issue is open for contributions! Run \`npm ci && npm run dev\` locally and see \`${CONTRIB}\` for project conventions."

      - name: Nudge or Close Inactive needs-info Issues Only
        if: ${{ inputs.mode == 'stale-needs-info' }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          NUDGE_DAYS: ${{ inputs.nudge-days }}
          CLOSE_DAYS: ${{ inputs.close-days }}
        run: |
          node -e '
            const { execFileSync } = require("child_process");
            const now = Date.now();
            const issues = JSON.parse(execFileSync("gh", ["issue", "list", "--label", "needs-info", "--state", "open", "--json", "number,updatedAt"], { encoding: "utf8" }));
            for (const i of issues) {
              const ageDays = (now - new Date(i.updatedAt).getTime()) / 86400000;
              if (ageDays >= Number(process.env.CLOSE_DAYS)) {
                execFileSync("gh", ["issue", "close", String(i.number), "--comment", "Closing due to inactivity while awaiting requested details. Feel free to reopen with reproduction info."]);
              } else if (ageDays >= Number(process.env.NUDGE_DAYS)) {
                execFileSync("gh", ["issue", "comment", String(i.number), "--body", "Gentle bump: still awaiting the requested environment/reproduction details."]);
              }
            }
          '

      - name: Welcome First-Time PR Contributor
        if: ${{ inputs.mode == 'first-pr-welcome' && github.event.pull_request.author_association == 'FIRST_TIME_CONTRIBUTOR' }}
        shell: bash
        env:
          GH_TOKEN: ${{ github.token }}
          NUM: ${{ github.event.pull_request.number }}
        run: |
          gh pr comment "$NUM" --body "Welcome and thank you for your first pull request! CI checks will run automatically."
```

---

## 5. Minimal Repo-Ops Caller Template (`.github/workflows/repo-ops.yml`)

Attach all Secondary operational automations to any existing or new repository with a single caller file:

```yaml
name: Repository Operations

on:
  schedule:
    - cron: "0 2 * * 0" # Sunday 02:00 UTC — a weekly slot that does not collide with security-audit.yml
  workflow_dispatch:
  issues:
    types: [opened, labeled]
  pull_request_target:
    types: [opened]

jobs:
  weekly-health:
    if: ${{ github.event_name == 'schedule' || github.event_name == 'workflow_dispatch' }}
    uses: ./.github/workflows/reusable-repo-health.yml
    with:
      site-urls: '["https://askkim.github.io/Pedigree/"]'

  stale-needs-info:
    if: ${{ github.event_name == 'schedule' }}
    uses: ./.github/workflows/reusable-community-ops.yml
    with:
      mode: "stale-needs-info"

  triage-opened:
    if: ${{ github.event_name == 'issues' && github.event.action == 'opened' }}
    uses: ./.github/workflows/reusable-community-ops.yml
    with:
      mode: "triage-new"

  onboard-labeled:
    if: ${{ github.event_name == 'issues' && github.event.action == 'labeled' }}
    uses: ./.github/workflows/reusable-community-ops.yml
    with:
      mode: "onboard-label"

  welcome-pr:
    if: ${{ github.event_name == 'pull_request_target' }}
    uses: ./.github/workflows/reusable-community-ops.yml
    with:
      mode: "first-pr-welcome"
```

---

## Repository wiring (this repository)

### Overlap with the workflows that already run

| Plan file | Existing workflow | Relationship |
| --- | --- | --- |
| `reusable-security-data.yml` (§3.2) | `security-audit.yml` | Already checks tracked `.env`/keystore files, the wrapper dependency policy, and runs `npm audit` advisorily on a weekly cron. §3.2 adds `license-checker` and JSON data validation; the wrapper policy should stay where it is. |
| `reusable-repo-transfer.yml` `flatten-zip` (§3.1) | `unzip.yml` | The same operation, hardcoded to `android-wrapper` and triggered by `workflow_dispatch`. Two paths to one commit; retire one. |
| `reusable-docs-sync.yml` (§1.2) | `npm run verify:modules` / `list-modules.ts --write` | Both generate inventories, and `verify:modules` already fails CI on drift. The AUTO-DOC inventory block must not become a second, disagreeing source for `MODULES.md`. |
| `reusable-repo-health.yml` (§1.1) | `security-audit.yml` cron `0 6 * * 1` | Two weekly crons on the same day; consolidate or accept two Monday runs. |
| `reusable-web-extras.yml` `sitemap` (§2.2) | `public/sitemap.xml` + `verify:site-identity` | The generator writes `dist/sitemap.xml` from `base-url`; `verify:site-identity --base="/<repo>/"` fails when a `<loc>` disagrees, so `base-url` must match the Pages subpath exactly. |
| `reusable-web-extras.yml` `lighthouse` (§2.2), `reusable-doc-generators.yml` `screenshots` (§3.3) | none | New; both need a served build plus Chrome/Playwright, which this repo does not install. |
| `reusable-community-ops.yml` (§4.1) | none | New; depends on the labels that the Primary plan's `reusable-triage-core.yml` (§2.13) creates. |
| `reusable-build-hygiene.yml` (§2.1) | none | New; nothing currently prunes artifacts, branches or caches. |

### Input overrides this repository needs

| Input | Plan default | This repository | Why |
| --- | --- | --- | --- |
| `site-urls` (§1.1) | `[]` | `'["https://askkim.github.io/Pedigree/"]'` | The live Pages URL, served from `release`. |
| `expected-pages-branch` (§1.1) | `release` | `release` (unchanged) | Matches the documented Pages source. |
| `docs-globs` (§1.1) | `README.md,CONTRIBUTING.md,docs` | add `ARCHITECTURE.md`, `ROADMAP.md` | Both carry external links that rot. |
| `source-dirs` (§1.2) | `src,android-wrapper` | `scripts,android-wrapper` | `MODULES.md` is generated from `src` and gated by `verify:modules`; the AUTO-DOC block must not become a second inventory of the same directory. |
| `architecture-doc` (§1.2) | `docs/ARCHITECTURE.md` | `ARCHITECTURE.md` | This repo keeps it at the root. |
| `manifest-path` (§1.2) | `public/manifest.webmanifest` | `dist/manifest.webmanifest` | The manifest is generated by vite-plugin-pwa, not committed. |
| `base-url` (§2.2) | `https://askkim.github.io/Pedigree` | `https://askkim.github.io/<repo>` | Must match the Pages subpath `verify:site-identity` enforces. |
| `base-url` in `verify:site-identity` terms | n/a | `/Pedigree/` | `npm run verify:site-identity -- --base="/Pedigree/"` is the authority. |
| `protected-branches` (§2.1) | `main,release,gh-pages` | `main,release` | Pages is served by branch, not `gh-pages`. |
| `contributing-path` (§4.1) | `CONTRIBUTING.md` | matches | Present at the root. |

## Implementation order & verification

1. **`reusable-repo-health.yml` (§1.1)** — `workflow_dispatch` only at first, `site-urls` set to the Pages URL. Verify: run it once and confirm it opens exactly one issue and no duplicates on a second run.
2. **`reusable-docs-sync.yml` (§1.2)** — `commit-changes: false`. Verify: the dead-reference check passes on the current tree, and the inventory block is written only between its markers.
3. **`reusable-build-hygiene.yml` (§2.1)** — `warm-cache` and `size-diff` only; `prune-branches` stays `dry-run: true` until the log shows the expected branch list.
4. **`reusable-security-data.yml` (§3.2)** — `npm audit --audit-level=high` is advisory in `security-audit.yml` today; run the license check before making it gating, because `license-checker` flags transitively.
5. **`reusable-web-extras.yml` (§2.2)** — `image-check` and `determinism` first; `lighthouse` only after the floors are measured; `sitemap` last, or not at all (see open questions).
6. **`reusable-repo-transfer.yml` (§3.1) and `reusable-doc-generators.yml` (§3.3)** — `dry-run: true` and `commit-changes: false` first; both write to repositories.
7. **`reusable-community-ops.yml` (§4.1)** — after the read-only checks, because it comments on and closes issues.
8. **`docs/WORKFLOW_DEPLOYMENT.md` — the actual final step, once §1–§7 have shipped.** Clean up and re-baseline the deployment guide against the tree that now exists, then decide where it belongs:
   - **Rewrite its contradictions to the decided values**: Node `--max-old-space-size=1536` and Gradle `-Xmx1536m` (the guide's `4096` / `-Xmx3072m` are stale), and its cron `0 2 * * 0`, which now matches the corrected §5 caller while `security-audit.yml` keeps `0 6 * * 1`. State the single file that sets each value.
   - **Replace planned-state language with what shipped**: which callers exist, which `mode` values are live, whether the shared library is `pedigree-org/github-workflows@v1` or the local `.github/workflows/` fallback, and whether `ci.yml` was replaced or run alongside.
   - **Re-point the cross-references.** The guide cites `docs/plans/plan-primary-workflows.md` and `docs/plans/plan-secondary-workflows.md`; finished plans are deleted by repo rule, so it must link the real `reusable-*.yml` files instead.
   - **State the live-hosting boundary in the guide itself**: `deploy-pages.yml`, `release.yml` and `build-android-apk.yml` serve users; promotion from `main` to `release` is the owner's republish, not a CI side effect.
   - **Decide the location once.** `docs/WORKFLOW_DEPLOYMENT.md` already sits logically beside `docs/HOW_TO_UPDATE_RELEASE_FROM_MAIN.md`; move it to `docs/workflows/DEPLOYMENT.md` only if more workflow docs land beside it, and fix every inbound link in the same change.
   - **Verify it, don't just reread it**: every command it names must still exist (`npm run verify`, `npm run build`, `npm run verify:chunks`, `npm run verify:site-identity -- --base="/<repo>/"`), every path it cites must resolve on disk, and `npm run verify` must stay green afterwards.

`npm run verify` does not lint workflow YAML. A workflow change is verified by `guardrails.yml` (PyYAML key check) or by actionlint once the Primary plan's §2.12 lands; every other gate in this plan wraps a command that already exists in `package.json`.

## Decisions (owner, 2026-11-28)

1. **Library home is local** — every caller uses `./.github/workflows/reusable-*.yml`.
2. **Wire everything that does not touch `release`;** Pages keeps serving `release` exactly as it does today.
3. **`ci.yml` keeps running unchanged** while the Primary plan's caller ships in parallel as `ci-reusable.yml`.
4. **No tokens or mirror exist**, so `sync-templates`, `mirror-push` and the Primary plan's `core-sync` stay unwired. `TRANSFER_TOKEN` is now `required: false` so the other modes run without it, and `sync-templates` fails with a clear message if it is missing.
5. **One weekly cron: `0 2 * * 0`.** `security-audit.yml` keeps `0 6 * * 1`, so the two never collide; the §5 caller now matches.
6. **Thresholds stay advisory until measured** — Lighthouse reports via `lighthouse-advisory: true`, and the gzip budget reports, because an unmeasured number is not a gate.
7. **`commit-changes: false` everywhere.** The doc generator holds `contents: write` but writes nothing until that is deliberately flipped.

### Wiring set for this repository

| Mode | Wired here? | Notes |
| --- | --- | --- |
| §1.1 `repo-health` | Yes, `workflow_dispatch` first | `site-urls` = the live Pages URL, then the Sunday cron. The default `max-link-checks: 200` already covers this tree: `README.md` + `CONTRIBUTING.md` + `ARCHITECTURE.md` + `ROADMAP.md` + `docs/` hold 69 unique external URLs today. |
| §1.2 `docs-sync` | Yes, `commit-changes: false` | `architecture-doc: ARCHITECTURE.md`, `manifest-path: dist/manifest.webmanifest`, `source-dirs: scripts,android-wrapper`. |
| §2.1 `warm-cache`, `size-diff` | Yes | No writes; `size-diff` only reports. |
| §2.1 `prune-branches` | Yes, `dry-run: true` | Flip to `false` once the log lists exactly the branches worth deleting. |
| §2.1 `prune-artifacts` | Yes | Expired artifacts only, `retention-days: 14`. |
| §2.2 `image-check`, `determinism` | Yes | `asset-dirs: public` — there is no `src/assets` in this repo. |
| §2.2 `lighthouse` | Yes, advisory | `lighthouse-advisory: true` until real scores are measured. |
| §2.2 `sitemap` | No | `public/sitemap.xml` + `verify:site-identity` stay authoritative. |
| §3.2 `security-data` | Yes | Adds `license-checker` + JSON validation to what `security-audit.yml` already does. |
| §3.3 `types` | Yes, `commit-changes: false` | `types-glob: src/domain` — this repo has no `src/types`. |
| §3.3 `adr-index` | Yes, `commit-changes: false` | `adr-dir: docs/decisions`, `adr-index-path: docs/decisions/README.md` — ADRs already live there as `0001-*.md`. |
| §3.3 `screenshots` | Yes, artifact only | Needs a served build; uploads, never commits. |
| §3.1 `flatten-zip` | No | Duplicates the existing `unzip.yml`. |
| §3.1 `sync-templates`, `mirror-push` | No | No `TRANSFER_TOKEN`, no mirror remote. |
| §4.1 `triage-new`, `onboard-label` | Yes | Comment-only and idempotent by construction. |
| §4.1 `first-pr-welcome` | Yes | Comment-only; `pull_request_target` with no checkout. |
| §4.1 `stale-needs-info` | Not at first | It closes issues; enable after the nudge wording has been seen on real activity. |

