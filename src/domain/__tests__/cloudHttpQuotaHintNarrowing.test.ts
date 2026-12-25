/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Regression: a 403 whose body merely contains the word "space" ("Workspace not found", "namespace
 * not found") was classified as a quota failure and tripped the circuit breaker that pauses cloud
 * sync and prunes cloud backups.
 */

import { describe, expect, it } from 'vitest';
import { classifyCloudHttpResponse } from '../cloudAppFolderSync';

describe('classifyCloudHttpResponse: 403 quota hints', () => {
  it('does not treat "workspace" or "namespace" as a storage-quota failure', () => {
    const workspace = classifyCloudHttpResponse({
      status: 403,
      bodyText: '{"error":{"message":"Workspace not found"}}',
      isWriteOperation: false,
    });
    expect(workspace.isQuotaBreakerTrigger).toBe(false);
    expect(workspace.kind).toBe('forbidden_403_other');

    const namespace = classifyCloudHttpResponse({
      status: 403,
      bodyText: '{"error":{"message":"namespace not found"}}',
      isWriteOperation: false,
    });
    expect(namespace.isQuotaBreakerTrigger).toBe(false);
  });

  it('still trips on the phrases that really mean storage is full', () => {
    for (const bodyText of [
      '{"error":{"errors":[{"reason":"storageQuotaExceeded"}]}}',
      '{"error":{"message":"The user has exceeded their storage quota"}}',
      '{"error":{"message":"You are out of storage space"}}',
    ]) {
      const result = classifyCloudHttpResponse({ status: 403, bodyText, isWriteOperation: false });
      expect(result.isQuotaBreakerTrigger, bodyText).toBe(true);
      expect(result.breakerStatusCode).toBe(403);
    }
  });

  it('a bare write 403 no longer trips the breaker; scope-deny outcome unchanged (Helium 6.2)', () => {
    const writeFallback = classifyCloudHttpResponse({ status: 403, bodyText: '', isWriteOperation: true });
    expect(writeFallback.isQuotaBreakerTrigger).toBe(false);

    const scopeDeny = classifyCloudHttpResponse({
      status: 403,
      bodyText: '{"error":{"errors":[{"reason":"insufficientPermissions"}]}}',
      isWriteOperation: true,
    });
    expect(scopeDeny.kind).toBe('forbidden_403_other');
    expect(scopeDeny.isQuotaBreakerTrigger).toBe(false);
  });
});
