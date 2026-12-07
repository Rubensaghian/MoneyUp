import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getAccounts } from '../api/accounts';
import type { BankAccount } from '../api/accounts';
import { getBudgets } from '../api/budgets';
import type { Budget } from '../api/budgets';
import { categoryLabels } from '../api/categories';
import type { TransactionCategory } from '../api/categories';
import { getTransactions } from '../api/transactions';
import { formatDate, formatMoney } from '../utils/format';

type Recent = { id: string; merchant: string; account: string; date: string; amount: number; currency: string | null; category: TransactionCategory };

// Plaid reports owed balances on credit/loan accounts as positive numbers.
const isLiability = (a: BankAccount) => a.type === 'credit' || a.type === 'loan';

function SectionLink({ to, children }: { to: string; children: string }) {
    return <RouterLink to={to}><Text type="supporting" color="accent">{children}</Text></RouterLink>;
}

export default function MainPage() {
    const [accounts, setAccounts] = useState<BankAccount[] | null>(null);
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [recent, setRecent] = useState<Recent[]>([]);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        Promise.all([getAccounts(signal), getBudgets(signal), getTransactions(signal)])
            .then(([connections, budgetList, byAccount]) => {
                if (signal.aborted) return;
                setAccounts(connections.flatMap(c => c.accounts));
                setBudgets(budgetList);
                setRecent(byAccount
                    .flatMap(a => a.transactions.map(t => ({
                        id: t.id, merchant: t.merchantName ?? 'Transaction', account: a.name,
                        date: t.date, amount: t.amount, currency: t.currencyCode, category: t.category,
                    })))
                    .sort((x, y) => y.date.localeCompare(x.date))
                    .slice(0, 8));
            })
            .catch(e => {
                if (!signal.aborted) setError(e instanceof Error ? e.message : 'Could not load your overview.');
            });
        return () => controller.abort();
    }, []);

    const priced = (accounts ?? []).filter(a => a.currentBalance !== null);
    // shortcut: sums in the first account's currency only, add conversion if mixed currencies matter.
    const currency = priced[0]?.currencyCode ?? 'USD';
    const same = priced.filter(a => (a.currencyCode ?? currency) === currency);
    const assets = same.filter(a => !isLiability(a)).reduce((s, a) => s + a.currentBalance!, 0);
    const liabilities = same.filter(isLiability).reduce((s, a) => s + a.currentBalance!, 0);
    const topBudgets = [...budgets]
        .sort((a, b) => b.spent / b.amount - a.spent / a.amount)
        .slice(0, 4);

    return (
        <main style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 16px 48px' }}>
            <VStack gap={4}>
                <Heading level={1}>Home</Heading>
                {error && <Banner status="error" title={error} />}

                <Card padding={5}>
                    <VStack gap={3}>
                        <Text type="supporting" color="secondary">Net worth</Text>
                        {accounts === null && !error
                            ? <Skeleton width={240} height={48} />
                            : <Heading level={2} type="display-2">{formatMoney(assets - liabilities, currency)}</Heading>}
                        <HStack gap={6}>
                            <VStack gap={0.5}>
                                <Text type="supporting" color="secondary">Assets</Text>
                                <Text weight="semibold" hasTabularNumbers>{formatMoney(assets, currency)}</Text>
                            </VStack>
                            <VStack gap={0.5}>
                                <Text type="supporting" color="secondary">Liabilities</Text>
                                <Text weight="semibold" hasTabularNumbers>{formatMoney(liabilities, currency)}</Text>
                            </VStack>
                        </HStack>
                    </VStack>
                </Card>

                <Grid columns={{ minWidth: 340, repeat: 'fit' }} gap={4} align="start">
                    <VStack gap={2}>
                        <HStack justify="between">
                            <Heading level={2}>Accounts</Heading>
                            <SectionLink to="/accounts">Manage</SectionLink>
                        </HStack>
                        {accounts?.length === 0
                            ? <Card><VStack gap={1}>
                                <Text weight="semibold">No accounts connected</Text>
                                <SectionLink to="/accounts">Connect a bank</SectionLink>
                            </VStack></Card>
                            : <List hasDividers>
                                {(accounts ?? []).map(a => (
                                    <ListItem key={a.id} label={a.name}
                                        description={a.mask ? `•••• ${a.mask}` : undefined}
                                        endContent={a.currentBalance === null ? '—' : (
                                            <Text hasTabularNumbers>
                                                {isLiability(a) ? '-' : ''}{formatMoney(a.currentBalance, a.currencyCode)}
                                            </Text>)} />
                                ))}
                            </List>}
                    </VStack>

                    <VStack gap={2}>
                        <HStack justify="between">
                            <Heading level={2}>Recent activity</Heading>
                            <SectionLink to="/transactions">View all</SectionLink>
                        </HStack>
                        <List hasDividers>
                            {recent.map(t => (
                                <ListItem key={t.id} label={t.merchant} description={`${t.account} · ${categoryLabels[t.category]} · ${formatDate(t.date)}`}
                                    endContent={<Text hasTabularNumbers color={t.amount < 0 ? 'accent' : 'primary'}>
                                        {t.amount < 0 ? '+' : ''}{formatMoney(Math.abs(t.amount), t.currency)}
                                    </Text>} />
                            ))}
                        </List>
                    </VStack>
                </Grid>

                {topBudgets.length > 0 && (
                    <VStack gap={2}>
                        <HStack justify="between">
                            <Heading level={2}>Budgets</Heading>
                            <SectionLink to="/budget">View all</SectionLink>
                        </HStack>
                        <Grid columns={{ minWidth: 260, repeat: 'fit' }} gap={3}>
                            {topBudgets.map(b => (
                                <Card key={b.id}>
                                    <VStack gap={1.5}>
                                        <Text weight="semibold">{b.name}</Text>
                                        <ProgressBar label={`${b.name} spent`} isLabelHidden
                                            value={Math.min(b.spent, b.amount)} max={b.amount}
                                            variant={b.spent > b.amount ? 'error' : b.spent / b.amount > 0.8 ? 'warning' : 'accent'} />
                                        <Text type="supporting" color="secondary">
                                            {formatMoney(b.spent, b.currencyCode)} of {formatMoney(b.amount, b.currencyCode)}
                                        </Text>
                                    </VStack>
                                </Card>
                            ))}
                        </Grid>
                    </VStack>
                )}
            </VStack>
        </main>
    );
}
