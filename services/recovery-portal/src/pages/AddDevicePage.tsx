import {
  Body1,
  Button,
  Card,
  Checkbox,
  Dropdown,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  Option,
  Title2,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  CheckmarkCircleRegular,
  DeviceMeetingRoomRegular,
  ShieldCheckmarkRegular,
} from '@fluentui/react-icons';
import { FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DeviceType, Platform } from '../types/domain';
import { api } from '../api';
import { DataState } from '../components/DataState';
import { PageHeading } from '../components/PageHeading';
import { useApiResource } from '../hooks/useApiResource';

export function AddDevicePage() {
  const { data: platforms, loading, error, reload } = useApiResource(() => api.listPlatforms());
  const [nickname, setNickname] = useState('Travel laptop');
  const [platform, setPlatform] = useState<Platform>('Microsoft / Windows');
  const [deviceType, setDeviceType] = useState<DeviceType>('Laptop');
  const [reference, setReference] = useState('');
  const [ownerConfirmed, setOwnerConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const selectedPlatform = platforms?.find((option) => option.platform === platform);
  const availableTypes = useMemo(() => selectedPlatform?.devices ?? [], [selectedPlatform]);
  const empty = !platforms || platforms.length === 0;

  function choosePlatform(value: string | undefined) {
    const option = platforms?.find((candidate) => candidate.platform === value);
    if (!option) return;
    setPlatform(option.platform);
    setDeviceType(option.devices[0] ?? 'Phone');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    if (nickname.trim().length < 2) {
      setFormError('Choose a device name with at least 2 characters.');
      return;
    }
    if (!ownerConfirmed) {
      setFormError('Confirm that this is your device before enrolling it.');
      return;
    }
    if (reference.length > 64) {
      setFormError('Keep the optional device reference to 64 characters or fewer.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.enrollDevice({
        nickname,
        platform,
        deviceType,
        reference: reference.trim() || undefined,
      });
      navigate(`/devices/${result.device.id}/recovery`);
    } catch (enrollError) {
      setFormError(enrollError instanceof Error ? enrollError.message : 'Unable to enroll this device.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="DEVICE ENROLLMENT"
        title="Add a device"
        description="Create an owner-controlled recovery reference for a device you own."
        action={<Button appearance="subtle" icon={<ArrowLeftRegular />} onClick={() => navigate('/')}>Back to overview</Button>}
      />
      <DataState
        loading={loading}
        error={error}
        empty={empty}
        onRetry={() => void reload()}
        emptyTitle="Device enrollment is temporarily unavailable"
        emptyDescription="Supported platform options could not be loaded. Retry to continue adding a device."
        emptyAction={        <Button appearance="primary" onClick={() => void reload()}>Retry platform options</Button>}
      >
        <div className="form-layout">
          <aside className="form-aside">
            <Card className="summary-card">
              <div className="summary-card__icon"><DeviceMeetingRoomRegular aria-hidden="true" /></div>
              <p className="eyebrow">DEVICE SUMMARY</p>
              <Title2>{nickname || 'Your new device'}</Title2>
              <Body1>{platform} · {deviceType}</Body1>
              <div className="summary-card__status"><span className="status-dot status-dot--amber" /> Verification required</div>
            </Card>
            <Card className="guidance-card">
              <ShieldCheckmarkRegular aria-hidden="true" />
              <Title2>Owner confirmation</Title2>
              <Body1>Only add devices you own or are authorized to manage. Enrollment does not locate or remotely access a device.</Body1>
            </Card>
          </aside>

          <form className="portal-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
            <div className="form-section-title">
              <div className="form-section-icon"><DeviceMeetingRoomRegular aria-hidden="true" /></div>
              <div>
                <Title2>Device details</Title2>
                <Body1>Choose a recognizable name and platform.</Body1>
              </div>
            </div>
            {formError ? <MessageBar intent="error"><MessageBarBody>{formError}</MessageBarBody></MessageBar> : null}
            <Field
              label="Device name"
              required
              validationState={nickname.length > 0 && nickname.trim().length < 2 ? 'error' : 'none'}
              validationMessage={nickname.length > 0 && nickname.trim().length < 2 ? 'Use at least 2 characters.' : undefined}
            >
              <Input value={nickname} onChange={(_, data) => setNickname(data.value)} placeholder="e.g. Travel laptop" />
            </Field>
            <div className="form-field-grid">
              <Field label="Platform" required>
                <Dropdown
                  value={platform}
                  selectedOptions={[platform]}
                  onOptionSelect={(_, data) => choosePlatform(data.optionValue)}
                >
                  {platforms?.map((option) => (
                    <Option key={option.platform} value={option.platform} text={option.platform}>
                      {option.platform}
                    </Option>
                  ))}
                </Dropdown>
              </Field>
              <Field label="Device type" required>
                <Dropdown
                  value={deviceType}
                  selectedOptions={[deviceType]}
                  onOptionSelect={(_, data) => {
                    if (data.optionValue) setDeviceType(data.optionValue as DeviceType);
                  }}
                >
                  {availableTypes.map((type) => <Option key={type} value={type}>{type}</Option>)}
                </Dropdown>
              </Field>
            </div>
            <Field
              label="Non-public device reference (optional)"
              validationState="warning"
              validationMessage="Never enter provider passwords, recovery keys, or authentication codes."
            >
              <Input
                value={reference}
                onChange={(_, data) => setReference(data.value)}
                placeholder="Optional reference for your own records"
                maxLength={64}
              />
            </Field>
            <Card className="privacy-callout">
              <ShieldCheckmarkRegular aria-hidden="true" />
              <div>
                <strong>Privacy-first by design</strong>
                <Body1>This portal does not request precise location, provider credentials, or device permissions.</Body1>
              </div>
            </Card>
            <Checkbox
              checked={ownerConfirmed}
              onChange={(_, data) => setOwnerConfirmed(Boolean(data.checked))}
              label="I own this device or am authorized by its owner to manage recovery."
            />
            <div className="form-actions">
              <Button appearance="secondary" onClick={() => navigate('/')}>Cancel</Button>
              <Button type="submit" appearance="primary" icon={<CheckmarkCircleRegular />} disabled={submitting}>
                {submitting ? 'Saving device…' : 'Enroll this device'}
              </Button>
            </div>
          </form>
        </div>
      </DataState>
    </div>
  );
}
