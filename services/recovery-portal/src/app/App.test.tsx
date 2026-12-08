import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import { setPreviewDataState } from '../api/previewState';

describe('recovery portal owner flow', () => {
  beforeEach(() => {
    localStorage.clear();
    setPreviewDataState('data');
    window.history.replaceState({}, '', '/');
  });

  afterEach(() => {
    cleanup();
  });

  it('auto-seeds a local owner and shows devices from the ApiClient seam', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Recovery overview' })).toBeInTheDocument();
    expect(await screen.findByText("Beth's iPhone 15")).toBeInTheDocument();
    expect(screen.getByText('RCV-BETH-4829')).toBeInTheDocument();
  });

  it('allows sign out, opens Create account, validates, then signs in the new owner', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Recovery overview' });
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create recovery portal account' }));
    expect(await screen.findByText('Enter your name to create your recovery portal account.')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Your name/), 'Casey Owner');
    await user.type(screen.getByLabelText(/Portal email/), 'casey@example.com');
    await user.type(screen.getByLabelText(/Create a portal password/), 'local-portal-pass');
    await user.click(screen.getByRole('button', { name: 'Create recovery portal account' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Recovery overview' })).toBeInTheDocument();
      expect(screen.getByText('Casey Owner')).toBeInTheDocument();
    });
  });

  it('switches between loading, error, and empty data previews in development', async () => {
    const user = userEvent.setup();
    setPreviewDataState('loading');
    render(<App />);

    expect(await screen.findByLabelText('Loading recovery data')).toBeInTheDocument();
    expect(await screen.findByText("Beth's iPhone 15", {}, { timeout: 3000 })).toBeInTheDocument();

    setPreviewDataState('error');
    expect(await screen.findByText('We couldn’t load this workspace')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Preview state: Error state/ }));
    await user.click(await screen.findByRole('menuitem', { name: 'Empty state' }));
    expect(await screen.findByText('Your device list is ready when you are')).toBeInTheDocument();
  });

  it('requires owner confirmation before enrolling a device', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Recovery overview' });
    await user.click(screen.getByRole('tab', { name: 'Devices' }));
    expect(await screen.findByRole('heading', { name: 'Add a device' })).toBeInTheDocument();
    const deviceName = await screen.findByDisplayValue('Travel laptop');
    await user.clear(deviceName);
    await user.type(deviceName, 'Owner travel laptop');
    await user.click(screen.getByText('I own this device or am authorized by its owner to manage recovery.'));
    await user.click(screen.getByRole('button', { name: 'Enroll this device' }));

    expect(await screen.findByRole('heading', { name: 'Owner travel laptop' })).toBeInTheDocument();
  });

  it('saves recovery consent through the API client', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: 'Recovery overview' });
    await user.click(screen.getByRole('tab', { name: 'Account & consent' }));
    expect(await screen.findByRole('heading', { name: 'Account & consent' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Save privacy preferences' }));

    expect(await screen.findByText('Privacy preferences saved for this recovery portal.')).toBeInTheDocument();
  });

  it('offers only the official platform recovery URL after an explicit owner action', async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, '', '/devices/surface-laptop-5/recovery');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Surface Laptop 5', level: 1 })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Prepare official recovery handoff' }));
    const officialLink = await screen.findByRole('link', { name: 'Open official Microsoft / Windows recovery' });
    expect(officialLink).toHaveAttribute('href', 'https://account.live.com/password/reset');
    expect(officialLink).toHaveAttribute('target', '_blank');
    expect(officialLink).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
