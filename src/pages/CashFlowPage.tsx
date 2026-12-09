import { useEffect, useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Table, proportional } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { VStack } from '@astryxdesign/core/VStack';
import Page from '../components/Page';
import { categoryLabels } from '../api/categories';
import { getCashFlow, getCashFlowMonth } from '../api/cashflow';
import type { CashFlow, CashFlowItem, CashFlowMonthDetail } from '../api/cashflow';
import { formatDate, formatMoney, netTone, toneStyle } from '../utils/format';
import type { Tone } from '../utils/format';

function monthLabel(month: string, style: 'short' | 'long' = 'short'): string {
    return new Date(`${month}-01T00:00:00Z`).toLocaleDateString(undefined, { month: style, year: 'numeric', timeZone: 'UTC' });
}

export default function CashFlowPage() {
    const [data, setData] = useState<CashFlow[] | null>(null);
    const [error, setError] = useState('');
    const [currency, setCurrency] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getCashFlow(controller.signal)
            .then(result => { if (!controller.signal.aborted) setData(result); })
            .catch(e => {
                if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load your cash flow.');
            });
        return () => controller.abort();
    }, []);

    const selected = data?.find(c => c.currencyCode === currency) ?? data?.[0];
    return (
        <Page title="Cash flow" subtitle="Money in and out of your accounts each month. Transfers between your accounts are left out.">
            {error && <Banner status="error" title={error} />}
            {!data && !error && <Card padding={6}><Skeleton height={240} /></Card>}
            {data && !selected && <Card padding={6}>
                <EmptyState title="No cash flow yet" description="Link a bank or add transactions to see money in and out." headingLevel={2} />
            </Card>}
            {data && selected && <CashFlowView flow={selected}
                currencies={data.length > 1 ? data.map(c => c.currencyCode) : []} onCurrency={setCurrency} />}
        </Page>
    );
}

function CashFlowView({ flow, currencies, onCurrency }: { flow: CashFlow; currencies: string[]; onCurrency: (c: string) => void }) {
    const { currencyCode: code, months } = flow;
    const [openMonth, setOpenMonth] = useState<string | null>(null);
    const all = months.map(m => ({ ...m, net: m.moneyIn - m.moneyOut }));
    // Start at the first month with activity so we never show history that did not exist; the current month always stays.
    const firstActive = all.findIndex(m => m.moneyIn || m.moneyOut);
    const rows = all.slice(firstActive < 0 ? -1 : firstActive);
    // Skip the current month (still going): it would pull the average down.
    const completed = rows.slice(0, -1);
    const average = completed.length ? completed.reduce((sum, m) => sum + m.net, 0) / completed.length : 0;
    const current = rows[rows.length - 1];
    const max = Math.max(1, ...rows.flatMap(m => [m.moneyIn, m.moneyOut]));
    const totalOut = flow.spendingByCategory.reduce((sum, c) => sum + c.amount, 0);
    // Whole units: cents add noise in a monthly overview and make the table wrap on phones.
    const money = (value: number) => {
        try {
            return new Intl.NumberFormat(undefined, { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(value);
        } catch {
            return formatMoney(value, code); // unofficial currency codes are not supported by Intl
        }
    };
    const signed = (value: number) => (value > 0 ? '+' : '') + money(value);

    const columns = [
        { key: 'month', header: 'Month', renderCell: (m: typeof rows[number]) =>
            <VStack gap={0} align="start">
                {/* A plain button: the design-system Button truncates the label in this narrow column. */}
                <button type="button" onClick={() => setOpenMonth(m.month)} aria-label={`See transactions for ${monthLabel(m.month, 'long')}`}
                    style={{ all: 'unset', cursor: 'pointer', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3 }}>
                    {monthLabel(m.month)}
                </button>
                {m === current && <Text type="supporting" color="secondary">so far</Text>}
            </VStack> },
        { key: 'in', header: 'Money in', align: 'end' as const, renderCell: (m: typeof rows[number]) => <Text hasTabularNumbers style={toneStyle('success')}>{money(m.moneyIn)}</Text> },
        { key: 'out', header: 'Money out', align: 'end' as const, renderCell: (m: typeof rows[number]) => <Text hasTabularNumbers>{money(m.moneyOut)}</Text> },
        { key: 'net', header: 'Net', align: 'end' as const, renderCell: (m: typeof rows[number]) =>
            <Text weight="semibold" hasTabularNumbers style={toneStyle(netTone(m.net))}>{signed(m.net)}</Text> },
    ];

    return (
        <VStack gap={4}>
            <HStack gap={4} wrap="wrap" align="end">
                <Card padding={4}><VStack gap={0.5}>
                    <Text color="secondary">Average net, past {completed.length} full months</Text>
                    <Heading level={2} style={toneStyle(netTone(average))}>{signed(average)}</Heading>
                </VStack></Card>
                <Card padding={4}><VStack gap={0.5}>
                    <Text color="secondary">{monthLabel(current.month, 'long')} so far</Text>
                    <Heading level={2} style={toneStyle(netTone(current.net))}>{signed(current.net)}</Heading>
                </VStack></Card>
                {currencies.length > 0 && <Selector label="Currency" width={140} value={code}
                    onChange={v => v && onCurrency(v)} options={currencies.map(c => ({ value: c, label: c }))} />}
            </HStack>

            <Card padding={4}><VStack gap={2}>
                <Heading level={2}>Month by month</Heading>
                {/* Decorative and mouse-only: the table below has the same numbers and a keyboard-reachable button per month. */}
                <div aria-hidden="true" style={{ display: 'flex', gap: 6, alignItems: 'flex-end', height: 180 }}>
                    {rows.map(m => (
                        <div key={m.month} onClick={() => setOpenMonth(m.month)}
                            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end',
                                cursor: 'pointer', borderRadius: 6, background: m.month === openMonth ? 'rgba(128, 128, 128, 0.15)' : undefined }}>
                            <div style={{ display: 'flex', gap: 2, alignItems: 'flex-end', width: '100%', height: '100%' }}>
                                <div title={`In ${money(m.moneyIn)}`} style={{ flex: 1, height: `${(m.moneyIn / max) * 100}%`, background: 'var(--green-9, #2e9e5b)', borderRadius: '3px 3px 0 0' }} />
                                <div title={`Out ${money(m.moneyOut)}`} style={{ flex: 1, height: `${(m.moneyOut / max) * 100}%`, background: 'var(--gray-8, #8a8f98)', borderRadius: '3px 3px 0 0' }} />
                            </div>
                            <Text type="supporting" color="secondary">{new Date(`${m.month}-01T00:00:00Z`).toLocaleDateString(undefined, { month: 'narrow', timeZone: 'UTC' })}</Text>
                        </div>
                    ))}
                </div>
                <HStack gap={3}>
                    <Text type="supporting"><span style={{ color: 'var(--green-9, #2e9e5b)' }}>■</span> Money in</Text>
                    <Text type="supporting"><span style={{ color: 'var(--gray-8, #8a8f98)' }}>■</span> Money out</Text>
                </HStack>
                <Table data={[...rows].reverse() as unknown as Record<string, unknown>[]} idKey="month" hasHover columns={columns as never} />
            </VStack></Card>

            {openMonth && <MonthDetail key={`${code}-${openMonth}`} month={openMonth} currency={code} money={money}
                onClose={() => setOpenMonth(null)} />}

            {flow.spendingByCategory.length > 0 && <Card padding={4}><VStack gap={2}>
                <Heading level={2}>Where money went</Heading>
                {flow.spendingByCategory.map(c => (
                    <VStack key={c.category} gap={0.5}>
                        <HStack justify="between">
                            <Text>{categoryLabels[c.category]}</Text>
                            <Text hasTabularNumbers>{money(c.amount)} · {Math.round((c.amount / totalOut) * 100)}%</Text>
                        </HStack>
                        <div aria-hidden="true" style={{ height: 6, borderRadius: 3, background: 'rgba(128, 128, 128, 0.25)' }}>
                            <div style={{ width: `${(c.amount / totalOut) * 100}%`, height: '100%', borderRadius: 3, background: 'var(--gray-8, #8a8f98)' }} />
                        </div>
                    </VStack>
                ))}
            </VStack></Card>}
        </VStack>
    );
}

