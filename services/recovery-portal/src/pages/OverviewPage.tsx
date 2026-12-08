import {
  Body1,
  Button,
  Card,
  CardHeader,
  Caption1,
  Title2,
} from '@fluentui/react-components';
import {
  ArrowRightRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  DeviceMeetingRoomRegular,
  ShieldCheckmarkRegular,
  WarningRegular,
} from '@fluentui/react-icons';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { DataState } from '../components/DataState';
import { DeviceCard } from '../components/DeviceCard';
import { PageHeading } from '../components/PageHeading';
import { RecoveryHero } from '../components/RecoveryHero';
import { useApiResource } from '../hooks/useApiResource';

export function OverviewPage() {
  const { data, loading, error, reload } = useApiResource(() => api.getOverview());
  const navigate = useNavigate();
  const devices = data?.devices ?? [];
  const verifiedCount = devices.filter((device) => device.status === 'Verified').length;
  const pendingCount = devices.filter((device) => device.status === 'Verification pending').length;
  const readyCount = devices.filter((device) => device.status === 'Recovery ready').length;
  const empty = data === null || devices.length === 0;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OWNER RECOVERY WORKSPACE"
        title="Recovery overview"
        description="A clear view of your recovery IDs, enrolled devices, and next steps."
        action={
          <Button appearance="primary" icon={<DeviceMeetingRoomRegular />} onClick={() => navigate('/devices/new')}>
            Add a device
          </Button>
        }
      />
      <DataState
        loading={loading}
        error={error}
        empty={empty}
        onRetry={() => void reload()}
        emptyTitle="Your device list is ready when you are"
        emptyDescription="Add a device you own to create a recovery reference and keep its official recovery path close at hand."
        emptyAction={
          <Button appearance="primary" icon={<DeviceMeetingRoomRegular />} onClick={() => navigate('/devices/new')}>
            Enroll your first device
          </Button>
        }
      >
        {data ? (
          <>
            <RecoveryHero deviceCount={devices.length} onViewDevices={() => document.getElementById('device-list')?.scrollIntoView({ behavior: 'smooth' })} />
            <section className="metric-grid" aria-label="Recovery summary">
              <Card className="metric-card">
                <div className="metric-card__icon metric-card__icon--blue"><DeviceMeetingRoomRegular aria-hidden="true" /></div>
                <Caption1>ENROLLED DEVICES</Caption1>
                <strong>{devices.length}</strong>
                <Body1>Across {new Set(devices.map((device) => device.platform)).size} platforms</Body1>
              </Card>
              <Card className="metric-card">
                <div className="metric-card__icon metric-card__icon--green"><CheckmarkCircleRegular aria-hidden="true" /></div>
                <Caption1>VERIFIED</Caption1>
                <strong>{verifiedCount}</strong>
                <Body1>Owner checks completed</Body1>
              </Card>
              <Card className="metric-card">
                <div className="metric-card__icon metric-card__icon--amber"><WarningRegular aria-hidden="true" /></div>
                <Caption1>ACTION NEEDED</Caption1>
                <strong>{pendingCount}</strong>
                <Body1>Verification still pending</Body1>
              </Card>
              <Card className="metric-card">
                <div className="metric-card__icon metric-card__icon--teal"><ShieldCheckmarkRegular aria-hidden="true" /></div>
                <Caption1>RECOVERY READY</Caption1>
                <strong>{readyCount}</strong>
                <Body1>Official handoff available</Body1>
              </Card>
            </section>

            <section className="content-section" id="device-list" aria-labelledby="devices-heading">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">YOUR INVENTORY</p>
                  <Title2 id="devices-heading">Enrolled devices</Title2>
                  <Body1 className="muted-copy">Recovery references are private to your owner account.</Body1>
                </div>
                <Button appearance="secondary" icon={<DeviceMeetingRoomRegular />} onClick={() => navigate('/devices/new')}>
                  Add another device
                </Button>
              </div>
              <div className="device-grid">
                {devices.map((device) => <DeviceCard key={device.id} device={device} />)}
              </div>
            </section>

            <section className="overview-lower-grid" aria-label="Recovery ID and recent activity">
              <Card className="recovery-id-card">
                <CardHeader
                  image={<span className="sidebar-icon"><ShieldCheckmarkRegular aria-hidden="true" /></span>}
                  header={<Title2>Your universal recovery ID</Title2>}
                  description={<Body1>Use this reference when contacting official support.</Body1>}
                />
                <div className="recovery-id-card__value">{data.recoveryId}</div>
                <div className="inline-policy"><ShieldCheckmarkRegular aria-hidden="true" /> No provider passwords or authentication codes are stored.</div>
              </Card>
              <Card className="recent-card">
                <div className="section-heading section-heading--compact">
                  <div>
                    <p className="eyebrow">LATEST ACTIVITY</p>
                    <Title2>Recovery history</Title2>
                  </div>
                  <Button appearance="subtle" icon={<ArrowRightRegular />} onClick={() => navigate('/history')}>
                    View history
                  </Button>
                </div>
                {data.recentEvents.length > 0 ? (
                  <ul className="recent-list">
                    {data.recentEvents.slice(0, 3).map((event) => (
                      <li key={event.id}>
                        <span className="timeline-icon"><ClockRegular aria-hidden="true" /></span>
                        <div>
                          <strong>{event.action}</strong>
                          <Caption1>{event.deviceName} · {new Date(event.occurredAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Caption1>
                        </div>
                        <span className="timeline-result">{event.result}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Body1 className="muted-copy">Owner actions you take will appear here.</Body1>
                )}
              </Card>
            </section>
          </>
        ) : null}
      </DataState>
    </div>
  );
}
