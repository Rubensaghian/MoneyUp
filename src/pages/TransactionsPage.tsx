import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Pagination } from '@astryxdesign/core/Pagination';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import Page from '../components/Page';
import AutoRefreshPrompt from '../components/AutoRefreshPrompt';
import { categories, categoryLabels } from '../api/categories';
import type { TransactionCategory } from '../api/categories';
import { getTransactions, setTransactionCategory } from '../api/transactions';
import type { AccountTransactions } from '../api/transactions';
import { toneStyle } from '../utils/format';

const PAGE_SIZE = 25;

function formatDate(date: string): string {
    const value = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(value.getTime())) return 'Date unavailable';
    return value.toLocaleDateString(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
    });
}

function formatAmount(amount: number, currencyCode: string | null): string {
    const value = Math.abs(amount);
    if (currencyCode) {
        try {
            return new Intl.NumberFormat(undefined, { style: 'currency', currency: currencyCode }).format(value);
        } catch {
            // Plaid can return unofficial currency codes that Intl does not support.
        }
    }
    const formatted = value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return currencyCode ? `${formatted} ${currencyCode}` : formatted;
}

export default function TransactionsPage() {
    const [accounts, setAccounts] = useState<AccountTransactions[] | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [reloadVersion, setReloadVersion] = useState(0);
    const [search, setSearch] = useState('');
    const [accountId, setAccountId] = useState('');
    const [status, setStatus] = useState('all');
    const [category, setCategory] = useState('');
    const [savingId, setSavingId] = useState<string | null>(null);
    const [page, setPage] = useState(1);

    useEffect(() => {
        const controller = new AbortController();
        getTransactions(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setAccounts(data);
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error ? error.message : 'Could not load your transactions.');
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });
        return () => controller.abort();
    }, [reloadVersion]);

    function reloadTransactions() {
        setError('');
        setIsLoading(true);
        setReloadVersion(previous => previous + 1);
    }

    async function changeCategory(id: string, next: TransactionCategory | null) {
        if (savingId !== null) return;
        setSavingId(id);
        setError('');
        try {
            const saved = await setTransactionCategory(id, next);
            setAccounts(previous => previous && previous.map(account => ({
                ...account,
                transactions: account.transactions.map(t => t.id === id
                    ? { ...t, category: saved.category, categoryOverridden: saved.categoryOverridden } : t),
            })));
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Could not change this category.');
        } finally {
            setSavingId(null);
        }
    }

    const transactions = (accounts ?? []).flatMap(account => account.transactions.map(transaction => ({
        ...transaction,
        accountId: account.accountId,
        accountName: account.name,
        accountSubtype: account.subtype,
    }))).sort((first, second) => second.date.localeCompare(first.date) || first.id.localeCompare(second.id));

    const query = search.trim().toLocaleLowerCase();
    const filtered = transactions.filter(transaction =>
        (!accountId || transaction.accountId === accountId)
        && (!category || transaction.category === category)
        && (status === 'all' || (status === 'pending' ? transaction.pending : !transaction.pending))
        && (!query || `${transaction.merchantName ?? 'Bank transaction'} ${transaction.accountName}`
            .toLocaleLowerCase().includes(query)),
    );
    const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, pageCount);
    const firstRow = (currentPage - 1) * PAGE_SIZE;
    const visibleTransactions = filtered.slice(firstRow, firstRow + PAGE_SIZE);
    const hasFilters = Boolean(search || accountId || category || status !== 'all');

    function clearFilters() {
        setSearch('');
        setAccountId('');
        setStatus('all');
        setCategory('');
        setPage(1);
    }

    type Row = (typeof transactions)[number];
    const label = (t: Row) => t.merchantName?.trim() || 'Bank transaction';
    const columns = [
        { key: 'date', header: 'Date', renderCell: (t: Row) => <time dateTime={t.date}><Text color="secondary">{formatDate(t.date)}</Text></time> },
        { key: 'merchant', header: 'Merchant', renderCell: (t: Row) => <Text weight="semibold">{label(t)}</Text> },
        { key: 'account', header: 'Account', renderCell: (t: Row) => <VStack gap={0}>
            <Text>{t.accountName}</Text>
            {t.accountSubtype && <Text type="supporting" color="secondary">{t.accountSubtype.replaceAll('_', ' ')}</Text>}
        </VStack> },
        { key: 'category', header: 'Category', renderCell: (t: Row) => <VStack gap={0} align="start">
            <Selector label={`Category for ${label(t)} on ${formatDate(t.date)}`} isLabelHidden variant="ghost" size="sm"
                value={t.category} isDisabled={savingId !== null}
                options={categories.map(value => ({ value, label: categoryLabels[value] }))}
                onChange={value => value && void changeCategory(t.id, value as TransactionCategory)} />
            {t.categoryOverridden && <Button size="sm" variant="ghost" label="Reset to bank's" isDisabled={savingId !== null}
                onClick={() => void changeCategory(t.id, null)} />}
        </VStack> },
        { key: 'status', header: 'Status', renderCell: (t: Row) =>
            <Badge variant={t.pending ? 'warning' : 'success'} label={t.pending ? 'Pending' : 'Posted'} /> },
        { key: 'amount', header: 'Amount', align: 'end' as const, renderCell: (t: Row) => (
            // Plaid's positive amounts are outflows; display the direction for people.
            <VStack gap={0} align="end">
                <Text weight="semibold" hasTabularNumbers style={toneStyle(t.amount < 0 ? 'success' : 'neutral')}>
                    {t.amount === 0 ? '' : t.amount < 0 ? '+' : '−'}{formatAmount(t.amount, t.currencyCode)}
                </Text>
                {t.amount !== 0 && <Text type="supporting" color="secondary">Money {t.amount < 0 ? 'in' : 'out'}</Text>}
            </VStack>) },
    ];
    const reset = <T,>(set: (value: T) => void) => (value: T) => { set(value); setPage(1); };

    return (
        <Page title="Transactions" subtitle="Recent activity across your linked accounts.">
            {error && <Banner status="error" title={error}
                endContent={<Button label="Retry" size="sm" isDisabled={isLoading} onClick={reloadTransactions} />} />}
            {isLoading && accounts === null && <div role="status" aria-label="Loading your transactions"><Skeleton width="100%" height={320} /></div>}

            {accounts !== null && (
                <Card padding={0}>
                    <section aria-label="Transaction activity" aria-busy={isLoading}>
                        <VStack gap={0}>
                            {transactions.length > 0 && (
                                <HStack gap={2} padding={3} wrap="wrap" align="end">
                                    <div style={{ flex: '1 1 260px' }}>
                                        <TextInput label="Search transactions" isLabelHidden type="search" startIcon="search"
                                            placeholder="Search merchant or account" hasClear value={search} onChange={reset(setSearch)} />
                                    </div>
                                    <Selector label="Account" isLabelHidden width={220} value={accountId} onChange={value => reset(setAccountId)(value ?? '')}
                                        options={[{ value: '', label: 'All accounts' }, ...accounts.map(account => ({
                                            value: account.accountId, label: account.name + (account.subtype ? ` · ${account.subtype}` : '') }))]} />
                                    <Selector label="Category" isLabelHidden width={200} value={category} onChange={value => reset(setCategory)(value ?? '')}
                                        options={[{ value: '', label: 'All categories' }, ...categories.map(value => ({ value, label: categoryLabels[value] }))]} />
                                    <SegmentedControl label="Status" value={status} onChange={reset(setStatus)}>
                                        <SegmentedControlItem value="all" label="All" />
                                        <SegmentedControlItem value="posted" label="Posted" />
                                        <SegmentedControlItem value="pending" label="Pending" />
                                    </SegmentedControl>
                                </HStack>
                            )}

                            {transactions.length === 0 ? (
                                <EmptyState headingLevel={2} title={accounts.length === 0 ? 'Connect your first bank' : 'No transactions yet'}
                                    description={accounts.length === 0
                                        ? 'Link a bank account to see your transactions here.'
                                        : 'Your accounts are linked. They will appear here once your bank syncs.'}
                                    actions={<Button label={accounts.length === 0 ? 'Connect a bank' : 'View accounts'} variant="primary" href="/accounts" />} />
                            ) : filtered.length === 0 ? (
                                <EmptyState headingLevel={2} title="No matching transactions" description="Try another search or change your filters."
                                    actions={<Button label="Clear filters" onClick={clearFilters} />} />
                            ) : (
                                <>
                                    <HStack gap={2} paddingInline={3} paddingBlock={1} align="center" justify="between">
                                        <Text type="supporting" color="secondary">
                                            {filtered.length.toLocaleString()} {filtered.length === 1 ? 'transaction' : 'transactions'}
                                            {hasFilters ? ` of ${transactions.length.toLocaleString()} total` : ''}
                                        </Text>
                                        {hasFilters && <Button size="sm" variant="ghost" label="Clear filters" onClick={clearFilters} />}
                                    </HStack>
                                    <Table data={visibleTransactions as unknown as Record<string, unknown>[]} idKey="id" hasHover
                                        columns={columns as never} />
                                    {filtered.length > PAGE_SIZE && <HStack padding={2} justify="center">
                                        <Pagination page={currentPage} onChange={setPage} totalItems={filtered.length} pageSize={PAGE_SIZE} />
                                    </HStack>}
                                </>
                            )}
                        </VStack>
                    </section>
                </Card>
            )}
            <AutoRefreshPrompt onRefresh={reloadTransactions} />
        </Page>
    );
}
