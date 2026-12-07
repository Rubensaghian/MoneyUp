import type { TransactionCategory } from './categories';
import { getJson, putJson } from './client';

export type Transaction = {
  id: string;
  amount: number;
  currencyCode: string | null;
  merchantName: string | null;
  date: string;
  pending: boolean;
  category: TransactionCategory;
  categoryOverridden: boolean;
};

export type AccountTransactions = {
  accountId: string;
  name: string;
  subtype: string | null;
  transactions: Transaction[];
};

export function getTransactions(signal?: AbortSignal): Promise<AccountTransactions[]> {
  return getJson<AccountTransactions[]>('/api/transactions', signal);
}

// A null category clears the user's choice and goes back to Plaid's.
export function setTransactionCategory(id: string, category: TransactionCategory | null): Promise<Transaction> {
  return putJson<Transaction>(`/api/transactions/${id}/category`, { category });
}
