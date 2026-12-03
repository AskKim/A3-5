/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The two devices must show the same pairing verification code, and a code
 * swapped in transit must make them show different ones. These tests pin both halves.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `deriveP2pPairingSas` / `extractSdpDtlsFingerprint` (`src/domain/p2pSyncProtocol.ts`). The code is
 * derived from the DTLS fingerprints the WebRTC descriptions actually carry, so it is a property of
 * the handshake rather than of the transport: a substituted SDP answers a different offer and the
 * two peers no longer agree. No DOM, no WebRTC, no mocked crypto.
 */

import { describe, expect, it } from 'vitest';
import {
  decodeP2pSignalToken,
  deriveP2pPairingSas,
  encodeP2pSignalToken,
  extractSdpDtlsFingerprint,
} from '../p2pSyncProtocol';

/** A full 32-byte SHA-256 DTLS fingerprint rendered the way an SDP writes it. */
function fingerprint(byte: string): string {
  return Array.from({ length: 32 }, () => byte)
    .join(':')
    .toUpperCase();
}

/** A minimal description carrying one fingerprint line, as `RTCPeerConnection.localDescription` does. */
function sdpWithFingerprint(sha256: string): string {
  return [
    'v=0',
    'o=- 4611731400430051336 2 IN IP4 127.0.0.1',
    's=-',
    't=0 0',
    'a=group:BUNDLE 0',
    `a=fingerprint:sha-256 ${sha256}`,
    'a=setup:actpass',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
    'a=mid:0',
  ].join('\r\n');
}

describe('LAN pairing verification code', () => {
  it('normalises the SHA-256 fingerprint an SDP carries', () => {
    const raw = fingerprint('a1');
    expect(extractSdpDtlsFingerprint(sdpWithFingerprint(raw))).toBe(raw.replace(/:/g, '').toLowerCase());
  });

  it('returns null when the description carries no SHA-256 fingerprint', () => {
    expect(extractSdpDtlsFingerprint('v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel')).toBeNull();
    expect(
      extractSdpDtlsFingerprint('v=0\r\na=fingerprint:sha-1 11:22:33\r\nm=application 9')
    ).toBeNull();
  });

  it('derives one stable code from the same two descriptions', () => {
    const offer = sdpWithFingerprint(fingerprint('11'));
    const answer = sdpWithFingerprint(fingerprint('22'));
    const first = deriveP2pPairingSas(offer, answer);
    const second = deriveP2pPairingSas(offer, answer);
    expect(first).toMatch(/^[0-9A-F]{4}-[0-9A-F]{4}$/);
    expect(second).toBe(first);
  });

  it('derives the same code through the token round trip both devices use', () => {
    const offerSdp = sdpWithFingerprint(fingerprint('11'));
    const answerSdp = sdpWithFingerprint(fingerprint('22'));
    const offerToken = encodeP2pSignalToken({
      v: 1,
      type: 'offer',
      deviceId: 'host',
      sdp: offerSdp,
      createdAtIso: '2026-12-03T00:00:00.000Z',
    });
    const answerToken = encodeP2pSignalToken({
      v: 1,
      type: 'answer',
      deviceId: 'guest',
      sdp: answerSdp,
      createdAtIso: '2026-12-03T00:00:05.000Z',
    });
    expect(
      deriveP2pPairingSas(decodeP2pSignalToken(offerToken).sdp, decodeP2pSignalToken(answerToken).sdp)
    ).toBe(deriveP2pPairingSas(offerSdp, answerSdp));
  });

  it('gives the two devices different codes when the offer was substituted in transit', () => {
    const realOffer = sdpWithFingerprint(fingerprint('11'));
    const substitutedOffer = sdpWithFingerprint(fingerprint('33'));
    const answerToReal = sdpWithFingerprint(fingerprint('22'));
    const answerToSubstituted = sdpWithFingerprint(fingerprint('44'));

    const hostCode = deriveP2pPairingSas(realOffer, answerToSubstituted);
    const guestCode = deriveP2pPairingSas(substitutedOffer, answerToSubstituted);
    expect(hostCode).not.toBe(guestCode);
    expect(deriveP2pPairingSas(realOffer, answerToReal)).not.toBe(hostCode);
  });

  it('never shows a code when either description has no fingerprint to bind', () => {
    const bare = 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel';
    const answer = sdpWithFingerprint(fingerprint('22'));
    expect(deriveP2pPairingSas(bare, answer)).toBeNull();
    expect(deriveP2pPairingSas(answer, bare)).toBeNull();
    expect(deriveP2pPairingSas(bare, bare)).toBeNull();
  });
});
