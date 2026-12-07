import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CssBaseline from '@mui/material/CssBaseline';
import Divider from '@mui/material/Divider';
import FormLabel from '@mui/material/FormLabel';
import FormControl from '@mui/material/FormControl';
import Link from '@mui/material/Link';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import MuiCard from '@mui/material/Card';
import { styled } from '@mui/material/styles';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { forgotPassword } from '../api/passwordReset';
import { ApiError } from '../api/client';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';

const Card = styled(MuiCard)(({ theme }) => ({
    display: 'flex',
    flexDirection: 'column',
    alignSelf: 'center',
    width: '100%',
    padding: theme.spacing(4),
    gap: theme.spacing(2),
    margin: 'auto',
    [theme.breakpoints.up('sm')]: {
        maxWidth: '450px',
    },
    boxShadow:
        'hsla(220, 30%, 5%, 0.05) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.05) 0px 15px 35px -5px',
    ...theme.applyStyles('dark', {
        boxShadow:
            'hsla(220, 30%, 5%, 0.5) 0px 5px 15px 0px, hsla(220, 25%, 10%, 0.08) 0px 15px 35px -5px',
    }),
}));

const LoginContainer = styled(Stack)(({ theme }) => ({
    height: 'calc((1 - var(--template-frame-height, 0)) * 100dvh)',
    minHeight: '100%',
    padding: theme.spacing(2),
    [theme.breakpoints.up('sm')]: {
        padding: theme.spacing(4),
    },
    '&::before': {
        content: '""',
        display: 'block',
        position: 'absolute',
        zIndex: -1,
        inset: 0,
        backgroundImage:
            'radial-gradient(ellipse at 50% 50%, hsl(210, 100%, 97%), hsl(0, 0%, 100%))',
        backgroundRepeat: 'no-repeat',
        ...theme.applyStyles('dark', {
            backgroundImage:
                'radial-gradient(at 50% 50%, hsla(210, 100%, 16%, 0.5), hsl(220, 30%, 5%))',
        }),
    },
}));

