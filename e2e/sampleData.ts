// Fake but realistic API responses so every page has something to show in screenshots.
const account = { id: 'a1', name: 'Everyday Checking', officialName: null, mask: '0001', type: 'depository', subtype: 'checking', currentBalance: 2450.32, availableBalance: 2400, currencyCode: 'USD' }
const txn = (id: string, merchantName: string, amount: number, category: string, date: string) =>
  ({ id, amount, currencyCode: 'USD', merchantName, date, pending: false, category, categoryOverridden: false })
const txns = [
  txn('t1', 'Trader Joe\'s', 54.2, 'FOOD_AND_DRINK', '2026-12-03'),
  txn('t2', 'Shell', 38.75, 'TRANSPORTATION', '2026-12-02'),
  txn('t3', 'Payroll', -2100, 'INCOME', '2026-12-01'),
]
const budget = {
  id: 'b1', name: 'Monthly spending', interval: 'MONTHLY', amount: 1500, currencyCode: 'USD',
  periodStart: '2026-12-01', periodEnd: '2026-12-31', timeZone: 'America/Los_Angeles',
  spent: 920.5, remaining: 579.5, excludedTransactionCount: 0, isDefault: true, categories: [],
  accounts: [{ id: 'a1', name: 'Everyday Checking', institutionName: 'Sample Bank', mask: '0001', currencyCode: 'USD', active: true }],
}

export const sampleApi: Record<string, unknown> = {
  '/api/accounts': [{ id: 'c1', institutionName: 'Sample Bank', accountsLastFetchedAt: '2026-12-07T12:00:00Z', accounts: [account] }],
  '/api/transactions': [{ accountId: 'a1', name: 'Everyday Checking', subtype: 'checking', transactions: txns }],
  '/api/budgets': [budget],
  '/api/budgets/b1': { budget, transactions: txns.map(t => ({ ...t, accountId: 'a1', accountName: 'Everyday Checking', excluded: false, treatment: t.amount < 0 ? 'MONEY_IN' : 'COUNTED' })) },
  // Closed periods, newest first: Nov under budget, Oct over, Sep under.
  '/api/budgets/b1/history': [['2026-11-01', '2026-11-30', 1320], ['2026-10-01', '2026-10-31', 1610], ['2026-09-01', '2026-09-30', 980]]
    .map(([periodStart, periodEnd, spent]) => ({ periodStart, periodEnd, amount: 1500, spent, currencyCode: 'USD' })),
  // Daily totals, oldest first; the last one matches the account above (2450.32).
  '/api/networth/history': [['2026-11-07', 2000], ['2026-11-21', 2200], ['2026-12-01', 2300], ['2026-12-05', 2400], ['2026-12-07', 2450.32]]
    .map(([day, assets]) => ({ day, currencyCode: 'USD', assets, liabilities: 0 })),
  '/api/cashflow': [{
    currencyCode: 'USD',
    months: [['2026-10', 3000, 2400], ['2026-11', 3100, 2750], ['2026-12', 2100, 920]].map(([month, moneyIn, moneyOut]) => ({ month, moneyIn, moneyOut })),
    spendingByCategory: [{ category: 'FOOD_AND_DRINK', amount: 540 }, { category: 'TRANSPORTATION', amount: 210 }],
  }],
  // Matches the 2026-12 row above: in 2100, out 920.
  '/api/cashflow/2026-12': {
    month: '2026-12', currencyCode: 'USD',
    moneyIn: [{ id: 'm1', accountName: 'Everyday Checking', merchantName: 'Payroll', date: '2026-12-01', amount: 2100, category: 'INCOME' }],
    moneyOut: [
      { id: 'o1', accountName: 'Everyday Checking', merchantName: 'Trader Joe\'s', date: '2026-12-03', amount: 540, category: 'FOOD_AND_DRINK' },
      { id: 'o2', accountName: 'Everyday Checking', merchantName: 'Shell', date: '2026-12-02', amount: 210, category: 'TRANSPORTATION' },
      { id: 'o3', accountName: 'Everyday Checking', merchantName: 'City Power', date: '2026-12-05', amount: 170, category: 'RENT_AND_UTILITIES' },
    ],
  },
  '/api/profile': { username: 'tester', email: 'tester@example.com', hasPicture: false },
  '/api/profile/mfa': { enabled: false },
  '/api/settings/notifications': { notificationsEnabled: true, notificationFrequency: 'ONCE', alertThresholdPercent: 80 },
}
