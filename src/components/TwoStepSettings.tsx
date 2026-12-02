import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { QRCodeSVG } from 'qrcode.react';
import { disableMfa, enableMfa, getMfaStatus, regenerateRecoveryCodes, setupMfa } from '../api/mfa';
import type { MfaStatus } from '../api/mfa';

export default function TwoStepSettings() {
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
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
      setSetup(await setupMfa(password));
      setPassword('');
    });
  };

  const confirm = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const result = await enableMfa(code);
      setRecoveryCodes(result.recoveryCodes);
      setStatus({ enabled: true, recoveryCodesRemaining: result.recoveryCodes.length });
      setSetup(null);
      setCode('');
      setNotice('Two-step verification is on. Your other sessions were logged out.');
    });
  };

  const regenerate = () => void run(async () => {
    const result = await regenerateRecoveryCodes(password, code);
    setRecoveryCodes(result.recoveryCodes);
    setStatus({ enabled: true, recoveryCodesRemaining: result.recoveryCodes.length });
    setPassword('');
    setCode('');
    setNotice('New recovery codes created. The old ones no longer work.');
  });

  const turnOff = () => void run(async () => {
    await disableMfa(password, code);
    setStatus({ enabled: false, recoveryCodesRemaining: 0 });
    setRecoveryCodes([]);
    setPassword('');
    setCode('');
    setNotice('Two-step verification is off.');
  });

  const passwordField = (
    <TextField label="Password" type="password" autoComplete="current-password" value={password} required
      onChange={event => setPassword(event.target.value)} />
  );

  return (
    <Paper variant="outlined" component="section" aria-labelledby="two-step-title" sx={{ p: 3, borderRadius: 3 }}>
      <Stack spacing={2}>
        <Typography id="two-step-title" component="h2" variant="h6">Two-step verification</Typography>
        <Typography color="text.secondary">
          Ask for a code from an authenticator app when you log in. Required before you can connect a bank.
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        {notice && <Alert severity="success">{notice}</Alert>}

        {recoveryCodes.length > 0 && <Alert severity="warning" action={
          <Button color="inherit" size="small" onClick={() => setRecoveryCodes([])}>I saved them</Button>
        }>
          Save these recovery codes now; they are not shown again. Each one works once if you lose your authenticator.
          <Box component="ul" sx={{ fontFamily: 'monospace', pl: 2, mb: 0 }}>
            {recoveryCodes.map(recoveryCode => <li key={recoveryCode}>{recoveryCode}</li>)}
          </Box>
        </Alert>}

        {status && !status.enabled && !setup && <Stack component="form" onSubmit={start} spacing={2}>
          {passwordField}
          <Button type="submit" variant="contained" color="success" disabled={busy || !password}>Set up</Button>
        </Stack>}

        {setup && <Stack component="form" onSubmit={confirm} spacing={2}>
          <Typography>1. Scan this QR code with your authenticator app.</Typography>
          <Box sx={{ alignSelf: 'center', lineHeight: 0 }}>
            <QRCodeSVG value={setup.otpauthUri} size={200} marginSize={4} title="QR code for your authenticator app" />
          </Box>
          <Typography variant="body2">
            Can&apos;t scan it? Enter this key by hand (time-based):{' '}
            <Box component="code" sx={{ overflowWrap: 'anywhere' }}>{setup.secret}</Box>
          </Typography>
          <Typography>2. Enter the 6-digit code the app shows.</Typography>
          <TextField label="Authentication code" autoComplete="one-time-code" value={code} required autoFocus
            slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 7 } }} onChange={event => setCode(event.target.value)} />
          <Button type="submit" variant="contained" color="success" disabled={busy || !code}>Turn on</Button>
          <Button disabled={busy} onClick={() => { setSetup(null); setCode(''); setError(''); }}>Cancel</Button>
        </Stack>}

        {status?.enabled && <Stack component="form" onSubmit={event => event.preventDefault()} spacing={2}>
          <Typography>On. {status.recoveryCodesRemaining} unused recovery codes.</Typography>
          <Typography variant="body2" color="text.secondary">
            To make new recovery codes or turn this off, enter your password and a code.
          </Typography>
          {passwordField}
          <TextField label="Authentication or recovery code" autoComplete="one-time-code" value={code} required
            onChange={event => setCode(event.target.value)} />
          <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
            <Button variant="outlined" disabled={busy || !password || !code} onClick={regenerate}>New recovery codes</Button>
            <Button color="error" variant="outlined" disabled={busy || !password || !code} onClick={turnOff}>Turn off</Button>
          </Stack>
        </Stack>}
      </Stack>
    </Paper>
  );
}