export default function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { signIn, verifyCode } = useAuth();
    const [needsCode, setNeedsCode] = React.useState(false);
    const [code, setCode] = React.useState('');
    const [submitError, setSubmitError] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [usernameError, setUsernameError] = React.useState(false);
    const [usernameErrorMessage, setUsernameErrorMessage] = React.useState('');
    const [passwordError, setPasswordError] = React.useState(false);
    const [passwordErrorMessage, setPasswordErrorMessage] = React.useState('');
    const [forgotOpen, setForgotOpen] = React.useState(false);
    const [forgotEmail, setForgotEmail] = React.useState('');
    const [forgotSent, setForgotSent] = React.useState(false);
    const [forgotError, setForgotError] = React.useState('');
    const [isSending, setIsSending] = React.useState(false);
    const [formData, setFormData] = React.useState({
        username: '',
        password: '',
    });

    const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = event.target;
        setFormData(previous => ({ ...previous, [name]: value }));
    }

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

        let isValid = true;

        if (!username.trim() || username.length < 3 || username.length > 20) {
            setUsernameError(true);
            setUsernameErrorMessage('Please enter a valid username.');
            isValid = false;
        } else {
            setUsernameError(false);
            setUsernameErrorMessage('');
        }

        if (!password || password.length < 6) {
            setPasswordError(true);
            setPasswordErrorMessage('Password must be at least 6 characters long.');
            isValid = false;
        } else {
            setPasswordError(false);
            setPasswordErrorMessage('');
        }

        return isValid;
    };

    return (
        <>
            <CssBaseline enableColorScheme />
            <LoginContainer direction="column" sx={{ justifyContent: 'space-between' }}>
                <Card variant="outlined">
                    <Typography
                        component="h1"
                        variant="h4"
                        sx={{ width: '100%', fontSize: 'clamp(2rem, 10vw, 2.15rem)' }}
                    >
                        {needsCode ? 'Enter your code' : 'Login'}
                    </Typography>
                    <Box
                        component="form"
                        onSubmit={handleSubmit}
                        noValidate
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            width: '100%',
                            gap: 2,
                        }}
                    >
                        {submitError && <Alert severity="error">{submitError}</Alert>}
                        {needsCode ? (
                            <>
                                <FormControl>
                                    <FormLabel htmlFor="code">Code from your email</FormLabel>
                                    <TextField
                                        id="code"
                                        name="code"
                                        value={code}
                                        onChange={event => setCode(event.target.value)}
                                        disabled={isSubmitting}
                                        helperText="We emailed you a 6-digit code. Not there? Check spam, or go back and log in again for a new one."
                                        autoComplete="one-time-code"
                                        slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                                        autoFocus
                                        required
                                        fullWidth
                                    />
                                </FormControl>
                                <Button type="submit" fullWidth variant="contained" disabled={isSubmitting || !code.trim()}>
                                    {isSubmitting ? 'Checking…' : 'Verify'}
                                </Button>
                                <Link component="button" type="button" variant="body2" onClick={backToPassword}
                                    sx={{ alignSelf: 'center' }}>
                                    Back to login
                                </Link>
                            </>
                        ) : (
                            <>
                                <FormControl>
                                    <FormLabel htmlFor="username">Username</FormLabel>
                                    <TextField
                                        error={usernameError}
                                        onChange={handleChange}
                                        value={formData.username}
                                        disabled={isSubmitting}
                                        helperText={usernameErrorMessage}
                                        id="username"
                                        type="text"
                                        name="username"
                                        placeholder="username"
                                        autoComplete="username"
                                        autoFocus
                                        required
                                        fullWidth
                                        variant="outlined"
                                        color={usernameError ? 'error' : 'primary'}
                                    />
                                </FormControl>
                                <FormControl>
                                    <FormLabel htmlFor="password">Password</FormLabel>
                                    <TextField
                                        error={passwordError}
                                        onChange={handleChange}
                                        value={formData.password}
                                        disabled={isSubmitting}
                                        helperText={passwordErrorMessage}
                                        name="password"
                                        placeholder="••••••"
                                        type="password"
                                        id="password"
                                        autoComplete="current-password"
                                        required
                                        fullWidth
                                        variant="outlined"
                                        color={passwordError ? 'error' : 'primary'}
                                    />
                                </FormControl>
                                <Button
                                    type="submit"
                                    fullWidth
                                    variant="contained"
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? 'Logging in…' : 'Login'}
                                </Button>
                                <Link component="button" type="button" variant="body2" onClick={() => setForgotOpen(true)}
                                    sx={{ alignSelf: 'center' }}>
                                    Forgot your password?
                                </Link>
                            </>
                        )}
                    </Box>
                    <Divider>or</Divider>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <Typography sx={{ textAlign: 'center' }}>
                            Don&apos;t have an account?{' '}
                            <Link
                                href="/signup"
                                variant="body2"
                                sx={{ alignSelf: 'center' }}
                            >
                                Sign up
                            </Link>
                        </Typography>
                    </Box>
                </Card>
            </LoginContainer>
            <Dialog open={forgotOpen} onClose={closeForgot} aria-labelledby="forgot-title" fullWidth maxWidth="xs">
                <Box component="form" onSubmit={handleForgot}>
                    <DialogTitle id="forgot-title">Reset your password</DialogTitle>
                    <DialogContent>
                        {forgotSent ? (
                            <DialogContentText>
                                If an account uses that email, we&apos;ve sent a link to reset the password. It expires in 30 minutes.
                            </DialogContentText>
                        ) : (
                            <Stack spacing={2}>
                                <DialogContentText>Enter your account email and we&apos;ll send you a reset link.</DialogContentText>
                                {forgotError && <Alert severity="error">{forgotError}</Alert>}
                                <TextField label="Email" type="email" autoComplete="email" autoFocus required fullWidth
                                    value={forgotEmail} onChange={event => setForgotEmail(event.target.value)} />
                            </Stack>
                        )}
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={closeForgot}>{forgotSent ? 'Close' : 'Cancel'}</Button>
                        {!forgotSent && <Button type="submit" variant="contained" disabled={isSending || !forgotEmail.trim()}>
                            {isSending ? 'Sending…' : 'Send link'}
                        </Button>}
                    </DialogActions>
                </Box>
            </Dialog>
        </>
    );
}
