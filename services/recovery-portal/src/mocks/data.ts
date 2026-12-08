import type {
  ConsentSettings,
  Device,
  PlatformOption,
  RecoveryEvent,
  Owner,
} from '../types/domain';

export const demoOwner: Owner = {
  id: 'owner-beth-m',
  displayName: 'Beth Morgan',
  email: 'beth.m@example.com',
};

export const demoRecoveryId = 'RCV-BETH-4829';

export const initialDevices: Device[] = [
  {
    id: 'iphone-15',
    ownerId: demoOwner.id,
    nickname: "Beth's iPhone 15",
    platform: 'Apple',
    deviceType: 'Phone',
    recoveryId: 'RCV-APPLE-82K4',
    status: 'Verified',
    updatedAt: '2026-12-04T10:42:00.000Z',
  },
  {
    id: 'family-ipad-air',
    ownerId: demoOwner.id,
    nickname: 'Family iPad Air',
    platform: 'Apple',
    deviceType: 'Tablet',
    recoveryId: 'RCV-APPLE-61M9',
    status: 'Verification pending',
    updatedAt: '2026-12-03T14:10:00.000Z',
  },
  {
    id: 'surface-laptop-5',
    ownerId: demoOwner.id,
    nickname: 'Surface Laptop 5',
    platform: 'Microsoft / Windows',
    deviceType: 'Laptop',
    recoveryId: 'RCV-MSOFT-44P2',
    status: 'Recovery ready',
    reference: 'SL5-OWNER-REF',
    updatedAt: '2026-12-02T15:18:00.000Z',
  },
  {
    id: 'pixel-9-pro',
    ownerId: demoOwner.id,
    nickname: 'Pixel 9 Pro',
    platform: 'Google / Android',
    deviceType: 'Phone',
    recoveryId: 'RCV-GOOGLE-73T8',
    status: 'Verified',
    updatedAt: '2026-11-29T09:06:00.000Z',
  },
];

export const initialHistory: RecoveryEvent[] = [
  {
    id: 'RH-8042',
    deviceId: 'iphone-15',
    deviceName: "Beth's iPhone 15",
    platform: 'Apple',
    action: 'Ownership verification',
    detail: 'Owner-confirmed recovery check',
    result: 'Completed',
    reference: 'RH-8042',
    occurredAt: '2026-12-04T10:42:00.000Z',
  },
  {
    id: 'RH-8031',
    deviceId: 'surface-laptop-5',
    deviceName: 'Surface Laptop 5',
    platform: 'Microsoft / Windows',
    action: 'Official recovery handoff',
    detail: 'Opened the official Microsoft recovery service',
    result: 'Redirected',
    reference: 'RH-8031',
    occurredAt: '2026-12-02T15:18:00.000Z',
  },
  {
    id: 'RH-7998',
    deviceId: 'pixel-9-pro',
    deviceName: 'Pixel 9 Pro',
    platform: 'Google / Android',
    action: 'Ownership verification',
    detail: 'Owner-confirmed recovery check',
    result: 'Completed',
    reference: 'RH-7998',
    occurredAt: '2026-11-29T09:06:00.000Z',
  },
];

export const platformOptions: PlatformOption[] = [
  {
    platform: 'Apple',
    devices: ['Phone', 'Tablet', 'Laptop'],
    description: 'iPhone, iPad, or Mac',
  },
  {
    platform: 'Google / Android',
    devices: ['Phone', 'Tablet'],
    description: 'Pixel and other Android devices',
  },
  {
    platform: 'Microsoft / Windows',
    devices: ['Laptop'],
    description: 'Windows laptops and tablets',
  },
];

export const initialConsent: ConsentSettings = {
  recoveryNotifications: true,
  locationRequests: false,
  credentialsCollected: false,
  securityAlerts: true,
  usageImprovement: false,
  updatedAt: '2026-12-04T10:42:00.000Z',
};
