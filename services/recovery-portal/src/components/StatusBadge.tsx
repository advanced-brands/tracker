import { Badge } from '@fluentui/react-components';
import type { DeviceStatus } from '../types/domain';

interface StatusBadgeProps {
  status: DeviceStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const color = status === 'Verification pending'
    ? 'warning'
    : status === 'Verified'
      ? 'success'
      : 'informative';
  return <Badge appearance="tint" color={color}>{status}</Badge>;
}
