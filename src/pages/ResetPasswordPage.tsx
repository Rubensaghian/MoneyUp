import { useState } from 'react';
import type { FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../api/passwordReset';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (isSaving) return;
    setError('');
    setIsSaving(true);
    try {
      await resetPassword(token, password);
      navigate('/login', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reset your password.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Container component="main" maxWidth="xs" sx={{ my: { xs: 4, sm: 8 } }}>
      <Paper variant="outlined" component="form" onSubmit={handleSubmit} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={2}>
          <Typography component="h1" variant="h5">Choose a new password</Typography>
          {!token && <Alert severity="error">This reset link is missing its token. Request a new one from the login page.</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField label="New password" type="password" autoComplete="new-password" value={password}
            onChange={event => setPassword(event.target.value)} helperText="At least 8 characters." required fullWidth />
          <Button type="submit" variant="contained" color="success" disabled={!token || password.length < 8 || isSaving}>
            {isSaving ? 'Saving…' : 'Reset password'}
          </Button>
        </Stack>
      </Paper>
    </Container>
  );
}
