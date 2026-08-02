import crypto from 'node:crypto';

export interface NormalizedAuthorityPacket {
  method: string;
  targetUrl: string;
  headers: Record<string, string>;
  bodyDigest?: string;
}

export interface MissionGateProvider {
  evaluate(packet: NormalizedAuthorityPacket): Promise<boolean>;
}

export class DefaultMissionGateProvider implements MissionGateProvider {
  async evaluate(packet: NormalizedAuthorityPacket): Promise<boolean> {
    // In production, this would communicate with @gomission/mcp or a sidecar.
    // For now, default to allow unless configured otherwise, or to be mocked in tests.
    return true;
  }
}

let activeProvider: MissionGateProvider = new DefaultMissionGateProvider();

export function setMissionGateProvider(provider: MissionGateProvider) {
  activeProvider = provider;
}

export function computeBodyDigest(body: any): string | undefined {
  if (!body) return undefined;
  
  let data: Buffer | string;
  if (Buffer.isBuffer(body)) {
    data = body;
  } else if (typeof body === 'string') {
    data = body;
  } else {
    try {
      data = JSON.stringify(body);
    } catch {
      return undefined;
    }
  }
  
  return crypto.createHash('sha256').update(data).digest('hex');
}

export async function evaluateMissionGate(packet: NormalizedAuthorityPacket): Promise<boolean> {
  return await activeProvider.evaluate(packet);
}
