import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Selector } from '@astryxdesign/core/Selector';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { VStack } from '@astryxdesign/core/VStack';
import Page from '../components/Page';
import { getAccounts } from '../api/accounts';
import type { BankConnection } from '../api/accounts';
import { deleteBudget, getBudgets, setDefaultBudget } from '../api/budgets';
import type { Budget } from '../api/budgets';
import AutoRefreshPrompt from '../components/AutoRefreshPrompt';
import BudgetDetailPanel from '../components/BudgetDetailPanel';
import BudgetFormDialog from '../components/BudgetFormDialog';

export default function BudgetPage() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [connections, setConnections] = useState<BankConnection[]>([]);
  const [params] = useSearchParams();
  // ?id= comes from the Home budget cards; the load effect falls back to the default if it is unknown.
  const [selectedId, setSelectedId] = useState<string | null>(() => params.get('id'));
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);
  const [detailVersion, setDetailVersion] = useState(0);
  const [editing, setEditing] = useState<Budget | 'create' | null>(null);
  const [deleting, setDeleting] = useState<Budget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmingDefault, setConfirmingDefault] = useState<Budget | null>(null);
  const [isChangingTransaction, setIsChangingTransaction] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([getBudgets(controller.signal), getAccounts(controller.signal)])
      .then(([savedBudgets, savedConnections]) => {
        if (controller.signal.aborted) return;
        setBudgets(savedBudgets);
        setConnections(savedConnections);
        setSelectedId(previous => savedBudgets.some(budget => budget.id === previous) ? previous : (savedBudgets.find(budget => budget.isDefault) ?? savedBudgets[0])?.id ?? null);
      })
      .catch(error => {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Could not load budgets.');
      })
      .finally(() => { if (!controller.signal.aborted) setIsLoading(false); });
    return () => controller.abort();
  }, [reloadVersion]);

  const updateSummary = useCallback((updated: Budget) => {
    setBudgets(previous => previous.map(budget => budget.id === updated.id ? updated : budget));
  }, []);

  function reloadBudgets() {
    setError('');
    setIsLoading(true);
    setReloadVersion(previous => previous + 1);
  }

  function handleSaved(saved: Budget) {
    setBudgets(previous => [...previous.filter(budget => budget.id !== saved.id), saved]
      .sort((first, second) => first.name.localeCompare(second.name)));
    setSelectedId(saved.id);
    setDetailVersion(previous => previous + 1);
    setNotice(`${saved.name} ${editing === 'create' ? 'created' : 'saved'}.`);
    setEditing(null);
    setError('');
  }

  async function handleDelete() {
    if (!deleting || isDeleting) return;
    setIsDeleting(true);
    setNotice('');
    setError('');
    try {
      await deleteBudget(deleting.id);
      const remaining = budgets.filter(budget => budget.id !== deleting.id);
      setBudgets(remaining);
      setSelectedId(previous => previous === deleting.id ? remaining[0]?.id ?? null : previous);
      setNotice(`${deleting.name} deleted.`);
      setDeleting(null);
      if (deleting.isDefault) reloadBudgets(); // the server promotes another budget
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not delete the budget.');
      setDeleting(null);
    } finally {
      setIsDeleting(false);
    }
  }

  async function makeDefault(budget: Budget) {
    setConfirmingDefault(null);
    setError('');
    setNotice('');
    try {
      const saved = await setDefaultBudget(budget.id);
      setBudgets(previous => previous.map(item => ({ ...item, isDefault: item.id === saved.id })));
      setNotice(`${saved.name} is now your default budget.`);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not set the default budget.');
    }
  }

  const currentDefault = budgets.find(budget => budget.isDefault);
  const selected = budgets.find(budget => budget.id === selectedId);
  const hasAccounts = connections.some(connection => connection.accounts.length > 0);
  const busy = isLoading || isDeleting || isChangingTransaction;

  return (
    <Page title="Budgets" subtitle="Set a limit and choose which accounts count toward it."
      actions={<HStack gap={1}>
        <Button label="Notification settings" href="/settings" tooltip="Choose when budget alert emails are sent" />
        <Button label="Create budget" variant="primary" isDisabled={busy || !hasAccounts} onClick={() => setEditing('create')} />
      </HStack>}>
      {error && <Banner status="error" title={error}
        endContent={<Button label="Retry" size="sm" isDisabled={busy} onClick={reloadBudgets} />} />}
      {notice && <Banner status="success" title={notice} isDismissable onDismiss={() => setNotice('')} />}
      {isLoading && budgets.length === 0 && <div role="status" aria-label="Loading your budgets"><Skeleton width="100%" height={240} /></div>}
      {!isLoading && !error && budgets.length === 0 && (
        <Card padding={6}>
          <EmptyState headingLevel={2} title="Your first budget starts here"
            description={hasAccounts ? 'Choose a spending limit and the accounts you want to include.' : 'Connect a bank account, then create a budget for its posted transactions.'}
            actions={hasAccounts ? <Button label="Create a budget" variant="primary" onClick={() => setEditing('create')} />
              : <Button label="Connect a bank" variant="primary" href="/accounts" />} />
        </Card>
      )}
      {selected && (
        <VStack gap={3}>
          <HStack gap={2} align="end" wrap="wrap">
            <Selector label="Budget" value={selected.id} isDisabled={busy} width={320}
              options={budgets.map(budget => ({ value: budget.id, label: budget.name + (budget.isDefault ? ' (default)' : '') }))}
              onChange={value => value && setSelectedId(value)} />
            <HStack gap={1} align="center" wrap="wrap">
              {selected.isDefault ? <Badge variant="success" label="Default" />
                : <Button label="Make default" isDisabled={busy} onClick={() => currentDefault ? setConfirmingDefault(selected) : void makeDefault(selected)} />}
              <Button label="Edit budget" isDisabled={busy} onClick={() => setEditing(selected)} />
              <Button label="Delete budget" variant="destructive" isDisabled={busy} onClick={() => setDeleting(selected)} />
            </HStack>
          </HStack>
          <BudgetDetailPanel key={`${selected.id}-${reloadVersion}-${detailVersion}`} budget={selected}
            onSummaryChange={updateSummary} onBusyChange={setIsChangingTransaction} />
        </VStack>
      )}
      {editing !== null && <BudgetFormDialog budget={editing === 'create' ? null : editing} connections={connections}
        onClose={() => setEditing(null)} onSaved={handleSaved} />}
      <AlertDialog isOpen={deleting !== null} onOpenChange={open => { if (!open && !isDeleting) setDeleting(null); }}
        title={`Delete ${deleting?.name ?? 'budget'}?`}
        description="This removes the budget and its hidden-transaction choices. Your bank accounts and transactions stay saved."
        actionLabel="Delete budget" actionVariant="destructive" isActionLoading={isDeleting} onAction={() => void handleDelete()} />
      <AlertDialog isOpen={confirmingDefault !== null} onOpenChange={open => { if (!open) setConfirmingDefault(null); }}
        title="Replace your default budget?"
        description={`${currentDefault?.name} is your default budget. Make ${confirmingDefault?.name} the default instead?`}
        actionLabel="Replace default" onAction={() => confirmingDefault && void makeDefault(confirmingDefault)} />
      <AutoRefreshPrompt onRefresh={reloadBudgets} />
    </Page>
  );
}
