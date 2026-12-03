import { getJson } from './client';

export type ConnectionSetupResponse = {
  connection_id: string;
  initialized: boolean;
};

export type BankAccount = {
  id: string;
  name: string;
  officialName: string | null;
  mask: string | null;
  type: string | null;
  subtype: string | null;
  currentBalance: number | null;
  availableBalance: number | null;
  currencyCode: string | null;
};

export type BankConnection = {
  id: string;
  institutionName: string | null;
  accountsLastFetchedAt: string | null;
  // Optional: the frontend can deploy before the backend sends these.
  errorCode?: string | null;
  transactionsSyncedAt?: string | null;
  transactionsFailedAt?: string | null;
  accounts: BankAccount[];
};

export function getAccounts(signal?: AbortSignal): Promise<BankConnection[]> {
  return getJson<BankConnection[]>('/api/accounts', signal);
}
