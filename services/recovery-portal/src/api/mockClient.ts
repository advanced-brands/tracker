import { applyPreviewState } from './previewState';
import type { ApiClient } from './types';
import {
  demoOwner,
  demoRecoveryId,
  initialConsent,
  initialDevices,
  initialHistory,
  platformOptions,
} from '../mocks/data';
import type {
  ConsentSettings,
  CreateDeviceInput,
  Device,
  RecoveryEvent,
  Owner,
  Platform,
} from '../types/domain';

const APPLE_RECOVERY_URL = 'https://iforgot.apple.com/';
const GOOGLE_RECOVERY_URL = 'https://accounts.google.com/signin/recovery';
const MICROSOFT_RECOVERY_URL = 'https://account.live.com/password/reset';
const SESSION_KEY = 'beacon-recovery-session';

let devices = [...initialDevices];
let history = [...initialHistory];
let consent: ConsentSettings | null = { ...initialConsent };
let registeredOwner: Owner | null = null;
let sequence = 0;

function now(): string {
  return new Date().toISOString();
}

function officialUrl(platform: Platform): string {
  switch (platform) {
    case 'Apple':
      return APPLE_RECOVERY_URL;
    case 'Google / Android':
      return GOOGLE_RECOVERY_URL;
    case 'Microsoft / Windows':
      return MICROSOFT_RECOVERY_URL;
  }
}

function makeEvent(
  device: Device,
  action: RecoveryEvent['action'],
  detail: string,
  result: RecoveryEvent['result'],
): RecoveryEvent {
  sequence += 1;
  const reference = `RH-${8100 + sequence}`;
  const event: RecoveryEvent = {
    id: reference,
    deviceId: device.id,
    deviceName: device.nickname,
    platform: device.platform,
    action,
    detail,
    result,
    reference,
    occurredAt: now(),
  };
  history = [event, ...history];
  return event;
}

function getOwner(): Owner | null {
  if (localStorage.getItem(SESSION_KEY) === 'signed-out') {
    return null;
  }
  if (localStorage.getItem(SESSION_KEY) === null) {
    localStorage.setItem(SESSION_KEY, 'seeded-owner');
  }
  return registeredOwner ?? demoOwner;
}

function findDevice(deviceId: string): Device | null {
  return devices.find((device) => device.id === deviceId) ?? null;
}

function getOverview(): { recoveryId: string; devices: Device[]; recentEvents: RecoveryEvent[] } {
  return { recoveryId: demoRecoveryId, devices, recentEvents: history.slice(0, 3) };
}

export const mockClient: ApiClient = {
  async health() {
    return applyPreviewState({ status: 'ok', services: ['recovery-portal'] }, { status: 'ok', services: [] });
  },
  async issueRecoveryId(ownerId) {
    const result = ownerId === demoOwner.id || ownerId === registeredOwner?.id
      ? { recoveryId: demoRecoveryId, status: 'active' as const }
      : { recoveryId: '', status: 'active' as const };
    return applyPreviewState(result, { recoveryId: '', status: 'active' });
  },
  async listDevices() {
    return applyPreviewState(devices, []);
  },
  async getDevice(deviceId) {
    return applyPreviewState(findDevice(deviceId), null);
  },
  async enrollDevice(input: CreateDeviceInput) {
    await applyPreviewState(true, true);
    const owner = getOwner() ?? demoOwner;
    sequence += 1;
    const platformCode = input.platform === 'Apple'
      ? 'APPLE'
      : input.platform === 'Google / Android'
        ? 'GOOGLE'
        : 'MSOFT';
    const device: Device = {
      id: `device-${sequence}`,
      ownerId: owner.id,
      nickname: input.nickname.trim(),
      platform: input.platform,
      deviceType: input.deviceType,
      recoveryId: `RCV-${platformCode}-${String(1000 + sequence).slice(-4)}`,
      status: 'Verification pending',
      reference: input.reference?.trim() || undefined,
      updatedAt: now(),
    };
    devices = [device, ...devices];
    return { device, recoveryId: device.recoveryId };
  },
  async startOwnershipCheck(deviceId) {
    await applyPreviewState(true, true);
    const device = findDevice(deviceId);
    if (!device) {
      throw new Error('That device could not be found in your recovery workspace.');
    }
    return { checkId: `OC-${device.id}-${sequence}`, status: 'Ready', officialServiceUrl: officialUrl(device.platform) };
  },
  async recordHandoff(input) {
    await applyPreviewState(true, true);
    const device = findDevice(input.deviceId);
    if (!device) {
      throw new Error('That device could not be found in your recovery workspace.');
    }
    makeEvent(device, 'Official recovery handoff', 'Owner requested an official platform recovery handoff', 'Redirected');
    return { handoffId: `HO-${device.id}-${sequence}`, status: 'Ready', officialServiceUrl: officialUrl(device.platform) };
  },
  async listDeviceHistory(deviceId) {
    return applyPreviewState(history.filter((event) => event.deviceId === deviceId), []);
  },
  async listHistory() {
    return applyPreviewState(history, []);
  },
  async getOverview() {
    return applyPreviewState(getOverview(), null);
  },
  async getCurrentUser() {
    return getOwner();
  },
  async login(input) {
    await applyPreviewState(true, true);
    if (!input.email.includes('@') || input.password.length < 6) {
      throw new Error('Enter a valid portal email and a password of at least 6 characters.');
    }
    const owner = registeredOwner?.email === input.email
      ? registeredOwner
      : { ...demoOwner, email: input.email.trim(), displayName: input.email.split('@')[0] || demoOwner.displayName };
    registeredOwner = owner;
    localStorage.setItem(SESSION_KEY, 'signed-in');
    return owner;
  },
  async createAccount(input) {
    await applyPreviewState(true, true);
    if (input.displayName.trim().length < 2) {
      throw new Error('Enter your name to create your recovery portal account.');
    }
    if (!input.email.includes('@') || input.password.length < 8) {
      throw new Error('Use a valid email address and a password with at least 8 characters.');
    }
    if (registeredOwner?.email === input.email.trim()) {
      throw new Error('An account with this email already exists. Sign in instead.');
    }
    sequence += 1;
    registeredOwner = {
      id: `owner-${sequence}`,
      displayName: input.displayName.trim(),
      email: input.email.trim(),
    };
    localStorage.setItem(SESSION_KEY, 'signed-in');
    return registeredOwner;
  },
  async logout() {
    localStorage.setItem(SESSION_KEY, 'signed-out');
  },
  async listPlatforms() {
    return applyPreviewState(platformOptions, []);
  },
  async getConsent() {
    return applyPreviewState(consent, null);
  },
  async updateConsent(input) {
    await applyPreviewState(true, true);
    consent = {
      ...initialConsent,
      recoveryNotifications: input.recoveryNotifications,
      securityAlerts: input.securityAlerts,
      usageImprovement: input.usageImprovement,
      updatedAt: now(),
    };
    return consent;
  },
};

export function isOfficialRecoveryUrl(value: string): boolean {
  return [APPLE_RECOVERY_URL, GOOGLE_RECOVERY_URL, MICROSOFT_RECOVERY_URL].includes(value);
}
