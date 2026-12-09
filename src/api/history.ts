import { getJson } from './client';

// A closed budget period, frozen with the limit and spend it had when it closed.
export type BudgetPeriod = {
  periodStart: string;
  periodEnd: string;
  amount: number;
  spent: number;
  currencyCode: string;
};

// One day's totals; liabilities are what is owed on cards and loans, as a positive number.
export type NetWorthPoint = {
  day: string;
  currencyCode: string;
  assets: number;
  liabilities: number;
};

// Newest first.
export function getBudgetHistory(id: string, signal?: AbortSignal): Promise<BudgetPeriod[]> {
  return getJson<BudgetPeriod[]>(`/api/budgets/${id}/history`, signal);
}

// Oldest first.
export function getNetWorthHistory(signal?: AbortSignal): Promise<NetWorthPoint[]> {
  return getJson<NetWorthPoint[]>('/api/networth/history', signal);
}
