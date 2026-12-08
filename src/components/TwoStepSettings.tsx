import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { VStack } from '@astryxdesign/core/VStack';
import { disableMfa, enableMfa, getMfaStatus, setupMfa } from '../api/mfa';
import type { MfaStatus } from '../api/mfa';

export default function TwoStepSettings() {
  const toast = useToast();
  const [status, setStatus] = useState<MfaStatus | null>(null);
  const [sentTo, setSentTo] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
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
      toast({ body: 'Two-step verification is on. Your other sessions were logged out.' });
    });
  };

  const turnOff = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await disableMfa(password);
      setStatus({ enabled: false });
      setPassword('');
      toast({ body: 'Two-step verification is off.' });
    });
  };

  const passwordField = (
    <TextInput label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
  );

  return (
    <Card padding={4}>
      <section aria-labelledby="two-step-title">
        <VStack gap={2}>
          <HStack gap={1.5} align="center">
            <Heading level={2} id="two-step-title">Two-step verification</Heading>
            {status && <Badge variant={status.enabled ? 'success' : 'neutral'} label={status.enabled ? 'On' : 'Off'} />}
          </HStack>
          <Text color="secondary">Email me a code when I log in. Required before you can connect a bank.</Text>
          {error && <Banner status="error" title={error} />}

          {status && !status.enabled && !sentTo && <form onSubmit={start}><VStack gap={2}>
            {passwordField}
            <div><Button label="Email me a code" type="submit" variant="primary" isLoading={busy} isDisabled={!password} /></div>
          </VStack></form>}

          {sentTo && <form onSubmit={confirm}><VStack gap={2}>
            <Text>We emailed a 6-digit code to {sentTo}. It expires in 10 minutes; check spam if you don&apos;t see it.</Text>
            <TextInput label="Code" autoComplete="one-time-code" inputMode="numeric" value={code} hasAutoFocus onChange={setCode} />
            <HStack gap={1}>
              <Button label="Turn on" type="submit" variant="primary" isLoading={busy} isDisabled={!code} />
              <Button label="Cancel" variant="ghost" isDisabled={busy} onClick={() => { setSentTo(''); setCode(''); setError(''); }} />
            </HStack>
          </VStack></form>}

          {status?.enabled && <form onSubmit={turnOff}><VStack gap={2}>
            <Text>To turn it off, enter your password.</Text>
            {passwordField}
            <div><Button label="Turn off" type="submit" variant="destructive" isLoading={busy} isDisabled={!password} /></div>
          </VStack></form>}
        </VStack>
      </section>
    </Card>
  );
}
