import { beforeEach, describe, expect, it } from 'vitest';
import { api } from './index';
import { setPreviewDataState } from './previewState';

describe('mock-backed ApiClient seam', () => {
  beforeEach(() => {
    localStorage.clear();
    setPreviewDataState('data');
  });

  it('auto-seeds a local owner and clears the session on sign out', async () => {
    const owner = await api.getCurrentUser();
    expect(owner?.displayName).toBe('Beth Morgan');
    expect(await api.getCurrentUser()).toEqual(owner);

    await api.logout();
    expect(await api.getCurrentUser()).toBeNull();
  });

  it('serves the approved device records and exposes the empty preview state', async () => {
    expect((await api.listDevices()).map((device) => device.nickname)).toEqual([
      "Beth's iPhone 15",
      'Family iPad Air',
      'Surface Laptop 5',
      'Pixel 9 Pro',
    ]);

    setPreviewDataState('empty');
    expect(await api.listDevices()).toEqual([]);
  });

  it('surfaces an error for the dev-only error preview state', async () => {
    setPreviewDataState('error');
    await expect(api.listHistory()).rejects.toThrow('could not be reached');
  });
});
