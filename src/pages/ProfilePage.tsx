import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useAuth } from '../auth/AuthContext';
import TwoStepSettings from '../components/TwoStepSettings';
import { changePassword, deleteAccount, getProfile, removePicture, updateProfile, uploadPicture } from '../api/profile';
import type { Profile } from '../api/profile';

export default function ProfilePage() {
  const { refreshSession } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ username: '', email: '' });
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [pictureVersion, setPictureVersion] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getProfile(controller.signal)
      .then(loaded => { setProfile(loaded); setForm({ username: loaded.username, email: loaded.email }); })
      .catch(e => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load your profile.'); });
    return () => controller.abort();
  }, []);

  async function run(action: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const saveDetails = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const updated = await updateProfile(form);
      setProfile(updated);
      await refreshSession(); // the nav shows the username
    }, 'Profile updated.');
  };

  const savePassword = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await changePassword(passwords.current, passwords.next);
      setPasswords({ current: '', next: '' });
    }, 'Password changed.');
  };

  const pickPicture = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void run(async () => {
      await uploadPicture(file);
      setProfile(previous => previous && { ...previous, hasPicture: true });
      setPictureVersion(previous => previous + 1);
    }, 'Picture updated.');
  };

  const dropPicture = () => void run(async () => {
    await removePicture();
    setProfile(previous => previous && { ...previous, hasPicture: false });
  }, 'Picture removed.');

  const confirmDelete = () => void run(async () => {
    await deleteAccount(deletePassword);
    await refreshSession(); // the session is gone, so RequireAuth sends you to login
  }, 'Account deleted.');

  return (
    <Container component="main" maxWidth="sm" sx={{ my: { xs: 4, sm: 6 }, pb: 5 }}>
      <Typography component="h1" variant="h4" sx={{ fontWeight: 600, mb: 3 }}>Profile</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {notice && <Alert severity="success" sx={{ mb: 2 }}>{notice}</Alert>}
      {profile && <Stack spacing={3}>
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Avatar sx={{ width: 72, height: 72 }} alt={profile.username}
              src={profile.hasPicture ? `/api/profile/picture?v=${pictureVersion}` : undefined}>
              {profile.username.charAt(0).toUpperCase()}
            </Avatar>
            <Button component="label" disabled={busy}>
              Upload picture
              <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPicture} />
            </Button>
            {profile.hasPicture && <Button color="error" disabled={busy} onClick={dropPicture}>Remove</Button>}
          </Stack>
          <Typography variant="caption" color="text.secondary">PNG, JPEG or WebP, up to 1 MB.</Typography>
        </Paper>

        <Paper variant="outlined" component="form" onSubmit={saveDetails} sx={{ p: 3, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Typography component="h2" variant="h6">Account details</Typography>
            <TextField label="Username" value={form.username} required slotProps={{ htmlInput: { minLength: 3, maxLength: 20 } }}
              onChange={event => setForm({ ...form, username: event.target.value })} />
            <TextField label="Email" type="email" value={form.email} required
              onChange={event => setForm({ ...form, email: event.target.value })} />
            <Button type="submit" variant="contained" color="success" disabled={busy}>Save details</Button>
          </Stack>
        </Paper>

        <Paper variant="outlined" component="form" onSubmit={savePassword} sx={{ p: 3, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Typography component="h2" variant="h6">Change password</Typography>
            <TextField label="Current password" type="password" autoComplete="current-password" value={passwords.current} required
              onChange={event => setPasswords({ ...passwords, current: event.target.value })} />
            <TextField label="New password" type="password" autoComplete="new-password" value={passwords.next} required
              helperText="At least 8 characters." onChange={event => setPasswords({ ...passwords, next: event.target.value })} />
            <Button type="submit" variant="contained" color="success" disabled={busy || passwords.next.length < 8}>Change password</Button>
          </Stack>
        </Paper>

        <TwoStepSettings />

        <Divider />
        <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
          <Typography component="h2" variant="h6">Delete account</Typography>
          <Typography color="text.secondary">Permanently removes your account, budgets, connected banks and saved transactions.</Typography>
          <Button color="error" variant="outlined" disabled={busy} onClick={() => setDeleting(true)}>Delete my account</Button>
        </Stack>
      </Stack>}
      <Dialog open={deleting} onClose={() => { if (!busy) setDeleting(false); }} aria-labelledby="delete-account-title">
        <DialogTitle id="delete-account-title">Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>This cannot be undone. Enter your password to confirm.</DialogContentText>
          <TextField label="Password" type="password" autoComplete="current-password" fullWidth autoFocus value={deletePassword}
            onChange={event => setDeletePassword(event.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setDeleting(false)}>Cancel</Button>
          <Button color="error" disabled={busy || !deletePassword} onClick={confirmDelete}>Delete account</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
