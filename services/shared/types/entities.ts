export type Platform = 'apple' | 'google' | 'microsoft';
export type DeviceType = 'phone' | 'tablet' | 'laptop';
export type DeviceStatus = 'verification-pending' | 'verified' | 'recovery-ready';
export type OwnershipCheckStatus = 'started' | 'completed';
export type PlatformAction = 'account-recovery' | 'find-device' | 'secure-device';

export interface RecoveryId {
  id: string;
  ownerId: string;
  value: string;
  status: 'active';
  createdAt: string;
}

export interface Device {
  id: string;
  ownerId: string;
  nickname: string;
  platform: Platform;
  deviceType: DeviceType;
  reference?: string;
  recoveryId: string;
  status: DeviceStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RecoveryEvent {
  id: string;
  ownerId: string;
  deviceId: string;
  action: 'ownership-verification' | 'official-recovery-handoff' | 'device-enrolled';
  result: string;
  createdAt: string;
}

export interface ConsentPreferences {
  ownerId: string;
  recoveryNotifications: boolean;
  locationRequests: false;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  createdAt: string;
}

export interface UserRecord extends PublicUser {
  passwordHash: string;
}

export interface CurrentUserResponse {
  user: PublicUser;
}

export interface LoginResponse {
  user: PublicUser;
}

export interface RecoveryIdResponse {
  recoveryId: string;
  status: 'active';
}

export interface DevicesResponse {
  devices: Device[];
}

export interface EnrollDeviceResponse {
  device: Device;
  recoveryId: string;
}

export interface OwnershipCheckResponse {
  checkId: string;
  status: OwnershipCheckStatus;
  officialServiceUrl: string;
}

export interface HandoffResponse {
  handoffId: string;
  status: 'redirected';
  officialServiceUrl: string;
}

export interface HistoryResponse {
  events: RecoveryEvent[];
}

export interface ConsentResponse {
  consent: ConsentPreferences;
}

export interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  services: Record<string, boolean>;
}

