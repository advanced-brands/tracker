import {
  Body1,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Skeleton,
  SkeletonItem,
  Title3,
} from '@fluentui/react-components';
import { ArrowClockwiseRegular, BoxRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';

interface DataStateProps {
  loading: boolean;
  error: string | null;
  empty: boolean;
  onRetry: () => void;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  children: ReactNode;
}

export function DataState({
  loading,
  error,
  empty,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  children,
}: DataStateProps) {
  if (loading) {
    return (
      <Card className="loading-card" aria-label="Loading recovery data">
        <Skeleton aria-hidden="true">
          <SkeletonItem shape="rectangle" size={32} />
          <SkeletonItem className="skeleton-line" />
          <SkeletonItem className="skeleton-line skeleton-line--short" />
          <SkeletonItem className="skeleton-panel" />
        </Skeleton>
      </Card>
    );
  }

  if (error) {
    return (
      <MessageBar intent="error" className="resource-error">
        <MessageBarBody>
          <MessageBarTitle>We couldn’t load this workspace</MessageBarTitle>
          {error}
        </MessageBarBody>
        <Button appearance="primary" icon={<ArrowClockwiseRegular />} onClick={onRetry}>
          Retry loading
        </Button>
      </MessageBar>
    );
  }

  if (empty) {
    return (
      <Card className="empty-card">
        <BoxRegular className="empty-icon" aria-hidden="true" />
        <Title3>{emptyTitle}</Title3>
        <Body1 className="muted-copy">{emptyDescription}</Body1>
        {emptyAction}
      </Card>
    );
  }

  return children;
}
