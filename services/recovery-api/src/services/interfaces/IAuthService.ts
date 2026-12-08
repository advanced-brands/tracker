import type { PublicUser, UserRecord } from '../../../../shared/index.js';

export interface IAuthService {
  register(
    email: string,
    displayName: string,
    password: string,
  ): Promise<PublicUser>;
  login(
    email: string,
    password: string,
  ): Promise<{ user: PublicUser; token: string }>;
  authenticate(authorization: string | null): Promise<PublicUser>;
  createUserRecord(
    email: string,
    displayName: string,
    passwordHash: string,
  ): UserRecord;
}