function MonthDetail({ month, currency, money, onClose }: { month: string; currency: string; money: (v: number) => string; onClose: () => void }) {
    const [detail, setDetail] = useState<CashFlowMonthDetail | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getCashFlowMonth(month, currency, controller.signal)
            .then(result => { if (!controller.signal.aborted) setDetail(result); })
            .catch(e => {
                if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load this month.');
            });
        return () => controller.abort();
    }, [month, currency]);

    // Money in is green; money out stays neutral because ordinary spending is not a bad thing.
    const columns = (amountTone: Tone) => [
        { key: 'date', header: 'Date', renderCell: (t: CashFlowItem) => <Text>{formatDate(t.date)}</Text> },
        { key: 'merchant', header: 'Merchant', renderCell: (t: CashFlowItem) =>
            <VStack gap={0}><Text>{t.merchantName ?? 'Bank transaction'}</Text>
                <Text type="supporting" color="secondary">{categoryLabels[t.category]} · {t.accountName}</Text></VStack> },
        { key: 'amount', header: 'Amount', align: 'end' as const, width: proportional(1, { minWidth: 90 }), renderCell: (t: CashFlowItem) =>
            <Text hasTabularNumbers style={toneStyle(amountTone)}>{formatMoney(t.amount, currency)}</Text> },
    ];
    const section = (title: string, items: CashFlowItem[], amountTone: Tone) => (
        <VStack gap={1}>
            <HStack justify="between">
                <Heading level={3}>{title}</Heading>
                <Text weight="semibold" hasTabularNumbers style={toneStyle(amountTone)}>{money(items.reduce((sum, t) => sum + t.amount, 0))}</Text>
            </HStack>
            {items.length === 0 ? <Text color="secondary">None this month.</Text>
                // Newest first; the id breaks ties so rows from the same day don't shuffle between loads.
                : <Table data={[...items].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)) as unknown as Record<string, unknown>[]}
                    idKey="id" hasHover density="compact" columns={columns(amountTone) as never} />}
        </VStack>
    );

    return (
        <div ref={el => el?.scrollIntoView({ block: 'nearest' })}><Card padding={4}><VStack gap={3}>
            <HStack justify="between" align="center">
                <Heading level={2}>{monthLabel(month, 'long')}</Heading>
                <Button label="Close" size="sm" onClick={onClose} />
            </HStack>
            {error && <Banner status="error" title={error} />}
            {!detail && !error && <Skeleton height={160} />}
            {detail && <>{section('Money in', detail.moneyIn, 'success')}{section('Money out', detail.moneyOut, 'neutral')}</>}
        </VStack></Card></div>
    );
}
