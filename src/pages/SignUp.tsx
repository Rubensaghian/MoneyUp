import * as React from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import { useAuth } from '../auth/AuthContext';
import { USERNAME_HELP, validateUsername } from '../utils/username';

export default function SignUp() {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const [submitError, setSubmitError] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errors, setErrors] = React.useState({ username: '', email: '', password: '' });
  const [formData, setFormData] = React.useState({
    username: '',
    email: '',
    password: '',
  });

  const validateInputs = () => {
    const { email, password, username } = formData;
    const next = {
      email: !email || !/\S+@\S+\.\S+/.test(email) ? 'Please enter a valid email address.' : '',
      password: !password || password.length < 8 ? 'Password must be at least 8 characters long.'
        : new TextEncoder().encode(password).length > 72 ? 'Password is too long.' : '',
      username: validateUsername(username),
    };
    setErrors(next);
    return !next.email && !next.password && !next.username;
  };

  const field = (name: keyof typeof formData) => ({
    value: formData[name],
    isDisabled: isSubmitting,
    status: errors[name] ? { type: 'error' as const, message: errors[name] } : undefined,
    onChange: (value: string) => setFormData(previous => ({ ...previous, [name]: value })),
  });

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;
    setSubmitError('');
    if (!validateInputs()) {
      return;
    }

    setIsSubmitting(true);
    try {
      // Signup now creates the account and authenticates the session on the server.
      await signUp(formData);
      navigate('/accounts', { replace: true });
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not sign up. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthCard>
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={3}>
          <Heading level={1}>Create your account</Heading>
          {submitError && <Banner status="error" title={submitError} />}
          <TextInput label="Username" autoComplete="username" hasAutoFocus description={USERNAME_HELP} {...field('username')} />
          <TextInput label="Email" type="email" autoComplete="email" placeholder="you@example.com" {...field('email')} />
          <TextInput label="Password" type="password" autoComplete="new-password" description="At least 8 characters." {...field('password')} />
          <Button label="Sign up" type="submit" variant="primary" width="100%" isLoading={isSubmitting} />
          <Text color="secondary" type="supporting" justify="center" display="block">
            By signing up you agree to our <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </Text>
          <Text color="secondary" justify="center" display="block">
            Already have an account? <Link href="/login">Log in</Link>
          </Text>
        </VStack>
      </form>
    </AuthCard>
  );
}
