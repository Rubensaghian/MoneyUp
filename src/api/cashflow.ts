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
