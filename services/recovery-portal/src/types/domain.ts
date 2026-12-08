export type Platform = 'Apple' | 'Google / Android' | 'Microsoft / Windows';

export type DeviceType = 'Phone' | 'Tablet' | 'Laptop';

export type DeviceStatus =
  | 'Verified'
  | 'Verification pending'
  | 'Recovery ready';

export interface Owner {
  id: string;
  displayName: string;
  email: string;
}

export interface Device {
  id: string;
  ownerId: string;
  nickname: string;
  platform: Platform;
  deviceType: DeviceType;
  recoveryId: string;
  status: DeviceStatus;
  reference?: string;
  updatedAt: string;
}

export interface CreateDeviceInput {
  nickname: string;
  platform: Platform;
  deviceType: DeviceType;
  reference?: string;
}

export interface PlatformOption {
  platform: Platform;
  devices: DeviceType[];
  description: string;
}

export interface RecoveryEvent {
  id: string;
  deviceId: string;
  deviceName: string;
  platform: Platform;
  action: 'Ownership verification' | 'Official recovery handoff';
  detail: string;
  result: 'Completed' | 'Redirected';
  reference: string;
  occurredAt: string;
}

export interface RecoveryOverview {
  recoveryId: string;
  devices: Device[];
  recentEvents: RecoveryEvent[];
}

export interface ConsentSettings {
  recoveryNotifications: boolean;
  locationRequests: false;
  credentialsCollected: false;
  securityAlerts: boolean;
  usageImprovement: boolean;
  updatedAt: string;
}

export interface ConsentUpdate {
  recoveryNotifications: boolean;
  securityAlerts: boolean;
  usageImprovement: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface CreateAccountInput extends LoginInput {
  displayName: string;
}

export interface HandoffResult {
  handoffId: string;
  status: 'Ready';
  officialServiceUrl: string;
}

export interface OwnershipCheckResult {
  checkId: string;
  status: 'Ready';
  officialServiceUrl: string;
}
