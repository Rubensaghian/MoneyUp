import { useState } from 'react';
import type { FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Selector } from '@astryxdesign/core/Selector';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { saveManualAccount } from '../api/accounts';
import type { BankAccount, ManualAccountInput } from '../api/accounts';

type Props = { account: BankAccount | null; onClose: () => void; onSaved: () => void };

// Plaid's type names, because Home's net worth subtracts credit and loan balances.
const types: { value: ManualAccountInput['type']; label: string }[] = [
  { value: 'depository', label: 'Checking or savings' },
  { value: 'credit', label: 'Credit card' },
  { value: 'loan', label: 'Loan' },
  { value: 'investment', label: 'Investment' },
  { value: 'other', label: 'Other' },
];

export default function ManualAccountDialog({ account, onClose, onSaved }: Props) {
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<ManualAccountInput['type']>(
    types.some(t => t.value === account?.type) ? account!.type as ManualAccountInput['type'] : 'depository');
  const [balance, setBalance] = useState(account?.currentBalance?.toString() ?? '');
  const [currency, setCurrency] = useState(account?.currencyCode ?? 'USD');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const owed = type === 'credit' || type === 'loan';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await saveManualAccount({ name: name.trim(), type, currentBalance: Number(balance), currencyCode: currency.toUpperCase() }, account?.id);
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the account.');
      setIsSaving(false);
    }
  }

  const close = () => { if (!isSaving) onClose(); };
  const balanceInvalid = balance === '' || !Number.isFinite(Number(balance)) || Number(balance) < 0;

  return (
    <Dialog isOpen purpose="form" onOpenChange={open => { if (!open) close(); }}>
      <form onSubmit={handleSubmit}>
        <Layout
          header={<DialogHeader title={account ? 'Edit account' : 'Add manual account'} onOpenChange={open => { if (!open) close(); }} />}
          content={<LayoutContent><VStack gap={2}>
            {error && <Banner status="error" title={error} />}
            <TextInput label="Account name" value={name} onChange={setName} hasAutoFocus />
            <Selector label="Type" value={type} options={types} onChange={value => value && setType(value as ManualAccountInput['type'])} />
            <TextInput label={owed ? 'Amount you owe' : 'Current balance'} inputMode="decimal" value={balance} onChange={setBalance}
              description={owed ? 'Enter a positive number; it is subtracted from your net worth.' : undefined} />
            <TextInput label="Currency" value={currency} width={110} onChange={value => setCurrency(value.toUpperCase().slice(0, 3))} />
          </VStack></LayoutContent>}
          footer={<LayoutFooter hasDivider><HStack gap={1} justify="end">
            <Button label="Cancel" variant="ghost" isDisabled={isSaving} onClick={onClose} />
            <Button label="Save" type="submit" variant="primary" isLoading={isSaving}
              isDisabled={!name.trim() || balanceInvalid || currency.length !== 3} />
          </HStack></LayoutFooter>} />
      </form>
    </Dialog>
  );
}
