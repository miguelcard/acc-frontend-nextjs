'use client';

/**
 * Signup page — invite-only.
 * Requires a valid ?invite=<token> query parameter.
 * Upgrades the current anonymous Firebase session to email/password (same UID, no data loss).
 * If the email is already taken in Firebase, falls back to sign-in mode.
 */

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { FirebaseError } from 'firebase/app';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import { useAuth } from '@/lib/auth/auth-context';
import { getInviteDetails, acceptInvite } from '@/lib/fetch-mutations';
import { getUser } from '@/lib/fetch-queries';
import { UserT } from '@/lib/types-and-constants';
import { getUsernameError } from '@/lib/username-validation';
import { ForgotPasswordButton } from '@/components/auth/ForgotPasswordButton/forgot-password-button';
import { PasswordField } from '@/components/auth/PasswordField/password-field';
import { TermsConsent } from '@/components/legal/TermsConsent/terms-consent';
import { LEGAL_DETAILS } from '@/lib/legal-details';

type Mode = 'signup' | 'signin';

function SignUpContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { linkWithEmail, signInWithEmail, signOut, reloadUser, isAnonymous } = useAuth();

    // A registered (non-anonymous) user opening an invite link, e.g. via a deep link,
    // must not go through linking again: Firebase would reject it.
    const alreadyRegistered = isAnonymous === false;

    const token = searchParams.get('invite') ?? '';

    const [spaceName, setSpaceName] = useState('');
    const [maskedEmail, setMaskedEmail] = useState('');
    const [fetchedInviteError, setFetchedInviteError] = useState('');
    const [inviteFetching, setInviteFetching] = useState(true);
    // Without a token there is nothing to fetch: the error is known straight away
    const inviteError = token ? fetchedInviteError : 'No invite token found. Signup requires an invitation link.';
    const inviteLoading = token ? inviteFetching : false;

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [usernameError, setUsernameError] = useState('');
    // The backend said this account still has no username (e.g. the username was rejected after the email
    // was already linked, or a registered account that never chose one): ask for it in any mode.
    const [needsUsername, setNeedsUsername] = useState(false);
    // This session may already have a user with a chosen username (a guest who used the app before opening the
    // invite link). Then there is nothing to choose, and their own username must not be reported as "taken".
    const [hasProfile, setHasProfile] = useState(false);
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [mode, setMode] = useState<Mode>('signup');
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState('');
    // This session already has an account that can't be used for the invite (e.g. an earlier attempt
    // linked a mistyped email): the only way forward is to start over with a fresh guest session.
    const [stuck, setStuck] = useState(false);

    // A new account is created here, so its username is chosen here too: the backend creates the user
    // together with the membership. Existing users already have one.
    const showUsername = !hasProfile && ((mode === 'signup' && !alreadyRegistered) || needsUsername);

    // Find out whether this session already has a user with a username
    useEffect(() => {
        getUser()
            .then((current: UserT) => {
                setHasProfile(!current.profile_pending && !!current.username && !current.username.startsWith('fb_'));
            })
            .catch(() => {
                // unknown: keep asking, the backend ignores the username of users that already have one
            });
    }, []);

    async function handleStartOver() {
        await signOut();
        setStuck(false);
        setFormError('');
        setMode('signup');
    }

    // Validate the invite token on mount
    useEffect(() => {
        if (!token) return;
        getInviteDetails(token).then((data) => {
            if (data.error) {
                setFetchedInviteError(data.error);
            } else {
                setSpaceName(data.space_name ?? '');
                setMaskedEmail(data.masked_email ?? '');
            }
            setInviteFetching(false);
        });
    }, [token]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setFormError('');
        setUsernameError('');
        setSubmitting(true);

        try {
            // The username is checked first: linking the email below cannot be undone from this page, so
            // nothing must be linked if the username would be refused afterwards.
            if (showUsername) {
                const usernameProblem = await getUsernameError(username);
                if (usernameProblem) {
                    setUsernameError(usernameProblem);
                    setSubmitting(false);
                    return;
                }
            }

            // Registered users already have an email account; the backend verifies
            // it matches the invite, so only anonymous users need linking / sign-in.
            if (!alreadyRegistered) {
                const trimmedEmail = email.trim();

                // Linking an email to the Firebase account cannot be undone from this page, so make
                // sure it is the invited address BEFORE touching the account (a typo here would
                // otherwise leave the user stuck with a registered account that can't use the invite).
                const check = await getInviteDetails(token, trimmedEmail);
                if (check.email_matches === false) {
                    setFormError(`This invite was sent to ${maskedEmail || 'a different email address'}. Please use that email.`);
                    setSubmitting(false);
                    return;
                }

                if (mode === 'signup') {
                    // Upgrade anonymous session → email/password (same Firebase UID)
                    await linkWithEmail(trimmedEmail, password);
                } else {
                    // Sign in with existing account
                    await signInWithEmail(trimmedEmail, password);
                }
            }

            // Backend syncs email automatically on next request (authentication.py).
            // Accept the invite — backend checks request.user.email === invite.email, and creates the
            // user with the chosen username when this is a brand-new account.
            const result = showUsername
                ? await acceptInvite(token, username, LEGAL_DETAILS.termsVersion)
                : await acceptInvite(token);
            if (result.error) {
                if (result.usernameError) {
                    // The account is already linked at this point: keep asking for a username
                    setNeedsUsername(true);
                    setUsernameError(result.error);
                } else {
                    setFormError(result.error);
                }
                setSubmitting(false);
                return;
            }

            // The backend marked the invited email as verified in Firebase: reload so no "verify your
            // email" nudge shows. Best-effort, the invite is already accepted.
            try {
                await reloadUser();
            } catch {
                // ignore
            }

            router.push('/spaces');
        } catch (err) {
            if (err instanceof FirebaseError) {
                if (err.code === 'auth/email-already-in-use') {
                    setMode('signin');
                    setFormError('An account with this email already exists. Sign in below to accept the invite.');
                } else if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
                    setFormError('Incorrect password. Please try again.');
                } else if (err.code === 'auth/weak-password') {
                    setFormError('Password must be at least 6 characters.');
                } else if (err.code === 'auth/invalid-email') {
                    setFormError('Please enter a valid email address.');
                } else if (err.code === 'auth/provider-already-linked' || err.code === 'auth/credential-already-in-use') {
                    setStuck(true);
                    setFormError('This device is already signed in to an account with a different email.');
                } else {
                    setFormError('Something went wrong. Please try again.');
                }
            } else {
                setFormError('Something went wrong. Please try again.');
            }
            setSubmitting(false);
        }
    }

    if (inviteLoading) {
        return (
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    minHeight: "60vh"
                }}>
                <CircularProgress color="secondary" />
            </Box>
        );
    }

    if (inviteError) {
        return (
            <Box
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 2,
                    mt: 8,
                    px: 2
                }}>
                <Alert severity="error" sx={{ maxWidth: 480, width: '100%' }}>{inviteError}</Alert>
            </Box>
        );
    }

    // Shown whenever this submit creates the account
    const newAccountFields = showUsername ? (
        <>
            <TextField
                label="Username"
                value={username}
                onChange={(e) => {
                    setUsername(e.target.value.toLowerCase());
                    setUsernameError('');
                }}
                error={Boolean(usernameError)}
                helperText={usernameError || 'This is how other members will know you.'}
                required
                fullWidth
                autoComplete="off"
                slotProps={{ htmlInput: { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false } }}
            />
            <TermsConsent checked={acceptedTerms} onChange={setAcceptedTerms} />
        </>
    ) : null;
    const submitDisabled = submitting || (showUsername && !acceptedTerms);

    return (
        <Box
            sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                minHeight: "60vh",
                px: 2
            }}>
            <Box
                component="form"
                onSubmit={handleSubmit}
                sx={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 2 }}
            >
                <Box sx={{ mb: 1 }}>
                    <Typography variant="h5" gutterBottom sx={{
                        fontWeight: 700
                    }}>
                        {alreadyRegistered ? 'Join space' : mode === 'signup' ? 'Create your account' : 'Sign in to accept invite'}
                    </Typography>
                    <Typography variant="body2" sx={{
                        color: "text.secondary"
                    }}>
                        You&apos;ve been invited to join <strong>{spaceName}</strong>.
                        {maskedEmail && <> This invite is for <strong>{maskedEmail}</strong>.</>}
                    </Typography>
                </Box>

                {formError && <Alert severity={mode === 'signin' ? 'info' : 'error'}>{formError}</Alert>}

                {(stuck || alreadyRegistered) && (
                    <Button variant="outlined" onClick={handleStartOver} sx={{ textTransform: 'none' }}>
                        Use a different account
                    </Button>
                )}

                {alreadyRegistered ? (<>
                    {newAccountFields}
                    <Button
                        type="submit"
                        variant="contained"
                        fullWidth
                        disabled={submitDisabled}
                        sx={{ py: 1.5, fontWeight: 700 }}
                    >
                        {submitting ? <CircularProgress size={22} color="inherit" /> : 'Join space'}
                    </Button>
                </>) : (<>
                <TextField
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    fullWidth
                    autoComplete="email"
                />
                <PasswordField
                    label="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    fullWidth
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    helperText={mode === 'signup' ? 'Minimum 6 characters' : undefined}
                />

                {mode === 'signin' && <ForgotPasswordButton email={email} />}

                {newAccountFields}

                <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    disabled={submitDisabled}
                    sx={{ py: 1.5, fontWeight: 700 }}
                >
                    {submitting
                        ? <CircularProgress size={22} color="inherit" />
                        : mode === 'signup' ? 'Create account & join space' : 'Sign in & join space'
                    }
                </Button>

                {mode === 'signup' && (
                    <Typography variant="body2" align="center" sx={{
                        color: "text.secondary"
                    }}>
                        Already have an account?{' '}
                        <Button
                            variant="text"
                            size="small"
                            onClick={() => { setMode('signin'); setFormError(''); }}
                            sx={{ textTransform: 'none', p: 0, minWidth: 0 }}
                        >
                            Sign in instead
                        </Button>
                    </Typography>
                )}
                </>)}
            </Box>
        </Box>
    );
}

export default function SignUp() {
    return (
        <Suspense fallback={
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    minHeight: "60vh"
                }}>
                <CircularProgress color="secondary" />
            </Box>
        }>
            <SignUpContent />
        </Suspense>
    );
}
