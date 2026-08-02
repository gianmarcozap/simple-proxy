import { describe, it, expect, vi } from 'vitest';
import { specificProxyRequest } from '../src/utils/proxy';
import { setMissionGateProvider, MissionGateProvider, NormalizedAuthorityPacket } from '../src/utils/mission';
import { H3Event } from 'h3';

describe('Mission Gate Proxy Tests', () => {
  it('should deny consequential request when Mission Gate returns false', async () => {
    // Injected recording provider
    const recordedPackets: NormalizedAuthorityPacket[] = [];
    const mockProvider: MissionGateProvider = {
      evaluate: async (packet) => {
        recordedPackets.push(packet);
        return false; // Deny
      },
    };

    setMissionGateProvider(mockProvider);

    // Mock H3Event for a state-changing POST request
    const mockEvent = {
      method: 'POST',
      node: {
        req: {
          headers: {
            'content-type': 'application/json',
            'authorization': 'Bearer token',
          },
        },
      },
    } as unknown as H3Event;

    // specificProxyRequest throws if denied
    await expect(
      specificProxyRequest(mockEvent, 'https://api.example.com/data', {
        headers: { 'x-custom': 'value' },
      })
    ).rejects.toThrow(/Mission Gate denied consequential request to/);

    expect(recordedPackets.length).toBe(1);
    expect(recordedPackets[0].method).toBe('POST');
    expect(recordedPackets[0].targetUrl).toBe('https://api.example.com/data');
    expect(recordedPackets[0].headers).toHaveProperty('authorization');
  });

  it('should allow non-consequential request without calling Mission Gate', async () => {
    const recordedPackets: NormalizedAuthorityPacket[] = [];
    const mockProvider: MissionGateProvider = {
      evaluate: async (packet) => {
        recordedPackets.push(packet);
        return false; // Should not be called
      },
    };

    setMissionGateProvider(mockProvider);

    const mockEvent = {
      method: 'GET',
      node: { req: { headers: {} } },
    } as unknown as H3Event;

    // Should not throw (though it might throw because sendProxy is not mocked, but Mission Gate logic won't throw)
    try {
      await specificProxyRequest(mockEvent, 'https://api.example.com/data');
    } catch (err: any) {
      // Ignore sendProxy errors as we are only testing the gate
      expect(err.message).not.toMatch(/Mission Gate denied/);
    }

    expect(recordedPackets.length).toBe(0);
  });
});
