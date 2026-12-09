import { deleteJson, getJson, postJson, putJson } from './client';

export type ManualAccountInput = {
  name: string;
  type: 'depository' | 'credit' | 'loan' | 'investment' | 'other';
  currentBalance: number;
  currencyCode: string;
};

export const saveManualAccount = (input: ManualAccountInput, id?: string) =>
  id ? putJson<void>(`/api/manual-accounts/${id}`, input) : postJson<void>('/api/manual-accounts', input);
export const deleteManualAccount = (id: string) => deleteJson(`/api/manual-accounts/${id}`);
export const removeConnection = (id: string) => deleteJson(`/api/connections/${id}`);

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
  // Optional: the frontend can deploy before the backend sends it. A data: URI.
  institutionLogo?: string | null;
  // The backend's one "Manual accounts" group: no bank to reconnect or sync.
  manual?: boolean;
  // Optional: the frontend can deploy before the backend sends these.
  errorCode?: string | null;
  transactionsSyncedAt?: string | null;
  transactionsFailedAt?: string | null;
  accounts: BankAccount[];
};

export function getAccounts(signal?: AbortSignal): Promise<BankConnection[]> {
  return getJson<BankConnection[]>('/api/accounts', signal);
}
