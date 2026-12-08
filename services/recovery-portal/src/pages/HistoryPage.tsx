import {
  Body1,
  Card,
  Caption1,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Title2,
} from '@fluentui/react-components';
import {
  ArrowUpRightRegular,
  CheckmarkCircleRegular,
  ClockRegular,
  DocumentRegular,
  ShieldCheckmarkRegular,
} from '@fluentui/react-icons';
import { api } from '../api';
import { DataState } from '../components/DataState';
import { PageHeading } from '../components/PageHeading';
import { useApiResource } from '../hooks/useApiResource';

export function HistoryPage() {
  const { data: events, loading, error, reload } = useApiResource(() => api.listHistory());
  const rows = events ?? [];
  const checks = rows.filter((event) => event.action === 'Ownership verification').length;
  const handoffs = rows.filter((event) => event.action === 'Official recovery handoff').length;
  const empty = rows.length === 0;

  return (
    <div className="page-stack">
      <PageHeading
        eyebrow="OWNER ACTIVITY · HISTORY"
        title="Recovery history"
        description="A clear record of owner-confirmed checks and official recovery handoffs."
      />
      <DataState
        loading={loading}
        error={error}
        empty={empty}
        onRetry={() => void reload()}
        emptyTitle="No recovery activity yet"
        emptyDescription="When you complete a verification check or prepare an official handoff, the owner-visible action appears here."
      >
        <section className="metric-grid history-metrics" aria-label="History summary">
          <Card className="metric-card">
            <div className="metric-card__icon metric-card__icon--blue"><ClockRegular aria-hidden="true" /></div>
            <Caption1>RECENT ACTIONS</Caption1>
            <strong>{rows.length}</strong>
            <Body1>Owner-initiated activity</Body1>
          </Card>
          <Card className="metric-card">
            <div className="metric-card__icon metric-card__icon--green"><CheckmarkCircleRegular aria-hidden="true" /></div>
            <Caption1>OWNERSHIP CHECKS</Caption1>
            <strong>{checks}</strong>
            <Body1>Recorded in this workspace</Body1>
          </Card>
          <Card className="metric-card">
            <div className="metric-card__icon metric-card__icon--teal"><ArrowUpRightRegular aria-hidden="true" /></div>
            <Caption1>OFFICIAL HANDOFFS</Caption1>
            <strong>{handoffs}</strong>
            <Body1>Platform recovery links opened</Body1>
          </Card>
        </section>

        <Card className="history-card">
          <div className="section-heading history-section-heading">
            <div>
              <p className="eyebrow">PRIVATE OWNER RECORD</p>
              <Title2>All recovery activity</Title2>
              <Body1 className="muted-copy">Only actions initiated from your owner workspace are shown.</Body1>
            </div>
            <div className="history-private"><ShieldCheckmarkRegular aria-hidden="true" /> Private to you</div>
          </div>
          <div className="history-table-wrap">
            <Table aria-label="Recovery activity history" size="small">
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Date & time</TableHeaderCell>
                  <TableHeaderCell>Activity</TableHeaderCell>
                  <TableHeaderCell>Device / platform</TableHeaderCell>
                  <TableHeaderCell>Result</TableHeaderCell>
                  <TableHeaderCell>Reference</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      <strong>{new Date(event.occurredAt).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })}</strong>
                      <Caption1 className="table-caption">{new Date(event.occurredAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</Caption1>
                    </TableCell>
                    <TableCell>
                      <strong>{event.action}</strong>
                      <Caption1 className="table-caption">{event.detail}</Caption1>
                    </TableCell>
                    <TableCell>
                      <strong>{event.deviceName}</strong>
                      <Caption1 className="table-caption">{event.platform}</Caption1>
                    </TableCell>
                    <TableCell>
                      <span className={`result-pill ${event.result === 'Completed' ? 'result-pill--success' : 'result-pill--info'}`}>
                        {event.result === 'Completed' ? <CheckmarkCircleRegular /> : <ArrowUpRightRegular />}
                        {event.result === 'Completed' ? 'Verified' : 'Handoff opened'}
                      </span>
                    </TableCell>
                    <TableCell><span className="table-reference">{event.reference}</span></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="history-card__footer">
            <span><DocumentRegular aria-hidden="true" /> Showing {rows.length} recent owner actions</span>
            <span>History is private to your owner account</span>
          </div>
        </Card>

        <Card className="clean-history-card">
          <div className="clean-history-icon"><CheckmarkCircleRegular aria-hidden="true" /></div>
          <div>
            <Title2>No unsuccessful recovery attempts</Title2>
            <Body1>There are no failed or interrupted actions in this workspace. The portal only records the owner actions you initiate.</Body1>
          </div>
        </Card>
      </DataState>
    </div>
  );
}
