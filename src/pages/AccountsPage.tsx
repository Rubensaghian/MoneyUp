import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { HStack } from '@astryxdesign/core/HStack';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Text } from '@astryxdesign/core/Text';
import { Token } from '@astryxdesign/core/Token';
import { VStack } from '@astryxdesign/core/VStack';
import { usePlaidLink } from 'react-plaid-link';
import type { PlaidLinkOnExit } from 'react-plaid-link';
import { ApiError, postJson } from '../api/client';
import { deleteManualAccount, getAccounts, removeConnection } from '../api/accounts';
import type { BankAccount, BankConnection, ConnectionSetupResponse } from '../api/accounts';
import Page from '../components/Page';
import AutoRefreshPrompt from '../components/AutoRefreshPrompt';
import BankConnectionCard from '../components/BankConnectionCard';
import ManualAccountDialog from '../components/ManualAccountDialog';

type Removal = { name: string; warning: string; run: () => Promise<void> };

export default function AccountsPage() {
    const [linkToken, setLinkToken] = useState<string | null>(null);
    const [error, setError] = useState('');
    const [mfaMessage, setMfaMessage] = useState('');
    const [isConnecting, setIsConnecting] = useState(false);
    const [connections, setConnections] = useState<BankConnection[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [notice, setNotice] = useState<{ severity: 'success' | 'warning'; message: string } | null>(null);
    // undefined: closed, null: adding, an account: editing.
    const [editing, setEditing] = useState<BankAccount | null | undefined>(undefined);
    const [removal, setRemoval] = useState<Removal | null>(null);
    const [isRemoving, setIsRemoving] = useState(false);
    const openedToken = useRef<string | null>(null);
    // Set while Link is reopening an existing bank ("update mode"), null while adding one.
    const reconnectId = useRef<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();
        getAccounts(controller.signal)
            .then(data => {
                if (!controller.signal.aborted) setConnections(data);
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(error instanceof Error ? error.message : 'Could not load your accounts.');
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });
        return () => controller.abort();
    }, []);

    const reloadSavedAccounts = useCallback(async () => {
        setConnections(await getAccounts());
    }, []);

    async function retrySavedAccounts() {
        setError('');
        setIsLoading(true);
        try {
            await reloadSavedAccounts();
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Could not load your accounts.');
        } finally {
            setIsLoading(false);
        }
    }

    async function confirmRemoval() {
        if (!removal) return;
        setIsRemoving(true);
        setError('');
        try {
            await removal.run();
            setRemoval(null);
            await reloadSavedAccounts();
        } catch (e) {
            setRemoval(null);
            setError(e instanceof Error ? e.message : 'Could not remove it. Please try again.');
        } finally {
            setIsRemoving(false);
        }
    }

    async function handleManualSaved() {
        setEditing(undefined);
        setNotice(null);
        try {
            await reloadSavedAccounts();
        } catch {
            setError('Your account was saved, but the list could not be refreshed. Please reload the page.');
        }
    }

    async function initializeLink(connectionId: string | null = null) {
        reconnectId.current = connectionId;
        setError('');
        setMfaMessage('');
        setNotice(null);
        setIsConnecting(true);
        setLinkToken(null);
        try {
            const data = await postJson<{ link_token: string }>(
                connectionId ? `/api/connections/${connectionId}/link_token` : '/generate_link_token');
            setLinkToken(data.link_token);
        } catch (error) {
            // 428: the server requires two-step verification before linking a bank.
            if (error instanceof ApiError && error.status === 428) setMfaMessage(error.message);
            else setError(error instanceof Error ? error.message : 'Could not prepare the bank connection.');
            setIsConnecting(false);
        }
    }

    const handleLinkSuccess = useCallback(async (publicToken: string | null) => {
        const reconnecting = reconnectId.current;
        // A reconnect must not exchange the token: that would add the same bank a second time.
        if (!reconnecting && !publicToken) {
            setError('The bank connection could not be completed. Please try again.');
            setIsConnecting(false);
            setLinkToken(null);
            return;
        }
        setError('');
        setIsSaving(true);
        try {
            const result = reconnecting
                ? await postJson<ConnectionSetupResponse>(`/api/connections/${reconnecting}/reconnected`)
                : await postJson<ConnectionSetupResponse>('/swap_public_token', { public_token: publicToken });
            const initializationMessage = result.initialized
                ? ''
                : `Bank ${reconnecting ? 'reconnected' : 'linked'}, but some account or transaction data could not be loaded.`;
            setNotice({
                severity: result.initialized ? 'success' : 'warning',
                message: initializationMessage || 'Your bank is connected and its accounts are saved.',
            });

            try {
                await reloadSavedAccounts();
            } catch (error) {
                const message = error instanceof Error ? error.message : 'Please reload the page.';
                setError('Your bank is connected, but saved accounts could not be displayed. ' + message);
            }
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Could not connect the bank.');
        } finally {
            setIsSaving(false);
            setIsConnecting(false);
            setLinkToken(null);
        }
    }, [reloadSavedAccounts]);

    const handleLinkExit = useCallback<PlaidLinkOnExit>((linkError) => {
        setIsConnecting(false);
        setLinkToken(null);
        if (linkError) setError(linkError.display_message || 'The bank connection could not be completed. Please try again.');
    }, []);

    const { open, ready, error: linkError } = usePlaidLink({
        token: linkToken, onSuccess: handleLinkSuccess, onExit: handleLinkExit,
    });

    useEffect(() => {
        if (ready && linkToken !== null && openedToken.current !== linkToken) {
            openedToken.current = linkToken;
            open();
        }
    }, [ready, linkToken, open]);

    const isLinkBusy = isConnecting && !linkError;
    const isBusy = isLoading || isLinkBusy || isSaving;
    const bankCount = connections.filter(connection => !connection.manual).length;
    const accountCount = connections.reduce((count, connection) => count + connection.accounts.length, 0);

    const connectLabel = isSaving ? 'Saving connection…' : isLinkBusy ? 'Connecting…' : 'Connect bank';

    return (
        <Page title="Accounts" subtitle="Your bank connections, with each account in one place."
            actions={connections.length > 0 && <HStack gap={1}>
                <Button label="Add manual account" isDisabled={isBusy} onClick={() => setEditing(null)} />
                <Button label={connectLabel} variant="primary" isLoading={isLinkBusy || isSaving}
                    isDisabled={isBusy} onClick={() => initializeLink()} />
            </HStack>}>
            {error && <Banner status="error" title={error}
                endContent={<Button label="Reload list" size="sm" isDisabled={isBusy} onClick={retrySavedAccounts} />} />}
            {mfaMessage && <Banner status="warning" title={mfaMessage}
                endContent={<Button label="Go to Profile" size="sm" href="/profile" />} />}
            {linkError && <Banner status="error" title="The bank connection window could not load. Reload the page and try again."
                endContent={<Button label="Reload page" size="sm" onClick={() => window.location.reload()} />} />}
            {notice && <Banner status={notice.severity} title={notice.message} isDismissable onDismiss={() => setNotice(null)} />}
            {isLoading && <VStack gap={3} role="status" aria-label="Loading your saved accounts">
                <Skeleton width="100%" height={200} />
            </VStack>}
            {isSaving && <Text role="status" color="secondary">Saving your bank connection…</Text>}
            {connections.length > 0 && <HStack gap={1}>
                {bankCount > 0 && <Token label={`${bankCount} bank ${bankCount === 1 ? 'connection' : 'connections'}`} />}
                <Token label={`${accountCount} ${accountCount === 1 ? 'account' : 'accounts'}`} />
            </HStack>}
            {!isLoading && !error && connections.length === 0 && (
                <Card padding={6}>
                    <EmptyState headingLevel={2} title="Your accounts start here"
                        description="Connect a bank to see its checking, savings, and credit accounts grouped together."
                        actions={<>
                            <Button label="Connect your first bank" variant="primary" isLoading={isLinkBusy || isSaving}
                                isDisabled={isBusy} onClick={() => initializeLink()} />
                            <Button label="Bank not listed? Add manually" isDisabled={isBusy} onClick={() => setEditing(null)} />
                        </>} />
                </Card>
            )}
            {connections.map((connection, index) => (
                <BankConnectionCard key={connection.id} connection={connection} number={index + 1}
                    onReconnect={initializeLink} reconnectDisabled={isBusy}
                    onEditAccount={setEditing}
                    onRemoveConnection={c => setRemoval({
                        name: c.institutionName?.trim() || 'this bank',
                        warning: 'This disconnects the bank and deletes its accounts and transactions. It will also drop out of any budgets.',
                        run: () => removeConnection(c.id),
                    })}
                    onRemoveAccount={a => setRemoval({
                        name: a.name, warning: 'This deletes the account and its balance.',
                        run: () => deleteManualAccount(a.id),
                    })} />
            ))}
            {editing !== undefined && <ManualAccountDialog account={editing} onClose={() => setEditing(undefined)} onSaved={handleManualSaved} />}
            <AlertDialog isOpen={removal !== null} onOpenChange={open => { if (!open && !isRemoving) setRemoval(null); }}
                title={`Remove ${removal?.name ?? ''}?`} description={removal?.warning ?? ''}
                actionLabel="Remove" actionVariant="destructive" isActionLoading={isRemoving} onAction={() => void confirmRemoval()} />
            <AutoRefreshPrompt onRefresh={() => void reloadSavedAccounts().catch(() => setError('Could not load your accounts.'))} />
        </Page>
    );
}
