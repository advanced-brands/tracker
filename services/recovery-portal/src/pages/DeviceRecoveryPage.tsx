import {
  Body1,
  Button,
  Card,
  CardHeader,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Tab,
  TabList,
  Title2,
} from '@fluentui/react-components';
import {
  ArrowLeftRegular,
  ArrowUpRightRegular,
  CheckmarkCircleRegular,
  ClipboardTaskRegular,
  ClockRegular,
  InfoRegular,
  ShieldCheckmarkRegular,
} from '@fluentui/react-icons';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { DataState } from '../components/DataState';
import { PageHeading } from '../components/PageHeading';
import { StatusBadge } from '../components/StatusBadge';
import { useApiResource } from '../hooks/useApiResource';
import type { HandoffResult } from '../types/domain';

function isOfficialRecoveryUrl(platform: string, value: string): boolean {
  const expectedUrl: Record<string, string> = {
    Apple: 'https://iforgot.apple.com/',
    'Google / Android': 'https://accounts.google.com/signin/recovery',
    'Microsoft / Windows': 'https://account.live.com/password/reset',
  };
  return expectedUrl[platform] === value;
}

export function DeviceRecoveryPage() {
  const { deviceId = '' } = useParams();
  const navigate = useNavigate();
  const { data: device, loading, error, reload } = useApiResource(
    () => api.getDevice(deviceId),
    `device:${deviceId}`,
  );
  const { data: events, loading: historyLoading, error: historyError, reload: reloadHistory } =
    useApiResource(() => api.listDeviceHistory(deviceId), `history:${deviceId}`);
  const [handoff, setHandoff] = useState<HandoffResult | null>(null);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [activeTab, setActiveTab] = useState('plan');

  async function prepareHandoff() {
    if (!device) return;
    setPreparing(true);
    setHandoffError(null);
    setHandoff(null);
    try {
      const check = await api.startOwnershipCheck(device.id, 'official-account-recovery');
      if (!isOfficialRecoveryUrl(device.platform, check.officialServiceUrl)) {
        throw new Error('The recovery destination is not an approved official platform service.');
      }
      setHandoff({
        handoffId: check.checkId,
        status: 'Ready',
        officialServiceUrl: check.officialServiceUrl,
      });
    } catch (requestError) {
      setHandoffError(requestError instanceof Error ? requestError.message : 'Could not prepare an official handoff.');
    } finally {
      setPreparing(false);
    }
  }

  async function recordOfficialHandoff() {
    if (!device) return;
    try {
      await api.recordHandoff({
        deviceId: device.id,
        platformAction: 'official-account-recovery',
      });
      await reloadHistory();
    } catch (requestError) {
      setHandoffError(requestError instanceof Error ? requestError.message : 'The handoff could not be recorded.');
    }
  }

  const empty = !device;
  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OWNER-AUTHORIZED RECOVERY"
        title={device?.nickname ?? 'Device recovery'}
        description={device ? `${device.recoveryId} · ${device.platform}` : 'Review your device record and official recovery steps.'}
        action={<Button appearance="subtle" icon={<ArrowLeftRegular />} onClick={() => navigate('/')}>Back to devices</Button>}
      />
      <DataState
        loading={loading}
        error={error}
        empty={empty}
        onRetry={() => void reload()}
        emptyTitle="Device record not found"
        emptyDescription="This device is not available in your owner workspace. Return to your overview to choose an enrolled device."
        emptyAction={<Button appearance="primary" onClick={() => navigate('/')}>Return to overview</Button>}
      >
        {device ? (
          <>
            <div className="recovery-detail-top">
              <Card className="device-identity-card">
                <CardHeader
                  image={<span className="device-icon device-icon--large"><ShieldCheckmarkRegular aria-hidden="true" /></span>}
                  header={<Title2>{device.nickname}</Title2>}
                  description={<Body1>{device.platform} · {device.deviceType}</Body1>}
                  action={<StatusBadge status={device.status} />}
                />
                <div className="device-identity-meta">
                  <span><small>Recovery ID</small><strong>{device.recoveryId}</strong></span>
                  <span><small>Owner record</small><strong>Confirmed by account holder</strong></span>
                </div>
              </Card>
              <Card className="official-guidance-card">
                <div className="guidance-icon"><InfoRegular aria-hidden="true" /></div>
                <Title2>Recovery stays with you</Title2>
                <Body1>This portal does not access device location or provider systems. When you choose, it opens the official recovery service in a separate tab.</Body1>
              </Card>
            </div>

            <TabList
              className="detail-tabs"
              selectedValue={activeTab}
              onTabSelect={(_, data) => {
                if (typeof data.value === 'string') setActiveTab(data.value);
              }}
              aria-label="Device recovery sections"
            >
              <Tab value="plan" icon={<ClipboardTaskRegular />}>Recovery plan</Tab>
              <Tab value="details" icon={<InfoRegular />}>Device details</Tab>
              <Tab value="activity" icon={<CheckmarkCircleRegular />}>Activity</Tab>
            </TabList>

            {activeTab === 'plan' ? (
              <>
                <div className="step-grid">
                  <Card className="step-card">
                    <span className="step-number">01</span>
                    <Title2>Confirm the device</Title2>
                    <Body1>Check the device name and any optional reference against the physical device you own.</Body1>
                  </Card>
                  <Card className="step-card">
                    <span className="step-number">02</span>
                    <Title2>Choose official recovery</Title2>
                    <Body1>Continue only to the platform’s verified account recovery service. The portal never collects platform credentials.</Body1>
                  </Card>
                  <Card className="step-card">
                    <span className="step-number">03</span>
                    <Title2>Complete it with the platform</Title2>
                    <Body1>Follow the official service instructions directly. No location tracking, remote access, or permission bypass is performed here.</Body1>
                  </Card>
                </div>

                <Card className="handoff-card">
                  <div className="handoff-card__heading">
                    <div className="guidance-icon guidance-icon--success"><ArrowUpRightRegular aria-hidden="true" /></div>
                    <div>
                      <p className="eyebrow">OFFICIAL PLATFORM HANDOFF</p>
                      <Title2>Ready to open {device.platform} recovery?</Title2>
                      <Body1>Review the destination and choose the handoff yourself. Your click opens an official platform page only.</Body1>
                    </div>
                  </div>
                  {handoffError ? <MessageBar intent="error"><MessageBarBody>{handoffError}</MessageBarBody></MessageBar> : null}
                  {handoff ? (
                    <div className="handoff-ready">
                      <MessageBar intent="success">
                        <MessageBarBody>
                          <MessageBarTitle>Official handoff prepared</MessageBarTitle>
                          Your owner action is recorded. The next step is on the official platform.
                        </MessageBarBody>
                      </MessageBar>
                      <Button
                        as="a"
                        href={handoff.officialServiceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        appearance="primary"
                        icon={<ArrowUpRightRegular />}
                        iconPosition="after"
                        onClick={() => void recordOfficialHandoff()}
                      >
                        Open official {device.platform} recovery
                      </Button>
                    </div>
                  ) : (
                    <Button appearance="primary" icon={<ArrowUpRightRegular />} disabled={preparing} onClick={() => void prepareHandoff()}>
                      {preparing ? 'Preparing official handoff…' : 'Prepare official recovery handoff'}
                    </Button>
                  )}
                  <div className="handoff-url"><ShieldCheckmarkRegular aria-hidden="true" /> Verified destination · {device.platform} official service</div>
                </Card>
              </>
            ) : activeTab === 'details' ? (
              <Card className="detail-content-card">
                <Title2>Device details</Title2>
                <dl className="detail-list">
                  <div><dt>Device name</dt><dd>{device.nickname}</dd></div>
                  <div><dt>Platform</dt><dd>{device.platform}</dd></div>
                  <div><dt>Device type</dt><dd>{device.deviceType}</dd></div>
                  <div><dt>Recovery ID</dt><dd>{device.recoveryId}</dd></div>
                  <div><dt>Optional owner reference</dt><dd>{device.reference || 'Not provided'}</dd></div>
                  <div><dt>Last updated</dt><dd>{new Date(device.updatedAt).toLocaleString()}</dd></div>
                </dl>
              </Card>
            ) : (
              <DataState
                loading={historyLoading}
                error={historyError}
                empty={!events || events.length === 0}
                onRetry={() => void reloadHistory()}
                emptyTitle="No activity recorded yet"
                emptyDescription="Owner-confirmed checks and official handoffs for this device will appear here."
              >
                <Card className="detail-content-card">
                  <Title2>Recent device activity</Title2>
                  <ul className="recent-list">
                    {events?.map((event) => (
                      <li key={event.id}>
                        <span className="timeline-icon"><ClockRegular aria-hidden="true" /></span>
                        <div><strong>{event.action}</strong><Body1>{event.detail}</Body1></div>
                        <span className="timeline-result">{event.result}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </DataState>
            )}
          </>
        ) : null}
      </DataState>
    </div>
  );
}
