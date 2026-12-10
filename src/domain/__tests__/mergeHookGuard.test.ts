import { describe, expect, it } from 'vitest';
import { missingMergeHookCommands } from '../../../scripts/merge-hook-guard';

const HOOK = [
  '#!/bin/sh',
  'set -u',
  '',
  'stale() {',
  '  echo "[merge] !!!   npm run knowledge:write"',
  '  echo "[merge] !!!   npx tsx scripts/regen-agent-config.ts"',
  '}',
  '',
  "must 'module list' npx tsx scripts/list-modules.ts --write",
  "must 'inventory counts' npx tsx scripts/verify-inventory.ts --write",
  "must 'knowledge base' npm run -s knowledge:write",
  "must 'agent config' npm run -s regen:agent-config",
  "must 'rules load' npm run -s rules:load",
].join('\n');

describe('merge-hook guard', () => {
  it('accepts the hook that runs every render and the rules reload', () => {
    expect(missingMergeHookCommands(HOOK)).toEqual([]);
  });

  it('fails when the knowledge base call is gone even though the banner still names it', () => {
    const text = HOOK.replace("must 'knowledge base' npm run -s knowledge:write", '');
    expect(missingMergeHookCommands(text)).toEqual(['knowledge:write']);
  });

  it('fails when the agent-config call is gone even though the banner still names it', () => {
    const text = HOOK.replace("must 'agent config' npm run -s regen:agent-config", '');
    expect(missingMergeHookCommands(text)).toEqual(['regen:agent-config']);
  });

  it('fails when the rules reload is gone, so a merge cannot leave the receipt stale', () => {
    const text = HOOK.replace("must 'rules load' npm run -s rules:load", '');
    expect(missingMergeHookCommands(text)).toEqual(['rules:load']);
  });

  it('does not count a comment or an echoed command as running it', () => {
    const text = [
      '#!/bin/sh',
      '# npm run -s knowledge:write',
      '# npm run -s regen:agent-config',
      '# npm run -s rules:load',
      'echo "run npm run knowledge:write and npm run regen:agent-config by hand"',
    ].join('\n');
    expect(missingMergeHookCommands(text)).toEqual([
      'knowledge:write',
      'regen:agent-config',
      'rules:load',
    ]);
  });
});
