import { useState } from 'react';
import type { FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { MultiSelector } from '@astryxdesign/core/MultiSelector';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import type { BankConnection } from '../api/accounts';
import { categories, categoryLabels } from '../api/categories';
import type { TransactionCategory } from '../api/categories';
import { createBudget, intervalLabels, updateBudget } from '../api/budgets';
import type { Budget, BudgetAccount, BudgetInterval } from '../api/budgets';

type Props = {
  budget: Budget | null;
  connections: BankConnection[];
  onClose: () => void;
  onSaved: (budget: Budget) => void;
};

export default function BudgetFormDialog({ budget, connections, onClose, onSaved }: Props) {
  const [name, setName] = useState(budget?.name ?? '');
  const [amount, setAmount] = useState(budget ? String(budget.amount) : '');
  const [interval, setInterval] = useState<BudgetInterval>(budget?.interval ?? 'MONTHLY');
  const [currency, setCurrency] = useState(budget?.currencyCode ?? 'USD');
  const [accountIds, setAccountIds] = useState(budget?.accounts.map(account => account.id) ?? []);
  const [selectedCategories, setSelectedCategories] = useState<TransactionCategory[]>(budget?.categories ?? []);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const available = new Map<string, BudgetAccount>();
  // Keep already-selected inactive accounts visible when editing an existing budget.
  budget?.accounts.forEach(account => available.set(account.id, account));
  // Manual accounts have no transactions to budget against.
  connections.filter(connection => !connection.manual).forEach(connection => connection.accounts.forEach(account => available.set(account.id, {
    id: account.id, name: account.name, mask: account.mask, currencyCode: account.currencyCode,
    institutionName: connection.institutionName, active: true,
  })));

  function toggleAccount(id: string) {
    setAccountIds(previous => previous.includes(id) ? previous.filter(accountId => accountId !== id) : [...previous, id]);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    const limit = Number(amount);
    if (!name.trim() || !Number.isFinite(limit) || limit <= 0 || accountIds.length === 0) {
      setError('Enter a name, a positive spending limit, and select at least one account.');
      return;
    }
    setError('');
    setIsSaving(true);
    const input = { name: name.trim(), amount: limit, interval, currencyCode: currency, accountIds, categories: selectedCategories };
    try {
      const saved = budget ? await updateBudget(budget.id, input) : await createBudget(input);
      onSaved(saved);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not save the budget.');
    } finally {
      setIsSaving(false);
    }
  }

  const close = () => { if (!isSaving) onClose(); };

  return (
    <Dialog isOpen onOpenChange={open => { if (!open) close(); }} purpose="form" width={520}>
      <form onSubmit={handleSubmit}>
        <Layout
          header={<DialogHeader title={budget ? 'Edit budget' : 'Create a budget'} onOpenChange={open => { if (!open) close(); }} />}
          content={<LayoutContent>
            <VStack gap={3}>
              {error && <Banner status="error" title={error} />}
              <TextInput label="Budget name" value={name} onChange={setName} isDisabled={isSaving} hasAutoFocus />
              <HStack gap={2} align="start">
                <TextInput label="Spending limit" inputMode="decimal" value={amount} onChange={setAmount} isDisabled={isSaving} width="100%" />
                <TextInput label="Currency" value={currency} isDisabled={isSaving} width={110}
                  onChange={value => { setCurrency(value.toUpperCase().slice(0, 3)); setAccountIds([]); }} />
              </HStack>
              <Selector label="Resets" value={interval} isDisabled={isSaving}
                options={Object.entries(intervalLabels).map(([value, label]) => ({ value, label }))}
                onChange={value => value && setInterval(value as BudgetInterval)} />
              <MultiSelector label="Categories" value={selectedCategories} isDisabled={isSaving}
                placeholder="All categories" triggerDisplay="labels" formatValue={items => items.map(item => item.label).join(', ')}
                description="Count only spending in these categories. Leave empty to count everything."
                options={categories.map(value => ({ value, label: categoryLabels[value] }))}
                onChange={value => setSelectedCategories(value as TransactionCategory[])} />
              <fieldset style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                <VStack gap={1.5}>
                  <VStack gap={0.5}>
                    <Text as="label" weight="semibold">Accounts in this budget</Text>
                    <Text type="supporting" color="secondary">Choose one or more accounts in {currency || 'the same currency'}.</Text>
                  </VStack>
                  {available.size === 0 && <Banner status="info" title="Connect a bank account before creating a budget." />}
                  {[...available.values()].map(account => (
                    <CheckboxInput key={account.id} label={`${account.name}${account.mask ? ` •••• ${account.mask}` : ''}`}
                      description={`${account.institutionName ?? 'Linked bank'} · ${account.currencyCode ?? 'Currency unavailable'}${account.active ? '' : ' · Inactive'}`}
                      value={accountIds.includes(account.id)} onChange={() => toggleAccount(account.id)}
                      isDisabled={isSaving || account.currencyCode !== currency || (!account.active && !budget?.accounts.some(a => a.id === account.id))} />
                  ))}
                </VStack>
              </fieldset>
            </VStack>
          </LayoutContent>}
          footer={<LayoutFooter hasDivider>
            <HStack gap={1} justify="end">
              <Button label="Cancel" variant="ghost" onClick={onClose} isDisabled={isSaving} />
              <Button label={budget ? 'Save changes' : 'Create budget'} type="submit" variant="primary"
                isLoading={isSaving} isDisabled={available.size === 0} />
            </HStack>
          </LayoutFooter>} />
      </form>
    </Dialog>
  );
}
