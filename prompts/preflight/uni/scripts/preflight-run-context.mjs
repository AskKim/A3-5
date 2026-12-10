#!/usr/bin/env node
//
// PART 1 — FOR HUMANS: Reports which preflight phases and steps are ready, open or blocked for this branch and version.
// PART 2 — FOR AI / DEVELOPERS:
//
// prompts/preflight/uni/scripts/preflight-run-context.mjs — Zero-dependency preflight context & readiness inspector
// Last Updated: 2026-12-02T05:00:00-08:00

import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import path from 'node:path';

const args = process.argv.slice(2);
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
};

const branchArg = getArg('--branch');
const versionArg = getArg('--version');
const dryRun = args.includes('--dry-run');

function readTextSafe(relPath) {
  const abs = path.resolve(relPath);
  if (!existsSync(abs)) return null;
  try {
    return readFileSync(abs, 'utf8').trim();
  } catch {
    return null;
  }
}

function readJsonSafe(relPath) {
  const abs = path.resolve(relPath);
  if (!existsSync(abs)) return { ok: false, exists: false, data: null, error: 'missing' };
  try {
    return { ok: true, exists: true, data: JSON.parse(readFileSync(abs, 'utf8')), error: null };
  } catch (err) {
    return {
      ok: false,
      exists: true,
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

let gitHead = 'sandbox-uncommitted';
let gitAvailable = false;
try {
  gitHead = execSync('git rev-parse HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  gitAvailable = Boolean(gitHead);
} catch {
  gitAvailable = false;
}

const pkg = readJsonSafe('package.json');
const config = readJsonSafe('prompts/preflight/uni/preflight.config.json');
const manifest = readJsonSafe('prompts/preflight/uni/manifest/preflight.manifest.json');
const schema = readJsonSafe('prompts/preflight/uni/preflight-state.schema.json');
const state = readJsonSafe('docs/preflight-state.json');

// The runtime is part of the answer, not an afterthought. `.nvmrc` and `engines.node` name the one
// supported major, and a runner on any other one gets a green suite that is not the runtime CI ships —
// say so here, before a five-minute suite, instead of only in the sweep's last gate.
const nvmrc = readTextSafe('.nvmrc');
const requiredMajor = nvmrc ? nvmrc.replace(/^v/, '').split('.')[0] : null;
const runningMajor = process.versions.node.split('.')[0];
const nodeSupported = requiredMajor === null ? true : runningMajor === requiredMajor;
const warnings = [];
if (nvmrc === null) {
  warnings.push('.nvmrc is missing — ci.yml reads the runtime through `node-version-file`');
}
if (!nodeSupported) {
  const engines = pkg.data?.engines?.node ?? 'unset';
  warnings.push(
    `Node ${process.versions.node} is UNSUPPORTED, not merely different: .nvmrc names ${requiredMajor}` +
      ` and engines.node is "${engines}", so CI installs ${requiredMajor}.x — a green run on this` +
      ` major is not the runtime that ships. Re-run the suite on ${requiredMajor}.x before trusting a` +
      ' gate result.'
  );
}

const validationErrors = [];
for (const [label, res] of [
  ['prompts/preflight/uni/preflight.config.json', config],
  ['prompts/preflight/uni/manifest/preflight.manifest.json', manifest],
  ['prompts/preflight/uni/preflight-state.schema.json', schema],
]) {
  if (!res.ok) {
    validationErrors.push(`${label}: ${res.error}`);
  }
}

const summary = {
  ok: validationErrors.length === 0,
  dry_run: dryRun,
  environment: gitAvailable ? 'local-cli' : 'sandbox',
  runtime: {
    node: process.versions.node,
    required_major: requiredMajor,
    supported: nodeSupported,
  },
  git_available: gitAvailable,
  head_sha: gitHead,
  branch: branchArg ?? state.data?.active_branch ?? 'unknown',
  target_version: versionArg ?? state.data?.target_version ?? pkg.data?.version ?? 'unknown',
  preflight_state_present: state.exists,
  ai_studio_status: state.data?.ai_studio_status ?? 'pending',
  antigravity_status: state.data?.antigravity_status ?? 'pending',
  resume_cursor: state.data?.resume_cursor ?? null,
  manifest_steps: Array.isArray(manifest.data?.steps) ? manifest.data.steps.length : 0,
  validation_errors: validationErrors,
  warnings,
};

for (const warning of warnings) {
  console.warn(`[preflight-run-context] WARN — ${warning}`);
}
console.log(JSON.stringify(summary, null, 2));
if (!summary.ok) {
  process.exit(1);
}
