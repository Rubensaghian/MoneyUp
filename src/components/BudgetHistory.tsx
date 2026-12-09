import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import type { BudgetInterval } from '../api/budgets';
import { getBudgetHistory } from '../api/history';
import type { BudgetPeriod } from '../api/history';
import { formatDate, formatMoney } from '../utils/format';

const SHOWN = 12;

function periodLabel(p: BudgetPeriod, interval: BudgetInterval): string {
  if (interval === 'MONTHLY') {
    return new Date(`${p.periodStart}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  return interval === 'DAILY' ? formatDate(p.periodStart) : `${formatDate(p.periodStart)}–${formatDate(p.periodEnd)}`;
}

// Closed periods, frozen when they closed. History is secondary, so a failure here never hides the rest of the budget.
export default function BudgetHistory({ budgetId, interval }: { budgetId: string; interval: BudgetInterval }) {
  const [periods, setPeriods] = useState<BudgetPeriod[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getBudgetHistory(budgetId, controller.signal)
      .then(data => { if (!controller.signal.aborted) setPeriods(data); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [budgetId]);

  if (failed) return <Text type="supporting" color="secondary">Past periods could not be loaded.</Text>;
  if (periods === null) return <div role="status" aria-label="Loading past periods"><Skeleton width="100%" height={120} /></div>;
  if (periods.length === 0) return <Text type="supporting" color="secondary">Past periods appear here once a period closes.</Text>;

  const under = periods.filter(p => p.spent <= p.amount).length;
  const rows = periods.slice(0, SHOWN);
  type Row = (typeof rows)[number];
  const columns = [
    { key: 'period', header: 'Period', renderCell: (p: Row) => <Text weight="semibold">{periodLabel(p, interval)}</Text> },
    { key: 'spent', header: 'Spent', align: 'end' as const, renderCell: (p: Row) => <Text hasTabularNumbers>{formatMoney(p.spent, p.currencyCode)}</Text> },
    { key: 'limit', header: 'Limit', align: 'end' as const, renderCell: (p: Row) => <Text hasTabularNumbers color="secondary">{formatMoney(p.amount, p.currencyCode)}</Text> },
    { key: 'used', header: 'Used', renderCell: (p: Row) => (
      <ProgressBar label={`${periodLabel(p, interval)} spent`} isLabelHidden value={Math.min(p.spent, p.amount)} max={p.amount || 1}
        variant={p.spent > p.amount ? 'error' : 'accent'} />) },
    { key: 'result', header: 'Result', align: 'end' as const, renderCell: (p: Row) => p.spent > p.amount
      ? <Badge variant="error" label={`Over by ${formatMoney(p.spent - p.amount, p.currencyCode)}`} />
      : <Badge variant="success" label="Under budget" /> },
  ];

  return (
    <Card padding={0}>
      <VStack gap={0}>
        <VStack gap={0.5} padding={3}>
          <Heading level={3}>Past periods</Heading>
          <Text type="supporting" color="secondary">
            Under budget in {under} of {periods.length} {periods.length === 1 ? 'period' : 'periods'}
            {periods.length > SHOWN ? `. Showing the latest ${SHOWN}.` : '.'}
          </Text>
        </VStack>
        <Table data={rows as unknown as Record<string, unknown>[]} idKey="periodStart" density="compact" columns={columns as never} />
      </VStack>
    </Card>
  );
}
