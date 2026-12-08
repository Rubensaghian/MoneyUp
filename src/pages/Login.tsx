import * as React from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { Link } from '@astryxdesign/core/Link';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { VStack } from '@astryxdesign/core/VStack';
import { useLocation, useNavigate } from 'react-router-dom';
import AuthCard from '../components/AuthCard';
import { useAuth } from '../auth/AuthContext';
import { forgotPassword } from '../api/passwordReset';
import { ApiError } from '../api/client';

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn, verifyCode } = useAuth();
    const [needsCode, setNeedsCode] = React.useState(false);
    const [code, setCode] = React.useState('');
    const [submitError, setSubmitError] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [usernameError, setUsernameError] = React.useState('');
    const [passwordError, setPasswordError] = React.useState('');
    const [forgotOpen, setForgotOpen] = React.useState(false);
    const [forgotEmail, setForgotEmail] = React.useState('');
    const [forgotSent, setForgotSent] = React.useState(false);
    const [forgotError, setForgotError] = React.useState('');
    const [isSending, setIsSending] = React.useState(false);
    const [formData, setFormData] = React.useState({
        username: '',
        password: '',
    });

    const closeForgot = () => { setForgotOpen(false); setForgotSent(false); setForgotError(''); };

    const handleForgot = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSending) return;
        setForgotError('');
        setIsSending(true);
        try {
            await forgotPassword(forgotEmail.trim());
            setForgotSent(true);
        } catch (error) {
            setForgotError(error instanceof Error ? error.message : 'Could not send the email. Please try again.');
        } finally {
            setIsSending(false);
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (isSubmitting) return;
        setSubmitError('');
        if (!needsCode && !validateInputs()) {
            return;
        }

        setIsSubmitting(true);
        try {
            if (needsCode) {
                await verifyCode(code);
            } else if (await signIn(formData)) {
                setNeedsCode(true);
                setFormData(previous => ({ ...previous, password: '' }));
                return;
            }
            const from: unknown = location.state?.from;
            const destination = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//')
                ? from : '/accounts';
            navigate(destination, { replace: true });
        } catch (error) {
            // 401 on the code step: the pending login expired, so start over with the password.
            if (needsCode && error instanceof ApiError && error.status === 401) backToPassword();
            setSubmitError(error instanceof Error ? error.message : 'Could not log in. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const backToPassword = () => {
        setNeedsCode(false);
        setCode('');
        setSubmitError('');
    };

    const validateInputs = () => {
        const { username, password } = formData;
        const usernameProblem = !username.trim() || username.length < 3 || username.length > 20 ? 'Please enter a valid username.' : '';
        const passwordProblem = !password || password.length < 6 ? 'Password must be at least 6 characters long.' : '';
        setUsernameError(usernameProblem);
        setPasswordError(passwordProblem);
        return !usernameProblem && !passwordProblem;
    };

    return (
        <>
            <AuthCard>
                <form onSubmit={handleSubmit} noValidate>
                    <VStack gap={3}>
                        <Heading level={1}>{needsCode ? 'Enter your code' : 'Log in'}</Heading>
                        {submitError && <Banner status="error" title={submitError} />}
                        {needsCode ? (
                            <>
                                <TextInput label="Code from your email" value={code} onChange={setCode}
                                    isDisabled={isSubmitting} autoComplete="one-time-code" inputMode="numeric" hasAutoFocus
                                    description="We emailed you a 6-digit code. Not there? Check spam, or go back and log in again for a new one." />
                                <Button label="Verify" type="submit" variant="primary" width="100%"
                                    isLoading={isSubmitting} isDisabled={!code.trim()} />
                                <Button label="Back to login" variant="ghost" onClick={backToPassword} />
                            </>
                        ) : (
                            <>
                                <TextInput label="Username" value={formData.username} isDisabled={isSubmitting}
                                    autoComplete="username" hasAutoFocus
                                    status={usernameError ? { type: 'error', message: usernameError } : undefined}
                                    onChange={username => setFormData(previous => ({ ...previous, username }))} />
                                <TextInput label="Password" type="password" value={formData.password} isDisabled={isSubmitting}
                                    autoComplete="current-password"
                                    status={passwordError ? { type: 'error', message: passwordError } : undefined}
                                    onChange={password => setFormData(previous => ({ ...previous, password }))} />
                                <Button label="Log in" type="submit" variant="primary" width="100%" isLoading={isSubmitting} />
                                <Button label="Forgot your password?" variant="ghost" onClick={() => setForgotOpen(true)} />
                            </>
                        )}
                        <Text color="secondary" justify="center" display="block">
                            Don&apos;t have an account? <Link href="/signup">Sign up</Link>
                        </Text>
                    </VStack>
                </form>
            </AuthCard>
            <Dialog isOpen={forgotOpen} onOpenChange={open => { if (!open) closeForgot(); }} purpose="form">
                <form onSubmit={handleForgot}>
                    <Layout
                        header={<DialogHeader title="Reset your password" onOpenChange={open => { if (!open) closeForgot(); }} />}
                        content={<LayoutContent>
                            {forgotSent ? (
                                <Text>If an account uses that email, we&apos;ve sent a link to reset the password. It expires in 30 minutes.</Text>
                            ) : (
                                <VStack gap={2}>
                                    <Text>Enter your account email and we&apos;ll send you a reset link.</Text>
                                    {forgotError && <Banner status="error" title={forgotError} />}
                                    <TextInput label="Email" type="email" autoComplete="email" hasAutoFocus
                                        value={forgotEmail} onChange={setForgotEmail} />
                                </VStack>
                            )}
                        </LayoutContent>}
                        footer={<LayoutFooter hasDivider>
                            <HStack gap={1} justify="end">
                                <Button label={forgotSent ? 'Close' : 'Cancel'} variant="ghost" onClick={closeForgot} />
                                {!forgotSent && <Button label="Send link" type="submit" variant="primary"
                                    isLoading={isSending} isDisabled={!forgotEmail.trim()} />}
                            </HStack>
                        </LayoutFooter>} />
                </form>
            </Dialog>
        </>
    );
}
