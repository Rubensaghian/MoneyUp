import { useState } from 'react';
import type { FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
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

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>{account ? 'Edit account' : 'Add manual account'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Account name" value={name} onChange={e => setName(e.target.value)} required autoFocus
              slotProps={{ htmlInput: { maxLength: 100 } }} />
            <TextField select label="Type" value={type} onChange={e => setType(e.target.value as ManualAccountInput['type'])}>
              {types.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
            </TextField>
            <TextField label={owed ? 'Amount you owe' : 'Current balance'} type="number" value={balance} required
              onChange={e => setBalance(e.target.value)} slotProps={{ htmlInput: { min: 0, step: '0.01' } }}
              helperText={owed ? 'Enter a positive number; it is subtracted from your net worth.' : undefined} />
            <TextField label="Currency" value={currency} onChange={e => setCurrency(e.target.value)} required
              slotProps={{ htmlInput: { maxLength: 3, pattern: '[A-Za-z]{3}' } }} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="submit" variant="contained" color="success" loading={isSaving}>Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
