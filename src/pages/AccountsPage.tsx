import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import { usePlaidLink } from 'react-plaid-link';
import type { PlaidLinkOnExit } from 'react-plaid-link';
import { ApiError, postJson } from '../api/client';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import { deleteManualAccount, getAccounts, removeConnection } from '../api/accounts';
import type { BankAccount, BankConnection, ConnectionSetupResponse } from '../api/accounts';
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

    return (
        <Container component="main" maxWidth="lg" id="AccountsPage" sx={{ my: { xs: 4, sm: 6 }, pb: 5 }}>
            <Stack component="header" direction={{ xs: 'column', md: 'row' }} spacing={2}
                sx={{ mb: 3, alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: 'space-between' }}>
                <Box>
                    <Typography component="h1" variant="h4" sx={{ mb: 0.5, fontWeight: 600 }}>Accounts</Typography>
                    <Typography color="text.secondary">Your bank connections, with each account in one place.</Typography>
                </Box>
                <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Button variant="contained" color="success" disabled={isBusy} loading={isLinkBusy || isSaving}
                        onClick={() => initializeLink()} id="startLink">
                        {isSaving ? 'Saving connection…' : isLinkBusy ? 'Connecting…' : 'Connect bank'}
                    </Button>
                    <Button variant="outlined" color="success" disabled={isBusy} onClick={() => setEditing(null)}>
                        Add manual account
                    </Button>
                </Stack>
            </Stack>
            <Stack spacing={2} sx={{ mb: connections.length > 0 || error || mfaMessage || notice || isLoading ? 3 : 0 }}>
                {error && <Alert severity="error" action={
                    <Button color="inherit" size="small" disabled={isBusy} onClick={retrySavedAccounts}>Reload list</Button>
                }>{error}</Alert>}
                {mfaMessage && <Alert severity="warning" action={
                    <Button color="inherit" size="small" component={RouterLink} to="/profile">Go to Profile</Button>
                }>{mfaMessage}</Alert>}
                {linkError && <Alert severity="error" action={
                    <Button color="inherit" size="small" onClick={() => window.location.reload()}>Reload page</Button>
                }>The bank connection window could not load. Reload the page and try again.</Alert>}
                {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.message}</Alert>}
                {(isLoading || isSaving) && (
                    <Stack direction="row" spacing={1.5} role="status" sx={{ alignItems: 'center' }}>
                        <CircularProgress size={18} color="success" aria-hidden="true" />
                        <Typography variant="body2" color="text.secondary">
                            {isSaving ? 'Saving your bank connection…' : 'Loading your saved accounts…'}
                        </Typography>
                    </Stack>
                )}
                {connections.length > 0 && <Stack direction="row" spacing={1}>
                    {bankCount > 0 && <Chip variant="outlined" label={`${bankCount} bank ${bankCount === 1 ? 'connection' : 'connections'}`} />}
                    <Chip variant="outlined" label={`${accountCount} ${accountCount === 1 ? 'account' : 'accounts'}`} />
                </Stack>}
            </Stack>
            {!isLoading && !error && connections.length === 0 && (
                <Paper variant="outlined" sx={{ p: { xs: 4, sm: 7 }, borderRadius: 3, textAlign: 'center' }}>
                    <Typography component="h2" variant="h5" sx={{ mb: 1 }}>Your accounts start here</Typography>
                    <Typography color="text.secondary" sx={{ maxWidth: 440, mx: 'auto', mb: 3 }}>
                        Connect a bank to see its checking, savings, and credit accounts grouped together.
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
                        <Button variant="contained" color="success" disabled={isBusy} onClick={() => initializeLink()}>Connect your first bank</Button>
                        <Button variant="outlined" color="success" disabled={isBusy} onClick={() => setEditing(null)}>Bank not listed? Add manually</Button>
                    </Stack>
                </Paper>
            )}
            <Stack spacing={3}>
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
            </Stack>
            {editing !== undefined && <ManualAccountDialog account={editing} onClose={() => setEditing(undefined)} onSaved={handleManualSaved} />}
            <Dialog open={removal !== null} onClose={isRemoving ? undefined : () => setRemoval(null)}>
                <DialogTitle>Remove {removal?.name}?</DialogTitle>
                <DialogContent><DialogContentText>{removal?.warning}</DialogContentText></DialogContent>
                <DialogActions>
                    <Button onClick={() => setRemoval(null)} disabled={isRemoving}>Cancel</Button>
                    <Button color="error" variant="contained" loading={isRemoving} onClick={confirmRemoval}>Remove</Button>
                </DialogActions>
            </Dialog>
        <AutoRefreshPrompt onRefresh={() => void reloadSavedAccounts().catch(() => setError('Could not load your accounts.'))} />
        </Container>
    );
}
