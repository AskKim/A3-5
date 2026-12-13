/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildPromptsCatalogManifest,
  isValidPromptsManifest,
  parsePromptEntry,
  partitionPromptsByStatus,
  PROMPTS_FILE_STRUCTURE_BREADCRUMB,
  PROMPTS_FOLDER_PATH,
  PROMPTS_MOVED_DOCUMENTATION_NOTE,
} from '../promptsCatalog';

describe('promptsCatalog — /prompts/ inventory, protection flags & active/archived split', () => {
  it('lists every prompt in the /prompts tree, including the preflight step library', () => {
    const promptsDir = path.resolve(process.cwd(), 'prompts');

    const filesByPath: Record<string, string> = {};
    const collect = (dir: string, prefix: string): void => {
      for (const name of fs.readdirSync(dir)) {
        if (name.startsWith('.')) continue;
        const fullPath = path.join(dir, name);
        const relativePath = `${prefix}/${name}`;
        if (fs.lstatSync(fullPath).isDirectory()) {
          collect(fullPath, relativePath);
          continue;
        }
        if (name.toLowerCase().endsWith('.md')) {
          filesByPath[relativePath] = fs.readFileSync(fullPath, 'utf8');
        }
      }
    };
    collect(promptsDir, 'prompts');

    const manifest = buildPromptsCatalogManifest(filesByPath, '2026-11-18T10:00:00.000Z');
    expect(manifest.folderPath).toBe('/prompts');
    expect(isValidPromptsManifest(manifest)).toBe(true);

    const paths = manifest.entries.map((entry) => entry.relativePath);

    expect(paths).toEqual(
      expect.arrayContaining([
        'prompts/fix_error_log_prompt.md',
        'prompts/master_system_prompt.md',
        'prompts/master_system_prompt_old_v1.md',
        'prompts/master_system_prompt_old_v2.md',
        'prompts/master_system_prompt_old_v4.md',
        'prompts/resume_backlog_plan_prompt.md',
        'prompts/start_new_backlog_prompt.md',
        'prompts/preflight/uni/human-review-needed.md',
        'prompts/preflight/uni/pf-launcher-uni.md',
        'prompts/preflight/uni/pf-release-uni.md',
        'prompts/preflight/uni/run/a11y-check.md',
        'prompts/preflight/uni/run/a11y.md',
        'prompts/preflight/uni/run/agent-optimization-audit.md',
        'prompts/preflight/uni/run/ai.md',
        'prompts/preflight/uni/run/audit.md',
        'prompts/preflight/uni/run/backup-check.md',
        'prompts/preflight/uni/run/backup-setup.md',
        'prompts/preflight/uni/run/ci-guide.md',
        'prompts/preflight/uni/run/ci-setup.md',
        'prompts/preflight/uni/run/click-through.md',
        'prompts/preflight/uni/run/engine-hygiene.md',
        'prompts/preflight/uni/run/crawl-guide.md',
        'prompts/preflight/uni/run/crawl-setup.md',
        'prompts/preflight/uni/run/data-lifecycle.md',
        'prompts/preflight/uni/run/guardrails.md',
        'prompts/preflight/uni/run/hardening-check.md',
        'prompts/preflight/uni/run/hardening-setup.md',
        'prompts/preflight/uni/run/memory-audit.md',
        'prompts/preflight/uni/run/modularity-check.md',
        'prompts/preflight/uni/run/platform-check.md',
        'prompts/preflight/uni/run/release-check.md',
        'prompts/preflight/uni/run/release-recovery.md',
        'prompts/preflight/uni/run/release-plan.md',
        'prompts/preflight/uni/run/release-recovery.md',
        'prompts/preflight/uni/run/regression-check.md',
        'prompts/preflight/uni/run/reusability-check.md',
        'prompts/preflight/uni/run/scripts-lint-setup.md',
        'prompts/preflight/uni/run/security-check.md',
        'prompts/preflight/uni/run/security-setup.md',
        'prompts/preflight/uni/run/seed-handshake.md',
        'prompts/preflight/uni/run/spaghetti-audit.md',
        'prompts/preflight/uni/run/ver-update.md',
      ])
    );
    expect(paths).toHaveLength(41);

    // Readmes, the pristine launcher template and the JSON schema doc are not prompts.
    expect(paths.some((entryPath) => entryPath.includes('/read/'))).toBe(false);
    expect(paths.some((entryPath) => entryPath.includes('/templates/'))).toBe(false);
    expect(paths.some((entryPath) => entryPath.includes('/reports/'))).toBe(false);
    expect(paths).not.toContain('prompts/preflight/uni/pf-launcher-uni-readme.md');
    expect(paths).not.toContain('prompts/preflight/uni/pf-launcher-uni-wiring.md');
    expect(paths.some((entryPath) => entryPath.endsWith('.schema.json.md'))).toBe(false);

    const rootPrompts = manifest.entries.filter(
      (entry) => !entry.relativePath.slice('prompts/'.length).includes('/')
    );
    expect(rootPrompts).toHaveLength(7);
    for (const entry of rootPrompts) {
      expect(entry.protectedDoNotRemove).toBe(true);
      expect(entry.protectionFlag).toBe('DO_NOT_REMOVE_WITHOUT_CONFIRMATION');
      expect(entry.summary.length).toBeGreaterThan(20);
    }

    const stepPrompts = manifest.entries.filter((entry) =>
      entry.relativePath.startsWith('prompts/preflight/uni/run/')
    );
    expect(stepPrompts).toHaveLength(31);
    for (const entry of stepPrompts) {
      expect(entry.title.length).toBeGreaterThan(3);
      expect(entry.summary.length).toBeGreaterThan(20);
      // Summaries come from the step's Purpose / human brief, never its metadata header.
      expect(entry.summary).not.toMatch(/^\*\*?Last Updated/i);
      expect(entry.whenToUse).toContain('Preflight step');
    }

    expect(
      manifest.entries.find((entry) => entry.relativePath === 'prompts/preflight/uni/run/engine-hygiene.md')
        ?.title
    ).toBe('Engine Hygiene & PII Check');

    const { active, archived } = partitionPromptsByStatus(manifest.entries);
    expect(active).toHaveLength(38);
    expect(archived.map((e) => e.relativePath)).toEqual([
      'prompts/master_system_prompt_old_v4.md',
      'prompts/master_system_prompt_old_v2.md',
      'prompts/master_system_prompt_old_v1.md',
    ]);
  });

  it('parses newly added custom prompts or scripts dynamically and detects missing lock flags', () => {
    const customActive = parsePromptEntry(
      '/prompts/release_audit_script.md',
      `# Release Audit Checklist\n\nVerify offline SQLite backups and bundle budgets before tagging.\n`
    );
    expect(customActive.status).toBe('active');
    expect(customActive.title).toBe('Release Audit Checklist');
    expect(customActive.protectedDoNotRemove).toBe(false);
    expect(customActive.protectionFlag).toBeNull();
    expect(customActive.summary).toContain('Verify offline SQLite backups');

    const customArchived = parsePromptEntry(
      'prompts/legacy_migration_old_v0.md',
      `<!-- DO_NOT_REMOVE_WITHOUT_CONFIRMATION: true -->\n# Legacy Migration\n\nOld script.\n`
    );
    expect(customArchived.status).toBe('archived');
    expect(customArchived.protectedDoNotRemove).toBe(true);
  });

  it('exposes root folder breadcrumb constants and relocation documentation note', () => {
    expect(PROMPTS_FOLDER_PATH).toBe('/prompts');
    expect(PROMPTS_FILE_STRUCTURE_BREADCRUMB).toEqual(['Pedigree (Repo Root)', 'prompts']);
    expect(PROMPTS_MOVED_DOCUMENTATION_NOTE).toContain('/prompts/');
    expect(PROMPTS_MOVED_DOCUMENTATION_NOTE).toContain('PromptsDirectoryScreen.tsx');
  });

  it('rejects malformed prompts-manifest payloads cleanly', () => {
    expect(isValidPromptsManifest(null)).toBe(false);
    expect(isValidPromptsManifest({})).toBe(false);
    expect(
      isValidPromptsManifest({
        folderPath: '/prompts',
        scannedAtIso: '2026-11-18T00:00:00.000Z',
        entries: [{ filename: 'broken.md' }],
      })
    ).toBe(false);
  });
});
