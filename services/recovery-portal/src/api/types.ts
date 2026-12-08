import type {
  ConsentSettings,
  ConsentUpdate,
  CreateAccountInput,
  CreateDeviceInput,
  Device,
  HandoffResult,
  LoginInput,
  Owner,
  OwnershipCheckResult,
  PlatformOption,
  RecoveryEvent,
  RecoveryOverview,
} from '../types/domain';

export interface ApiClient {
  health(): Promise<{ status: 'ok'; services: string[] }>;
  issueRecoveryId(ownerId: string): Promise<{ recoveryId: string; status: 'active' }>;
  listDevices(): Promise<Device[]>;
  getDevice(deviceId: string): Promise<Device | null>;
  enrollDevice(input: CreateDeviceInput): Promise<{ device: Device; recoveryId: string }>;
  startOwnershipCheck(
    deviceId: string,
    method: 'official-account-recovery',
  ): Promise<OwnershipCheckResult>;
  recordHandoff(input: { deviceId: string; platformAction: 'official-account-recovery' }): Promise<HandoffResult>;
  listDeviceHistory(deviceId: string): Promise<RecoveryEvent[]>;
  listHistory(): Promise<RecoveryEvent[]>;
  getOverview(): Promise<RecoveryOverview | null>;
  getCurrentUser(): Promise<Owner | null>;
  login(input: LoginInput): Promise<Owner>;
  createAccount(input: CreateAccountInput): Promise<Owner>;
  logout(): Promise<void>;
  listPlatforms(): Promise<PlatformOption[]>;
  getConsent(): Promise<ConsentSettings | null>;
  updateConsent(input: ConsentUpdate): Promise<ConsentSettings>;
}
