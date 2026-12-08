import {
  Body1,
  Button,
  Card,
  CardFooter,
  CardHeader,
  Caption1,
  Text,
  Title3,
} from '@fluentui/react-components';
import {
  ArrowRightRegular,
  LaptopRegular,
  PhoneRegular,
  TabletRegular,
} from '@fluentui/react-icons';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';
import type { Device } from '../types/domain';

interface DeviceCardProps {
  device: Device;
}

function DeviceGlyph({ deviceType }: { deviceType: Device['deviceType'] }) {
  if (deviceType === 'Phone') return <PhoneRegular aria-hidden="true" />;
  if (deviceType === 'Tablet') return <TabletRegular aria-hidden="true" />;
  return <LaptopRegular aria-hidden="true" />;
}

export function DeviceCard({ device }: DeviceCardProps) {
  const navigate = useNavigate();
  return (
    <Card className="device-card">
      <CardHeader
        image={<span className="device-icon"><DeviceGlyph deviceType={device.deviceType} /></span>}
        header={<Title3>{device.nickname}</Title3>}
        description={<Caption1>{device.platform} · {device.deviceType}</Caption1>}
        action={<StatusBadge status={device.status} />}
      />
      <div className="device-card__reference">
        <div>
          <Caption1>Recovery ID</Caption1>
          <Text className="recovery-id">{device.recoveryId}</Text>
        </div>
        <Body1 className="muted-copy">Updated {new Date(device.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Body1>
      </div>
      <CardFooter className="device-card__actions">
        <Button
          appearance="primary"
          icon={<ArrowRightRegular />}
          iconPosition="after"
          onClick={() => navigate(`/devices/${device.id}/recovery`)}
        >
          View recovery options
        </Button>
      </CardFooter>
    </Card>
  );
}
