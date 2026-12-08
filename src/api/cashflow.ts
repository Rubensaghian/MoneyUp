import type { TransactionCategory } from './categories';
import { getJson } from './client';

export type CashFlowMonth = { month: string; moneyIn: number; moneyOut: number };

export type CashFlow = {
  currencyCode: string;
  months: CashFlowMonth[];
  spendingByCategory: { category: TransactionCategory; amount: number }[];
};

export function getCashFlow(signal?: AbortSignal): Promise<CashFlow[]> {
  return getJson<CashFlow[]>('/api/cashflow', signal);
}

export type CashFlowItem = {
  id: string;
  accountName: string;
  merchantName: string | null;
  date: string;
  amount: number;
  category: TransactionCategory;
};

export type CashFlowMonthDetail = { month: string; currencyCode: string; moneyIn: CashFlowItem[]; moneyOut: CashFlowItem[] };

export function getCashFlowMonth(month: string, currency: string, signal?: AbortSignal): Promise<CashFlowMonthDetail> {
  return getJson<CashFlowMonthDetail>(`/api/cashflow/${month}?currency=${encodeURIComponent(currency)}`, signal);
}
