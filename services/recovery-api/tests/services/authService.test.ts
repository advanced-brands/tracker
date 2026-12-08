import { describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import type { AppConfig } from '../../src/services/config.js';
import { AuthService } from '../../src/services/authService.js';
import {
  UnauthorizedError,
  ConflictError,
} from '../../src/errors/errorTypes.js';
import { InMemoryDatabase } from '../mocks/inMemoryDatabase.js';

const config: AppConfig = {
  environment: 'Test',
  cosmosEndpoint: undefined,
  cosmosConnectionString: undefined,
  cosmosDatabaseName: 'test',
  cosmosRecordsContainer: 'records',
  cosmosUsersContainer: 'users',
  storageAccountUrl: undefined,
  storageConnectionString: undefined,
  azureStorageAccount: undefined,
  jwtIssuer: 'https://test.beacon.invalid',
  jwtAudience: 'beacon-test-api',
  jwtSigningKey: 'test-only-secret-key-material-32-bytes-minimum',
};

describe('AuthService', () => {
  it('requires a strong signing secret outside explicit Development', () => {
    expect(
      () =>
        new AuthService(new InMemoryDatabase(), {
          ...config,
          environment: 'Production',
          jwtSigningKey: undefined,
        }),
    ).toThrow('JWT_SIGNING_KEY');
    expect(
      () =>
        new AuthService(new InMemoryDatabase(), {
          ...config,
          environment: 'Production',
          jwtSigningKey: 'too-short',
        }),
    ).toThrow('at least 32 bytes');
  });

  it('stores only scrypt hashes and omits credentials from public users', async () => {
    const database = new InMemoryDatabase();
    const auth = new AuthService(database, config);
    const user = await auth.register(
      'Owner@Example.com',
      'Owner',
      'a sufficiently long password',
    );
    const stored = await database.findOne<{ passwordHash: string }>(
      'users',
      'email',
      'owner@example.com',
    );

    expect(user.email).toBe('owner@example.com');
    expect(user).not.toHaveProperty('passwordHash');
    expect(stored?.passwordHash).toMatch(/^scrypt\$/);
    expect(stored?.passwordHash).not.toContain('a sufficiently long password');
  });

  it('rejects duplicate accounts and invalid passwords without disclosing account state', async () => {
    const auth = new AuthService(new InMemoryDatabase(), config);
    await auth.register(
      'owner@example.com',
      'Owner',
      'a sufficiently long password',
    );

    await expect(
      auth.register('OWNER@example.com', 'Another', 'another long password'),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      auth.login('owner@example.com', 'wrong password'),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      auth.login('missing@example.com', 'wrong password'),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('issues a short-lived signed session and resolves only an existing user', async () => {
    const database = new InMemoryDatabase();
    const auth = new AuthService(database, config);
    const user = await auth.register(
      'owner@example.com',
      'Owner',
      'a sufficiently long password',
    );
    const session = await auth.login(
      'owner@example.com',
      'a sufficiently long password',
    );
    const currentUser = await auth.authenticate(`Bearer ${session.token}`);

    expect(currentUser).toEqual(user);
    expect(session.token.split('.')).toHaveLength(3);
    await expect(
      auth.authenticate('Bearer invalid.token.value'),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('rejects expired, wrong-issuer, and wrong-audience sessions', async () => {
    const database = new InMemoryDatabase();
    const auth = new AuthService(database, config);
    const user = await auth.register(
      'owner@example.com',
      'Owner',
      'a sufficiently long password',
    );
    const sign = (claims: jwt.JwtPayload, options: jwt.SignOptions = {}) =>
      jwt.sign({ sub: user.id, ...claims }, config.jwtSigningKey as string, {
        algorithm: 'HS256',
        issuer: config.jwtIssuer,
        audience: config.jwtAudience,
        ...options,
      });

    await expect(
      auth.authenticate(sign({}, { expiresIn: -1 })),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      auth.authenticate(
        jwt.sign({ sub: user.id }, 'different-signing-key-material-32-bytes', {
          algorithm: 'HS256',
          issuer: config.jwtIssuer,
          audience: config.jwtAudience,
        }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      auth.authenticate(
        jwt.sign({ sub: user.id }, config.jwtSigningKey as string, {
          algorithm: 'HS256',
          issuer: config.jwtIssuer,
          audience: config.jwtAudience,
        }),
      ),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      auth.authenticate(sign({}, { issuer: 'https://wrong.invalid' })),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      auth.authenticate(sign({}, { audience: 'wrong-audience' })),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
