import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { disableMfa, enableMfa, getMfaStatus, setupMfa } from '../api/mfa';
import type { MfaStatus } from '../api/mfa';

export default function TwoStepSettings() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [sentTo, setSentTo] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getMfaStatus(controller.signal)
      .then(setStatus)
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load two-step verification.'); });
    return () => controller.abort();
  }, []);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const start = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      setSentTo((await setupMfa(password)).email);
      setPassword('');
    });
  };

  const confirm = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await enableMfa(code);
      setStatus({ enabled: true });
      setSentTo('');
      setCode('');
      setNotice('Two-step verification is on. Your other sessions were logged out.');
    });
  };

  const turnOff = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await disableMfa(password);
      setStatus({ enabled: false });
      setPassword('');
      setNotice('Two-step verification is off.');
    });
  };

  const passwordField = (
    <TextField label="Password" type="password" autoComplete="current-password" value={password} required
      onChange={event => setPassword(event.target.value)} />
  );

  return (
    <Paper variant="outlined" component="section" aria-labelledby="two-step-title" sx={{ p: 3, borderRadius: 3 }}>
      <Stack spacing={2}>
        <Typography id="two-step-title" component="h2" variant="h6">Two-step verification</Typography>
        <Typography color="text.secondary">
          Email me a code when I log in. Required before you can connect a bank.
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {notice && <Alert severity="success">{notice}</Alert>}

        {status && !status.enabled && !sentTo && <Stack component="form" onSubmit={start} spacing={2}>
          {passwordField}
          <Button type="submit" variant="contained" color="success" disabled={busy || !password}>Email me a code</Button>
        </Stack>}

        {sentTo && <Stack component="form" onSubmit={confirm} spacing={2}>
          <Typography sx={{ overflowWrap: 'anywhere' }}>
            We emailed a 6-digit code to {sentTo}. It expires in 10 minutes; check spam if you don&apos;t see it.
          </Typography>
          <TextField label="Code" autoComplete="one-time-code" value={code} required autoFocus
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 7 } }} onChange={event => setCode(event.target.value)} />
          <Button type="submit" variant="contained" color="success" disabled={busy || !code}>Turn on</Button>
          <Button disabled={busy} onClick={() => { setSentTo(''); setCode(''); setError(''); }}>Cancel</Button>
        </Stack>}

        {status?.enabled && <Stack component="form" onSubmit={turnOff} spacing={2}>
          <Typography>On. To turn it off or change your email, enter your password.</Typography>
          {passwordField}
          <Button type="submit" color="error" variant="outlined" disabled={busy || !password}>Turn off</Button>
        </Stack>}
      </Stack>
    </Paper>
  );
}
