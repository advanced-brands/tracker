import {
  randomBytes,
  scrypt as callbackScrypt,
  timingSafeEqual,
} from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { v4 as uuid } from 'uuid';
import type { PublicUser, UserRecord } from '../../../shared/index.js';
import { ConflictError, UnauthorizedError } from '../errors/errorTypes.js';
import type { IAuthService } from './interfaces/IAuthService.js';
import type { IDatabaseService } from './interfaces/IDatabaseService.js';
import type { AppConfig } from './config.js';

const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const TOKEN_LIFETIME_SECONDS = 15 * 60;

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    callbackScrypt(
      password,
      salt,
      keyLength,
      SCRYPT_OPTIONS,
      (error, derivedKey) => {
        if (error) {
          reject(error);
        } else {
          resolve(derivedKey);
        }
      },
    );
  });
}

export class AuthService implements IAuthService {
  private readonly signingKey: string;

  constructor(
    private readonly database: IDatabaseService,
    private readonly config: AppConfig,
  ) {
    if (config.jwtSigningKey) {
      this.signingKey = config.jwtSigningKey;
    } else if (config.environment === 'Development') {
      this.signingKey = randomBytes(32).toString('base64url');
    } else {
      throw new Error(
        'JWT_SIGNING_KEY is required outside explicit Development',
      );
    }
    if (
      config.environment !== 'Development' &&
      Buffer.byteLength(this.signingKey) < 32
    ) {
      throw new Error('JWT_SIGNING_KEY must contain at least 32 bytes');
    }
  }

  async register(
    email: string,
    displayName: string,
    password: string,
  ): Promise<PublicUser> {
    const normalizedEmail = email.trim().toLowerCase();
    if (
      await this.database.findOne<UserRecord>('users', 'email', normalizedEmail)
    ) {
      throw new ConflictError('An account with this email already exists');
    }
    const passwordHash = await this.hashPassword(password);
    const user = this.createUserRecord(
      normalizedEmail,
      displayName.trim(),
      passwordHash,
    );
    try {
      await this.database.create('users', user);
    } catch (error) {
      if (this.statusCode(error) === 409) {
        throw new ConflictError('An account with this email already exists');
      }
      throw error;
    }
    return this.toPublicUser(user);
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: PublicUser; token: string }> {
    const normalizedEmail = email.trim().toLowerCase();
    const record = await this.database.findOne<UserRecord>(
      'users',
      'email',
      normalizedEmail,
    );
    const passwordMatches = await this.verifyPassword(
      password,
      record?.passwordHash,
    );
    if (!record || !passwordMatches) {
      throw new UnauthorizedError('Email or password is incorrect');
    }
    const token = jwt.sign({ sub: record.id }, this.signingKey, {
      algorithm: 'HS256',
      issuer: this.config.jwtIssuer,
      audience: this.config.jwtAudience,
      expiresIn: TOKEN_LIFETIME_SECONDS,
    });
    return { user: this.toPublicUser(record), token };
  }

  async authenticate(authorization: string | null): Promise<PublicUser> {
    const token = this.readToken(authorization);
    if (!token) {
      throw new UnauthorizedError();
    }
    let payload: string | JwtPayload;
    try {
      payload = jwt.verify(token, this.signingKey, {
        algorithms: ['HS256'],
        issuer: this.config.jwtIssuer,
        audience: this.config.jwtAudience,
      });
    } catch {
      throw new UnauthorizedError('Session is invalid or expired');
    }
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'string' ||
      typeof payload.exp !== 'number' ||
      payload.exp * 1000 <= Date.now()
    ) {
      throw new UnauthorizedError('Session is invalid or expired');
    }
    const record = await this.database.findOne<UserRecord>(
      'users',
      'id',
      payload.sub,
    );
    if (!record) {
      throw new UnauthorizedError('Session is invalid or expired');
    }
    return this.toPublicUser(record);
  }

  createUserRecord(
    email: string,
    displayName: string,
    passwordHash: string,
  ): UserRecord {
    return {
      id: uuid(),
      email,
      displayName,
      createdAt: new Date().toISOString(),
      passwordHash,
    };
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const derivedKey = await deriveKey(password, salt, 64);
    return `scrypt$${salt.toString('base64url')}$${derivedKey.toString('base64url')}`;
  }

  private async verifyPassword(
    password: string,
    encodedHash: string | undefined,
  ): Promise<boolean> {
    const parts = encodedHash?.split('$');
    const salt =
      parts?.[0] === 'scrypt' && parts[1]
        ? Buffer.from(parts[1], 'base64url')
        : randomBytes(16);
    const expected =
      parts?.[0] === 'scrypt' && parts[2]
        ? Buffer.from(parts[2], 'base64url')
        : Buffer.alloc(64);
    const derivedKey = await deriveKey(password, salt, expected.length);
    if (derivedKey.length !== expected.length) {
      return false;
    }
    const matches = timingSafeEqual(derivedKey, expected);
    return (
      matches &&
      parts?.[0] === 'scrypt' &&
      Boolean(parts[1]) &&
      Boolean(parts[2])
    );
  }

  private readToken(header: string | null): string | null {
    if (!header) {
      return null;
    }
    const bearer = /^Bearer\s+([^\s]+)$/i.exec(header);
    if (bearer?.[1]) {
      return bearer[1];
    }
    const cookieToken = header
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('beacon_session='))
      ?.slice('beacon_session='.length);
    return cookieToken || null;
  }

  private toPublicUser(user: UserRecord): PublicUser {
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      createdAt: user.createdAt,
    };
  }

  private statusCode(error: unknown): number | undefined {
    if (typeof error !== 'object' || error === null) {
      return undefined;
    }
    if ('statusCode' in error && typeof error.statusCode === 'number') {
      return error.statusCode;
    }
    if ('code' in error && typeof error.code === 'number') {
      return error.code;
    }
    return undefined;
  }
}
