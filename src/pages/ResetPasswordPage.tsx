import { useState } from 'react';
import type { FormEvent } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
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
    <AuthCard>
      <form onSubmit={handleSubmit}>
        <VStack gap={3}>
          <Heading level={1}>Choose a new password</Heading>
          {!token && <Banner status="error" title="This reset link is missing its token. Request a new one from the login page." />}
          {error && <Banner status="error" title={error} />}
          <TextInput label="New password" type="password" autoComplete="new-password" value={password}
            description="At least 8 characters." onChange={setPassword} />
          <Button label="Reset password" type="submit" variant="primary" isLoading={isSaving}
            isDisabled={!token || password.length < 8} />
        </VStack>
      </form>
    </AuthCard>
  );
}
