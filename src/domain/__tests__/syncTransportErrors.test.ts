/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Grouped sync transport errors: peer wire kind checks, pairing-token errors and cloud HTTP quota
 * hint narrowing.
 */

import { describe, expect, it } from 'vitest';
import {
  decodeP2pSignalToken,
  encodeP2pSignalToken,
  parseP2pWireOrDeltaPayload,
} from '../p2pSyncProtocol';
import { classifyCloudHttpResponse } from '../cloudAppFolderSync';

describe('parseP2pWireOrDeltaPayload: the wire kind must be one it speaks', () => {
  it('refuses a delta from a protocol version it does not speak', () => {
    expect(() =>
      parseP2pWireOrDeltaPayload(
        JSON.stringify({ kind: 'pedigree-p2p-delta-v9', senderDeviceId: 'peer', operations: [] })
      )
    ).toThrow(/valid Pedigree P2P or delta outbox message/);
  });

  it('refuses an unrelated kind that happens to carry an operations array', () => {
    expect(() =>
      parseP2pWireOrDeltaPayload(
        JSON.stringify({ kind: 'something-else', senderDeviceId: 'peer', operations: [] })
      )
    ).toThrow(/valid Pedigree P2P or delta outbox message/);
  });

  it('still accepts both kinds it speaks, a bare operations array, and an ack', () => {
    const wire = parseP2pWireOrDeltaPayload(
      JSON.stringify({ kind: 'pedigree-p2p-delta-v1', senderDeviceId: 'peer-a', operations: [] })
    );
    expect([wire.messageKind, wire.senderDeviceId]).toEqual(['delta', 'peer-a']);

    const file = parseP2pWireOrDeltaPayload(
      JSON.stringify({
        format: 'pedigree-delta-v1',
        device_id: 'peer-b',
        exported_at: '2026-12-03T00:00:00.000Z',
        operations: [],
      })
    );
    expect([file.messageKind, file.senderDeviceId]).toEqual(['delta', 'peer-b']);

    const bare = parseP2pWireOrDeltaPayload(JSON.stringify([{ bogus: true }]));
    expect(bare.messageKind).toBe('delta');

    const ack = parseP2pWireOrDeltaPayload(
      JSON.stringify({ kind: 'pedigree-p2p-ack-v1', senderDeviceId: 'peer-c', receivedCount: 2 })
    );
    expect(ack.messageKind).toBe('ack');
  });
});

describe('decodeP2pSignalToken: a corrupt code reports a pairing-code error', () => {
  it('reports the pairing-code message instead of a JSON syntax error', () => {
    expect(() => decodeP2pSignalToken('!!!not-base64!!!')).toThrow(/Invalid LAN P2P pairing code/);
    expect(() => decodeP2pSignalToken('CP-LAN1:@@@not-base64@@@')).toThrow(
      /Invalid LAN P2P pairing code/
    );
    expect(() => decodeP2pSignalToken('{"v":1,')).toThrow(/Invalid LAN P2P pairing code/);
  });

  it('round-trips a real offer envelope', () => {
    const token = encodeP2pSignalToken({
      v: 1,
      type: 'offer',
      deviceId: 'dev-a',
      sdp: 'v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\n',
      createdAtIso: '2026-12-03T00:00:00.000Z',
    });
    const decoded = decodeP2pSignalToken(token);
    expect([decoded.type, decoded.deviceId, decoded.sdp]).toEqual([
      'offer',
      'dev-a',
      'v=0\r\no=- 1 1 IN IP4 0.0.0.0\r\n',
    ]);
  });

  it('keeps the shape checks that were already there', () => {
    expect(() => decodeP2pSignalToken('')).toThrow(/Paste a peer connection code first/);
    expect(() => decodeP2pSignalToken('{"v":2,"type":"offer","sdp":"x"}')).toThrow(
      /Invalid LAN P2P pairing code/
    );
  });
});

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
