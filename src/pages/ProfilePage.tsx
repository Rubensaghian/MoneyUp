import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Avatar } from '@astryxdesign/core/Avatar';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { VStack } from '@astryxdesign/core/VStack';
import Page from '../components/Page';
import { useAuth } from '../auth/AuthContext';
import TwoStepSettings from '../components/TwoStepSettings';
import { changePassword, confirmEmailChange, deleteAccount, getProfile, removePicture, startEmailChange, updateProfile,
  uploadPicture } from '../api/profile';
import { getMfaStatus } from '../api/mfa';
import type { Profile } from '../api/profile';
import { USERNAME_HELP, validateUsername } from '../utils/username';

export default function ProfilePage() {
  const { refreshSession } = useAuth();
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ username: '', email: '' });
  const [passwords, setPasswords] = useState({ current: '', next: '' });
  const [pictureVersion, setPictureVersion] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  // Set while a new email waits for its password and then its code.
  const [emailChange, setEmailChange] = useState<{ email: string; sent: boolean } | null>(null);
  const [emailSecret, setEmailSecret] = useState(''); // the password, then the code
  const [error, setError] = useState('');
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
    try {
      await action();
      if (success) toast({ body: success });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const saveDetails = (event: FormEvent) => {
    event.preventDefault();
    const invalid = validateUsername(form.username);
    if (invalid) { setError(invalid); return; }
    void run(async () => {
      // With two-step on, a new email has to be confirmed by a code sent to it.
      const confirmFirst = form.email.toLowerCase() !== profile?.email && (await getMfaStatus()).enabled;
      const updated = await updateProfile(confirmFirst ? { ...form, email: profile!.email } : form);
      setProfile(updated);
      await refreshSession(); // the nav shows the username
      if (confirmFirst) setEmailChange({ email: form.email, sent: false });
      else toast({ body: 'Profile updated.' });
    }, '');
  };

  const closeEmailChange = () => {
    setEmailChange(null);
    setEmailSecret('');
    setError('');
    setForm(previous => ({ ...previous, email: profile?.email ?? previous.email }));
  };

  const submitEmailChange = (event: FormEvent) => {
    event.preventDefault();
    if (!emailChange) return;
    void run(async () => {
      if (!emailChange.sent) {
        await startEmailChange(emailSecret, emailChange.email);
        setEmailChange({ ...emailChange, sent: true });
      } else {
        const updated = await confirmEmailChange(emailSecret);
        setProfile(updated);
        setForm({ username: updated.username, email: updated.email });
        setEmailChange(null);
        toast({ body: 'Email changed.' });
      }
      setEmailSecret('');
    }, '');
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

  const closeDelete = () => { if (!busy) { setDeleting(false); setDeletePassword(''); } };

  return (
    <Page title="Profile" subtitle="Your details, password and security." width={640}>
      {error && !emailChange && <Banner status="error" title={error} />}
      {profile && <VStack gap={3}>
        <Card padding={4}>
          <HStack gap={3} align="center" wrap="wrap">
            <Avatar name={profile.username} size={72} tooltip={false}
              src={profile.hasPicture ? `/api/profile/picture?v=${pictureVersion}` : undefined} />
            <VStack gap={0.5}>
              <Heading level={2}>{profile.username}</Heading>
              <Text type="supporting" color="secondary">PNG, JPEG or WebP, up to 1 MB.</Text>
            </VStack>
            <HStack gap={1}>
              <Button label="Upload picture" isDisabled={busy} onClick={() => fileInput.current?.click()} />
              {profile.hasPicture && <Button label="Remove" variant="ghost" isDisabled={busy} onClick={dropPicture} />}
            </HStack>
            <input ref={fileInput} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={pickPicture} />
          </HStack>
        </Card>

        <Card padding={4}>
          <form onSubmit={saveDetails}>
            <VStack gap={2}>
              <Heading level={2}>Account details</Heading>
              <TextInput label="Username" description={USERNAME_HELP} value={form.username} onChange={username => setForm({ ...form, username })} />
              <TextInput label="Email" type="email" value={form.email} onChange={email => setForm({ ...form, email })} />
              <div><Button label="Save details" type="submit" variant="primary" isLoading={busy} /></div>
            </VStack>
          </form>
        </Card>

        <Card padding={4}>
          <form onSubmit={savePassword}>
            <VStack gap={2}>
              <Heading level={2}>Change password</Heading>
              <TextInput label="Current password" type="password" autoComplete="current-password" value={passwords.current}
                onChange={current => setPasswords({ ...passwords, current })} />
              <TextInput label="New password" type="password" autoComplete="new-password" value={passwords.next}
                description="At least 8 characters." onChange={next => setPasswords({ ...passwords, next })} />
              <div><Button label="Change password" type="submit" variant="primary" isLoading={busy}
                isDisabled={!passwords.current || passwords.next.length < 8} /></div>
            </VStack>
          </form>
        </Card>

        <TwoStepSettings />

        <Divider />
        <VStack gap={1} align="start">
          <Heading level={2}>Delete account</Heading>
          <Text color="secondary">Permanently removes your account, budgets, connected banks and saved transactions.</Text>
          <Button label="Delete my account" variant="destructive" isDisabled={busy} onClick={() => setDeleting(true)} />
        </VStack>
      </VStack>}

      <Dialog isOpen={emailChange !== null} purpose="form" onOpenChange={open => { if (!open && !busy) closeEmailChange(); }}>
        <form onSubmit={submitEmailChange}>
          <Layout
            header={<DialogHeader title="Confirm your new email" onOpenChange={open => { if (!open && !busy) closeEmailChange(); }} />}
            content={<LayoutContent><VStack gap={2}>
              {error && <Banner status="error" title={error} />}
              <Text>{emailChange?.sent
                ? `Enter the 6-digit code we sent to ${emailChange.email}.`
                : `Enter your password and we'll email a code to ${emailChange?.email}.`}</Text>
              <TextInput key={emailChange?.sent ? 'code' : 'password'} label={emailChange?.sent ? 'Code' : 'Password'}
                type={emailChange?.sent ? 'text' : 'password'} autoComplete={emailChange?.sent ? 'one-time-code' : 'current-password'}
                hasAutoFocus value={emailSecret} onChange={setEmailSecret} />
            </VStack></LayoutContent>}
            footer={<LayoutFooter hasDivider><HStack gap={1} justify="end">
              <Button label="Cancel" variant="ghost" isDisabled={busy} onClick={closeEmailChange} />
              <Button label={emailChange?.sent ? 'Confirm' : 'Send code'} type="submit" variant="primary"
                isLoading={busy} isDisabled={!emailSecret} />
            </HStack></LayoutFooter>} />
        </form>
      </Dialog>
      <Dialog isOpen={deleting} purpose="form" onOpenChange={open => { if (!open) closeDelete(); }}>
        <form onSubmit={event => { event.preventDefault(); confirmDelete(); }}>
          <Layout
            header={<DialogHeader title="Delete your account?" onOpenChange={open => { if (!open) closeDelete(); }} />}
            content={<LayoutContent><VStack gap={2}>
              <Text>This cannot be undone. Enter your password to confirm.</Text>
              <TextInput label="Password" type="password" autoComplete="current-password" hasAutoFocus
                value={deletePassword} onChange={setDeletePassword} />
            </VStack></LayoutContent>}
            footer={<LayoutFooter hasDivider><HStack gap={1} justify="end">
              <Button label="Cancel" variant="ghost" isDisabled={busy} onClick={closeDelete} />
              <Button label="Delete account" type="submit" variant="destructive" isLoading={busy} isDisabled={!deletePassword} />
            </HStack></LayoutFooter>} />
        </form>
      </Dialog>
    </Page>
  );
}
