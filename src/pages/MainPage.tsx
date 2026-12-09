import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { List, ListItem } from '@astryxdesign/core/List';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import { getAccounts } from '../api/accounts';
import type { BankAccount } from '../api/accounts';
import { getBudgets } from '../api/budgets';
import type { Budget } from '../api/budgets';
import { categoryLabels } from '../api/categories';
import type { TransactionCategory } from '../api/categories';
import { getNetWorthHistory } from '../api/history';
import type { NetWorthPoint } from '../api/history';
import { getTransactions } from '../api/transactions';
import TrendChart from '../components/TrendChart';
import { pace } from '../utils/budgetPace';
import { formatDate, formatMoney, netTone, toneStyle } from '../utils/format';

type Recent = { id: string; merchant: string; account: string; date: string; amount: number; currency: string | null; category: TransactionCategory };

const RANGES = { '1M': 30, '3M': 90, '1Y': 365 };

// Plaid reports owed balances on credit/loan accounts as positive numbers.
const isLiability = (a: BankAccount) => a.type === 'credit' || a.type === 'loan';

function SectionLink({ to, children }: { to: string; children: string }) {
    return <RouterLink to={to}><Text type="supporting" color="accent">{children}</Text></RouterLink>;
}

export default function MainPage() {
    const [accounts, setAccounts] = useState<BankAccount[] | null>(null);
    const [budgets, setBudgets] = useState<Budget[] | null>(null);
    const [recent, setRecent] = useState<Recent[] | null>(null);
    const [netWorth, setNetWorth] = useState<NetWorthPoint[] | null>(null);
    const [range, setRange] = useState<keyof typeof RANGES>('3M');
    // One error per section, so a single failing endpoint no longer blanks the page.
    const [errors, setErrors] = useState<{ accounts?: string; budgets?: string; recent?: string }>({});
    const [reloadVersion, setReloadVersion] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        const { signal } = controller;
        const message = (r: PromiseRejectedResult, fallback: string) => r.reason instanceof Error ? r.reason.message : fallback;
        Promise.allSettled([getAccounts(signal), getBudgets(signal), getTransactions(signal), getNetWorthHistory(signal)])
            .then(([a, b, t, h]) => {
                if (signal.aborted) return;
                const next: typeof errors = {};
                // The trend is a bonus: if it fails there is no banner, the card just shows today's number.
                setNetWorth(h.status === 'fulfilled' ? h.value : null);
                if (a.status === 'fulfilled') setAccounts(a.value.flatMap(c => c.accounts)); else next.accounts = message(a, 'Could not load your accounts.');
                if (b.status === 'fulfilled') setBudgets(b.value); else next.budgets = message(b, 'Could not load your budgets.');
                if (t.status === 'fulfilled') {
                    setRecent(t.value
                        .flatMap(acc => acc.transactions.map(tx => ({
                            id: tx.id, merchant: tx.merchantName ?? 'Transaction', account: acc.name,
                            date: tx.date, amount: tx.amount, currency: tx.currencyCode, category: tx.category,
                        })))
                        .sort((x, y) => y.date.localeCompare(x.date))
                        .slice(0, 8));
                } else next.recent = message(t, 'Could not load your recent activity.');
                setErrors(next);
            });
        return () => controller.abort();
    }, [reloadVersion]);

    const retry = (key: keyof typeof errors) => (
        <Button size="sm" label="Retry" onClick={() => { setErrors(e => ({ ...e, [key]: undefined })); setReloadVersion(v => v + 1); }} />);

    const priced = (accounts ?? []).filter(a => a.currentBalance !== null);
    // shortcut: sums in the first account's currency only, add conversion if mixed currencies matter.
    const currency = priced[0]?.currencyCode ?? 'USD';
    const same = priced.filter(a => (a.currencyCode ?? currency) === currency);
    const assets = same.filter(a => !isLiability(a)).reduce((s, a) => s + a.currentBalance!, 0);
    const liabilities = same.filter(isLiability).reduce((s, a) => s + a.currentBalance!, 0);
    const netNow = assets - liabilities;
    const points = (netWorth ?? []).filter(p => p.currencyCode === currency);
    const netOf = (p: NetWorthPoint) => p.assets - p.liabilities;
    // The change is measured from the first day shown, so the number and the chart always agree.
    const cutoff = new Date(Date.now() - RANGES[range] * 86_400_000).toISOString().slice(0, 10);
    const visible = points.filter(p => p.day >= cutoff);
    const change = visible.length >= 2 ? netNow - netOf(visible[0]) : null;
    const topBudgets = [...(budgets ?? [])]
        .sort((a, b) => b.spent / b.amount - a.spent / a.amount)
        .slice(0, 4);
    const attention = topBudgets.filter(b => b.spent / b.amount > 0.8);
    const steps = accounts && budgets && recent ? [
        { label: 'Connect a bank', description: 'Link an account to pull in balances and transactions.', done: accounts.length > 0, to: '/accounts' },
        { label: 'Set a budget', description: 'Pick a monthly limit and track what is left.', done: budgets.length > 0, to: '/budget' },
        { label: 'Review your transactions', description: 'Check categories so budgets stay accurate.', done: recent.length > 0, to: '/transactions' },
    ] : [];

    return (
        <main style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 16px 48px' }}>
            <VStack gap={4}>
                <Heading level={1}>Home</Heading>
                {attention.map(b => (
                    <Banner key={b.id} status={b.spent > b.amount ? 'error' : 'warning'}
                        title={b.spent > b.amount
                            ? `${b.name} is over budget by ${formatMoney(b.spent - b.amount, b.currencyCode)}`
                            : `${b.name} is at ${Math.round(b.spent / b.amount * 100)}% — ${formatMoney(b.remaining, b.currencyCode)} left`}
                        endContent={<Button size="sm" label="View budget" href="/budget" />} />
                ))}

                {steps.some(x => !x.done) && (
                    <Card padding={4}>
                        <VStack gap={2}>
                            <Heading level={2}>Get started</Heading>
                            <List hasDividers>
                                {steps.map(x => (
                                    <ListItem key={x.label} label={x.label} description={x.description}
                                        endContent={x.done
                                            ? <Badge variant="success" label="Done" />
                                            : <Button size="sm" label="Start" href={x.to} />} />
                                ))}
                            </List>
                        </VStack>
                    </Card>
                )}

                <Card padding={5}>
                    <VStack gap={3}>
                        <Text type="supporting" color="secondary">Net worth</Text>
                        {errors.accounts
                            ? <Banner status="error" title={errors.accounts} endContent={retry('accounts')} />
                            : accounts === null
                                ? <Skeleton width={240} height={48} />
                                : <Heading level={2} type="display-2">{formatMoney(netNow, currency)}</Heading>}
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
                        {accounts && accounts.length > 0 && netWorth !== null && (points.length < 2
                            ? <Text type="supporting" color="secondary">Tracking started. Your net worth trend appears as daily history builds.</Text>
                            : <VStack gap={2}>
                                <HStack gap={2} wrap="wrap" align="center" justify="between">
                                    {change === null
                                        ? <Text type="supporting" color="secondary">Not enough history in this range yet.</Text>
                                        : <Text weight="semibold" hasTabularNumbers style={toneStyle(netTone(change))}>
                                            {change > 0 ? '+' : change < 0 ? '−' : ''}{formatMoney(Math.abs(change), currency)} since {formatDate(visible[0].day)}
                                        </Text>}
                                    <SegmentedControl label="Net worth range" value={range} onChange={value => setRange(value as keyof typeof RANGES)}>
                                        {Object.keys(RANGES).map(key => <SegmentedControlItem key={key} value={key} label={key} />)}
                                    </SegmentedControl>
                                </HStack>
                                {/* key: the chart remembers the hovered day by position, which no longer exists after the range changes. */}
                                {change !== null && <TrendChart key={range} points={visible.map(p => ({ at: Date.parse(p.day), value: netOf(p) }))}
                                    label={`Net worth since ${formatDate(visible[0].day)}`}
                                    color={change > 0 ? 'var(--color-text-success)' : change < 0 ? 'var(--color-text-error)' : 'currentColor'}
                                    formatValue={value => formatMoney(value, currency)} formatAt={at => formatDate(new Date(at).toISOString().slice(0, 10))} />}
                                {/* History stores totals, so linking or removing an account moves the number without any spending. */}
                                {change !== null && <Text type="supporting" color="secondary">Adding or removing an account changes this.</Text>}
                            </VStack>)}
                    </VStack>
                </Card>

                {errors.budgets && <Banner status="error" title={errors.budgets} endContent={retry('budgets')} />}
                {topBudgets.length > 0 && (
                    <VStack gap={2}>
                        <HStack justify="between">
                            <Heading level={2}>Budgets</Heading>
                            <SectionLink to="/budget">View all</SectionLink>
                        </HStack>
                        <Grid columns={{ minWidth: 260, repeat: 'fit' }} gap={3}>
                            {topBudgets.map(b => (
                                <RouterLink key={b.id} to={`/budget?id=${b.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                                <Card>
                                    <VStack gap={1.5}>
                                        <HStack justify="between" align="center">
                                            <Text weight="semibold">{b.name}</Text>
                                            {(() => { const p = pace(b); return <Badge variant={p.variant} label={p.label} />; })()}
                                        </HStack>
                                        <ProgressBar label={`${b.name} spent`} isLabelHidden
                                            value={Math.min(b.spent, b.amount)} max={b.amount}
                                            variant={b.spent > b.amount ? 'error' : b.spent / b.amount > 0.8 ? 'warning' : 'accent'} />
                                        <Text type="supporting" color="secondary">
                                            {formatMoney(b.spent, b.currencyCode)} of {formatMoney(b.amount, b.currencyCode)} · {formatMoney(Math.max(b.remaining, 0), b.currencyCode)} left
                                        </Text>
                                    </VStack>
                                </Card>
                                </RouterLink>
                            ))}
                        </Grid>
                    </VStack>
                )}

                <Grid columns={{ minWidth: 340, repeat: 'fit' }} gap={4} align="start">
                    <VStack gap={2}>
                        <HStack justify="between">
                            <Heading level={2}>Accounts</Heading>
                            <SectionLink to="/accounts">Manage</SectionLink>
                        </HStack>
                        {errors.accounts
                            ? <Banner status="error" title={errors.accounts} endContent={retry('accounts')} />
                            : accounts?.length === 0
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
                        {errors.recent
                            ? <Banner status="error" title={errors.recent} endContent={retry('recent')} />
                            : recent?.length === 0
                            ? <Card><VStack gap={1}>
                                <Text weight="semibold">No transactions yet</Text>
                                <Text type="supporting" color="secondary">They appear here once your bank syncs.</Text>
                            </VStack></Card>
                            : <List hasDividers>
                            {(recent ?? []).map(t => (
                                <ListItem key={t.id} label={t.merchant} description={`${t.account} · ${categoryLabels[t.category]} · ${formatDate(t.date)}`}
                                    endContent={<Text hasTabularNumbers style={toneStyle(t.amount < 0 ? 'success' : 'neutral')}>
                                        {t.amount < 0 ? '+' : ''}{formatMoney(Math.abs(t.amount), t.currency)}
                                    </Text>} />
                            ))}
                        </List>}
                    </VStack>
                </Grid>
            </VStack>
        </main>
    );
}
