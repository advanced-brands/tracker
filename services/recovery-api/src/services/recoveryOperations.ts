import { randomBytes } from 'node:crypto';
import { v4 as uuid } from 'uuid';
import type {
  Device,
  Platform,
  PlatformAction,
  RecoveryEvent,
} from '../../../shared/index.js';
import { ForbiddenError, NotFoundError } from '../errors/errorTypes.js';
import type { IDatabaseService } from './interfaces/IDatabaseService.js';

const OFFICIAL_URLS: Record<Platform, Record<PlatformAction, string>> = {
  apple: {
    'account-recovery': 'https://iforgot.apple.com/',
    'find-device': 'https://www.icloud.com/find',
    'secure-device': 'https://support.apple.com/iphone',
  },
  google: {
    'account-recovery': 'https://accounts.google.com/signin/recovery',
    'find-device': 'https://android.com/find',
    'secure-device': 'https://myaccount.google.com/security',
  },
  microsoft: {
    'account-recovery': 'https://account.live.com/password/reset',
    'find-device': 'https://account.microsoft.com/devices',
    'secure-device': 'https://account.microsoft.com/security',
  },
};

export function getOfficialServiceUrl(
  platform: Platform,
  action: PlatformAction,
): string {
  return OFFICIAL_URLS[platform][action];
}

export function assertRecoveryIdOwner(
  requestedOwnerId: string,
  authenticatedOwnerId: string,
): void {
  if (requestedOwnerId !== authenticatedOwnerId) {
    throw new ForbiddenError(
      'Recovery IDs can only be issued to the authenticated owner',
    );
  }
}

export function createRecoveryId(ownerId: string): {
  id: string;
  ownerId: string;
  value: string;
  status: 'active';
  createdAt: string;
} {
  return {
    id: uuid(),
    ownerId,
    value: `RCV-${randomBytes(6).toString('hex').toUpperCase()}`,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
}

export async function requireOwnedDevice(
  database: IDatabaseService,
  deviceId: string,
  ownerId: string,
): Promise<Device> {
  const device = await database.findById<Device>('devices', deviceId, ownerId);
  if (!device || device.ownerId !== ownerId) {
    throw new NotFoundError();
  }
  return device;
}

export function createRecoveryEvent(
  ownerId: string,
  deviceId: string,
  action: RecoveryEvent['action'],
  result: string,
): RecoveryEvent {
  return {
    id: uuid(),
    ownerId,
    deviceId,
    action,
    result,
    createdAt: new Date().toISOString(),
  };
}
