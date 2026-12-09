import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Pagination } from '@astryxdesign/core/Pagination';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { getBudget, intervalLabels, setTransactionExcluded } from '../api/budgets';
import type { Budget, BudgetDetail, BudgetTransaction } from '../api/budgets';
import { categoryLabels } from '../api/categories';
import BudgetHistory from './BudgetHistory';
import { pace } from '../utils/budgetPace';
import { formatDate, formatMoney, toneStyle } from '../utils/format';

type Props = {
  budget: Budget;
  onSummaryChange: (budget: Budget) => void;
  onBusyChange: (busy: boolean) => void;
};

const treatments = {
  COUNTED: 'Counted', HIDDEN: 'Hidden', MONEY_IN: 'Money in', OTHER_CURRENCY: 'Other currency', ZERO_AMOUNT: 'Zero amount',
};
const PAGE_SIZE = 25;

export default function BudgetDetailPanel({ budget, onSummaryChange, onBusyChange }: Props) {
  const [detail, setDetail] = useState<BudgetDetail | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('counted');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const controller = new AbortController();
    getBudget(budget.id, controller.signal)
      .then(data => { if (!controller.signal.aborted) { setDetail(data); onSummaryChange(data.budget); } })
      .catch(error => {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load this budget.');
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [budget.id, onSummaryChange]);

  async function toggleExcluded(transaction: BudgetTransaction) {
    if (savingId !== null) return;
    setSavingId(transaction.id);
    onBusyChange(true);
    setError('');
    try {
      const updated = await setTransactionExcluded(budget.id, transaction.id, !transaction.excluded);
      setDetail(updated);
      onSummaryChange(updated.budget);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not change this transaction.');
    } finally {
      setSavingId(null);
      onBusyChange(false);
    }
  }

  const summary = detail?.budget ?? budget;
  const query = search.trim().toLocaleLowerCase();
  const rows = (detail?.transactions ?? []).filter(transaction =>
    (view === 'all' || (view === 'hidden' ? transaction.excluded : transaction.treatment === 'COUNTED'))
    && (!query || `${transaction.merchantName ?? 'Bank transaction'} ${transaction.accountName}`.toLocaleLowerCase().includes(query)),
  );
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / PAGE_SIZE)));
  const visibleRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const overBudget = summary.remaining < 0;
  const used = summary.amount > 0 ? summary.spent / summary.amount : 0;
  const status = pace(summary);

  const name = (t: BudgetTransaction) => t.merchantName?.trim() || 'Bank transaction';
  const columns = [
    { key: 'date', header: 'Date', renderCell: (t: BudgetTransaction) => <Text color="secondary">{formatDate(t.date)}</Text> },
    { key: 'merchant', header: 'Merchant', renderCell: (t: BudgetTransaction) => <Text weight="semibold">{name(t)}</Text> },
    { key: 'account', header: 'Account', renderCell: (t: BudgetTransaction) => t.accountName },
    { key: 'category', header: 'Category', renderCell: (t: BudgetTransaction) => categoryLabels[t.category] },
    { key: 'treatment', header: 'Budget treatment', renderCell: (t: BudgetTransaction) =>
      <Badge label={treatments[t.treatment]} variant={t.treatment === 'COUNTED' ? 'success' : 'neutral'} /> },
    { key: 'amount', header: 'Amount', align: 'end' as const, renderCell: (t: BudgetTransaction) =>
      <Text hasTabularNumbers style={toneStyle(t.amount < 0 ? 'success' : 'neutral')}>
        {t.amount < 0 ? '+' : t.amount > 0 ? '−' : ''}{formatMoney(Math.abs(t.amount), t.currencyCode)}
      </Text> },
    { key: 'action', header: 'Action', align: 'end' as const, renderCell: (t: BudgetTransaction) =>
      <Button size="sm" variant="ghost" label={savingId === t.id ? 'Saving…' : t.excluded ? 'Restore' : 'Hide'}
        isDisabled={savingId !== null} tooltip={`${t.excluded ? 'Restore' : 'Hide'} ${name(t)} on ${formatDate(t.date)}`}
        onClick={() => void toggleExcluded(t)} /> },
  ];

  return (
    <VStack gap={3}>
      <VStack gap={0.5}>
        <HStack gap={1.5} align="center" wrap="wrap">
          <Heading level={2}>{summary.name}</Heading>
          <Badge variant={status.variant} label={status.label} />
          <Text type="supporting" color="secondary">{status.daysLeft} {status.daysLeft === 1 ? 'day' : 'days'} left</Text>
        </HStack>
        <Text type="supporting" color="secondary">
          {intervalLabels[summary.interval]} · {formatDate(summary.periodStart)}–{formatDate(summary.periodEnd)} · {summary.timeZone}
        </Text>
      </VStack>
      {error && <Banner status="error" title={`${error} It will retry when new data is available.`} />}
      <Card padding={4}>
        <VStack gap={3}>
          <Grid columns={{ minWidth: 200, repeat: 'fit' }} gap={3}>
            {[
              { label: 'Spending limit', value: summary.amount },
              { label: 'Spent this period', value: summary.spent },
              { label: overBudget ? 'Over budget' : 'Remaining', value: Math.abs(summary.remaining), color: overBudget ? 'error' as const : used > 0.8 ? undefined : 'success' as const },
            ].map(item => (
              <VStack key={item.label} gap={0.5}>
                <Text type="supporting" color="secondary">{item.label}</Text>
                <Heading level={3} type="display-3" style={{ fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere', ...toneStyle(item.color) }}>
                  {formatMoney(item.value, summary.currencyCode)}
                </Heading>
              </VStack>
            ))}
          </Grid>
          <ProgressBar label="Budget used" isLabelHidden value={Math.min(summary.spent, summary.amount)} max={summary.amount || 1}
            variant={overBudget ? 'error' : used > 0.8 ? 'warning' : 'accent'} />
          <HStack gap={1} wrap="wrap">
            {summary.accounts.map(account => <Token key={account.id} size="sm"
              label={`${account.institutionName ?? 'Linked bank'} · ${account.name}${account.mask ? ` •••• ${account.mask}` : ''}${account.active ? '' : ' (inactive)'}`} />)}
            {summary.accounts.length === 0 && <Text type="supporting" color="secondary">Edit this budget to select accounts.</Text>}
          </HStack>
        </VStack>
      </Card>
      <Banner status="info" title="Only posted money out is counted"
        description="Incoming money does not increase your budget. Hide transfers or card payments if they would count the same spending twice." />
      <Card padding={0}>
        <section aria-label="Budget transactions" aria-busy={isLoading || savingId !== null}>
          <VStack gap={0}>
            <HStack gap={2} padding={3} wrap="wrap" align="end">
              <div style={{ flex: '1 1 240px' }}>
                <TextInput label="Search transactions" isLabelHidden type="search" startIcon="search" placeholder="Search merchant or account"
                  hasClear value={search} onChange={value => { setSearch(value); setPage(1); }} />
              </div>
              <SegmentedControl label="Show" value={view} onChange={value => { setView(value); setPage(1); }}>
                <SegmentedControlItem value="counted" label="Counted" />
                <SegmentedControlItem value="hidden" label={`Hidden (${summary.excludedTransactionCount})`} />
                <SegmentedControlItem value="all" label="All posted" />
              </SegmentedControl>
            </HStack>
            {isLoading ? <VStack padding={3}><Skeleton width="100%" height={160} /></VStack>
              : detail && rows.length === 0 ? (
                <EmptyState isCompact headingLevel={3} title={view === 'hidden' ? 'No hidden transactions' : 'No matching transactions'}
                  description="Try another view or search. Only the current budget period is shown." />
              ) : detail && (
                <>
                  <Table data={visibleRows as unknown as Record<string, unknown>[]} idKey="id" hasHover density="compact"
                    columns={columns as never} />
                  {rows.length > PAGE_SIZE && <HStack padding={2} justify="center">
                    <Pagination page={currentPage} onChange={setPage} totalItems={rows.length} pageSize={PAGE_SIZE} />
                  </HStack>}
                </>
              )}
          </VStack>
        </section>
      </Card>
      <BudgetHistory budgetId={budget.id} interval={summary.interval} />
    </VStack>
  );
}
