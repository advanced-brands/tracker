import { describe, expect, it } from 'vitest';
import type { Device } from '@beacon/shared';
import { handoffSchema } from '@beacon/shared';
import { ForbiddenError, NotFoundError } from '../../src/errors/errorTypes.js';
import {
  assertRecoveryIdOwner,
  getOfficialServiceUrl,
  requireOwnedDevice,
} from '../../src/services/recoveryOperations.js';
import { InMemoryDatabase } from '../mocks/inMemoryDatabase.js';

const device: Device = {
  id: 'a7c7b6de-9db5-4e56-a457-8e60376a2a12',
  ownerId: '4e98fd12-b5bb-4b2b-80f9-386d077fa733',
  nickname: 'Personal phone',
  platform: 'apple',
  deviceType: 'phone',
  recoveryId: 'RCV-TEST123456',
  status: 'verification-pending',
  createdAt: '2026-12-04T00:00:00.000Z',
  updatedAt: '2026-12-04T00:00:00.000Z',
};

describe('recovery safety boundaries', () => {
  it('does not issue recovery IDs for a different owner claim', () => {
    expect(() =>
      assertRecoveryIdOwner(device.ownerId, device.ownerId),
    ).not.toThrow();
    expect(() =>
      assertRecoveryIdOwner(
        '0498fd12-b5bb-4b2b-80f9-386d077fa733',
        device.ownerId,
      ),
    ).toThrow(ForbiddenError);
  });

  it('hides another owner’s device and returns only owner-scoped records', async () => {
    const database = new InMemoryDatabase();
    await database.create('devices', device);

    expect(
      await requireOwnedDevice(database, device.id, device.ownerId),
    ).toEqual(device);
    await expect(
      requireOwnedDevice(
        database,
        device.id,
        '0498fd12-b5bb-4b2b-80f9-386d077fa733',
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(
      await database.findAll<Device>(
        'devices',
        '0498fd12-b5bb-4b2b-80f9-386d077fa733',
      ),
    ).toEqual([]);
  });

  it('maps every supported platform action to a fixed official service URL', () => {
    const expectedHosts = {
      apple: ['iforgot.apple.com', 'www.icloud.com', 'support.apple.com'],
      google: ['accounts.google.com', 'android.com', 'myaccount.google.com'],
      microsoft: [
        'account.live.com',
        'account.microsoft.com',
        'account.microsoft.com',
      ],
    };
    const platforms = ['apple', 'google', 'microsoft'] as const;
    const actions = [
      'account-recovery',
      'find-device',
      'secure-device',
    ] as const;

    for (const platform of platforms) {
      for (const [index, action] of actions.entries()) {
        const url = new URL(getOfficialServiceUrl(platform, action));
        expect(url.protocol).toBe('https:');
        expect(url.hostname).toBe(expectedHosts[platform][index]);
      }
    }
  });

  it('requires explicit consent and rejects arbitrary redirect URLs or extra provider fields', () => {
    expect(
      handoffSchema.safeParse({ platformAction: 'find-device', consent: true })
        .success,
    ).toBe(true);
    expect(
      handoffSchema.safeParse({ platformAction: 'find-device', consent: false })
        .success,
    ).toBe(false);
    expect(
      handoffSchema.safeParse({
        platformAction: 'find-device',
        consent: true,
        officialServiceUrl: 'https://attacker.example',
      }).success,
    ).toBe(false);
  });
});
