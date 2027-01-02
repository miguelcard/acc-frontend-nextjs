'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/lib/auth/auth-context';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';
import { getUser } from '@/lib/fetch-queries';
import { usePatchUser } from '@/lib/hooks/mutations';
import { useNetworkStatus } from '@/lib/hooks/useNetworkStatus';
import { UserT } from '@/lib/types-and-constants';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import NextLink from 'next/link';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { checkUsernameOrEmailExist } from '@/lib/fetch-mutations';
import { usernameFormatSchema } from '@/lib/username-validation';
import { hasAcceptedTerms, LEGAL_DETAILS } from '@/lib/legal-details';
import { TermsConsent } from '@/components/legal/TermsConsent/terms-consent';

/**
 * Prefix that the backend assigns to auto-generated usernames. Only accounts created before usernames
 * were required at the backend still carry it, but they must keep being asked for a real one.
 */
const AUTO_USERNAME_PREFIX = 'fb_';

function getLocalStorageKey(uid: string): string {
    return `username_configured_${uid}`;
}

function isConfiguredLocally(uid: string | undefined): boolean {
    return !!uid && typeof window !== 'undefined' && localStorage.getItem(getLocalStorageKey(uid)) === 'true';
}

/** Holds the version of the terms this account accepted, as last seen on this device. */
function getTermsStorageKey(uid: string): string {
    return `terms_accepted_${uid}`;
}

function isAcceptedLocally(uid: string | undefined): boolean {
    return !!uid && typeof window !== 'undefined' && hasAcceptedTerms(localStorage.getItem(getTermsStorageKey(uid)));
}

/** How long to wait after the last keystroke before checking availability with the backend. */
const USERNAME_CHECK_DEBOUNCE_MS = 300;

/** Yup validation schema for the form: only the synchronous rules, see lib/username-validation. */
const usernameValidationSchema = Yup.object().shape({
    username: usernameFormatSchema,
});

type UsernameAvailability = {
    value: string;
    status: 'available' | 'taken' | 'error';
};

interface UsernameSetupGateProps {
    children: React.ReactNode;
}

/**
 * Gate component that prompts new users (guests included) to choose a personalized username and accept the
 * terms before they can access the authenticated pages, which is where they write things others can see.
 * Accounts that have a username but never accepted the current terms are asked for that alone.
 *
 * Detection logic:
 * 1. Check localStorage for the `username_configured_<firebase_uid>` and `terms_accepted_<firebase_uid>` flags → if both are good, skip
 * 2. Otherwise, fetch the user from the backend. A user needs to choose a username when the backend has
 *    no user for this session yet (`profile_pending`, the normal case for a new guest: the backend only
 *    creates the user when the username is chosen), or still has an auto-generated `fb_` username.
 * 3. If so → show the "Choose your username" form
 * 4. After submit → set the localStorage flags so they're not prompted again until the terms change
 *
 * If the account cannot be loaded the gate does NOT let the user through (they would use the app
 * without a username): it offers to retry instead. A device that already knows the account has a username
 * lets them in, so that being offline after the terms changed does not lock anyone out.
 */
export function UsernameSetupGate({ children }: UsernameSetupGateProps) {
    const { user } = useAuth();
    // A different user may have just signed in (e.g. a fresh guest after deleting the account): start over
    // with a fresh "checking" state, so the app is not rendered yet. Otherwise its parallel first requests
    // race with the username check while the backend is still creating the new user.
    return <UsernameSetupGateForUser key={user?.uid ?? 'no-user'}>{children}</UsernameSetupGateForUser>;
}

function UsernameSetupGateForUser({ children }: UsernameSetupGateProps) {
    const { user } = useAuth();
    const uid = user?.uid;
    // null = checking. Already configured on this device and terms accepted: no need to check.
    const [needsSetup, setNeedsSetup] = useState<boolean | null>(() =>
        isConfiguredLocally(uid) && isAcceptedLocally(uid) ? false : null,
    );
    const [needsTerms, setNeedsTerms] = useState(false);
    const [termsChecked, setTermsChecked] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [attempt, setAttempt] = useState(0); // bumped to retry loading the account
    const [submitting, setSubmitting] = useState(false);
    const [apiError, setApiError] = useState<string | null>(null);
    const [availability, setAvailability] = useState<UsernameAvailability | null>(null);
    const patchUserMutation = usePatchUser({ attemptWhenOffline: true });
    const isOnline = useNetworkStatus();

    // Go back to "checking" and load the account again
    const retryLoading = useCallback(() => {
        setNeedsSetup(null);
        setLoadFailed(false);
        setAttempt((n) => n + 1);
    }, []);

    useEffect(() => {
        if (!uid) return;

        // Fast path: already configured
        if (isConfiguredLocally(uid) && isAcceptedLocally(uid)) return;

        const flagKey = getLocalStorageKey(uid);
        let cancelled = false;

        // Slow path: check backend
        getUser()
            .then((backendUser: UserT) => {
                if (cancelled) return;
                if (backendUser.profile_pending || !backendUser.username || backendUser.username.startsWith(AUTO_USERNAME_PREFIX)) {
                    setNeedsTerms(false);
                    setNeedsSetup(true);
                } else {
                    // Username was already personalized (e.g. set on a previous device)
                    localStorage.setItem(flagKey, 'true');
                    const accepted = hasAcceptedTerms(backendUser.terms_version);
                    if (accepted) localStorage.setItem(getTermsStorageKey(uid), backendUser.terms_version!);
                    setNeedsTerms(!accepted);
                    setNeedsSetup(false);
                }
            })
            .catch(() => {
                if (cancelled) return;
                if (isConfiguredLocally(uid)) setNeedsSetup(false);
                // Can't determine whether a username is needed: do not let them through without one
                else setLoadFailed(true);
            });

        return () => {
            cancelled = true;
        };
    }, [uid, attempt]);

    // The backend refused a request because this account has no username (e.g. the device remembers an old
    // "username chosen" flag but the account is gone from the backend): forget the flag and check again.
    // Throttled, so a backend that keeps answering inconsistently cannot make this loop.
    const lastRecheck = useRef(0);
    useEffect(() => {
        if (!uid) return;
        const onUsernameRequired = () => {
            const now = Date.now();
            if (now - lastRecheck.current < 10_000) return;
            lastRecheck.current = now;
            localStorage.removeItem(getLocalStorageKey(uid));
            retryLoading();
        };
        window.addEventListener(USERNAME_REQUIRED_EVENT, onUsernameRequired);
        return () => window.removeEventListener(USERNAME_REQUIRED_EVENT, onUsernameRequired);
    }, [uid, retryLoading]);

    const formik = useFormik({
        initialValues: { username: '' },
        validationSchema: usernameValidationSchema,
        onSubmit: async (values) => {
            // Without a connection the save cannot work: say so instead of leaving the button spinning
            if (!isOnline) {
                setApiError("You're offline. Check your connection and try again.");
                return;
            }

            setSubmitting(true);
            setApiError(null);

            // Availability is checked on a debounce, not by the (sync) Formik schema: never submit while
            // a check for this value is still pending or after it found the name taken.
            const current = availability?.value === values.username ? availability : null;
            if (!current || current.status === 'taken' || !termsChecked) {
                setSubmitting(false);
                return;
            }

            const result = await patchUserMutation.mutateAsync({
                username: values.username,
                terms_version: LEGAL_DETAILS.termsVersion,
            });

            if (result?.error) {
                setApiError(result.error);
                setSubmitting(false);
                return;
            }

            // Success — set flags and proceed to app
            if (user) {
                localStorage.setItem(getLocalStorageKey(user.uid), 'true');
                localStorage.setItem(getTermsStorageKey(user.uid), LEGAL_DETAILS.termsVersion);
            }
            setNeedsSetup(false);
            setSubmitting(false);
        },
    });

    // An existing account accepting the terms
    async function acceptTerms() {
        if (!isOnline) {
            setApiError("You're offline. Check your connection and try again.");
            return;
        }

        setSubmitting(true);
        setApiError(null);
        const result = await patchUserMutation.mutateAsync({ terms_version: LEGAL_DETAILS.termsVersion });
        setSubmitting(false);

        if (result?.error) {
            setApiError(result.error);
            return;
        }
        if (uid) localStorage.setItem(getTermsStorageKey(uid), LEGAL_DETAILS.termsVersion);
        setNeedsTerms(false);
    }

    // Availability check: debounced so typing a name only asks the backend once the user pauses.
    // Changing the value (or leaving the form) cancels the pending timer and ignores stale responses.
    const usernameValue = formik.values.username;
    const usernameFormatError = formik.errors.username;
    useEffect(() => {
        if (needsSetup !== true || usernameFormatError || usernameValue.length < 3) return;
        let cancelled = false;
        const timer = setTimeout(async () => {
            const exists = await checkUsernameOrEmailExist(usernameValue, null);
            if (cancelled) return;
            setAvailability({
                value: usernameValue,
                status: exists?.username_taken ? 'taken' : exists?.error ? 'error' : 'available',
            });
        }, USERNAME_CHECK_DEBOUNCE_MS);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [needsSetup, usernameValue, usernameFormatError]);

    // Live feedback: show why the username is invalid while typing, not only after blur/submit. The
    // "too short" message waits for blur so it does not nag during the first characters.
    const currentAvailability = availability?.value === usernameValue ? availability : null;
    const isCheckingUsername =
        !usernameFormatError && usernameValue.length >= 3 && currentAvailability === null;
    const usernameError =
        usernameFormatError ||
        (currentAvailability?.status === 'taken' ? 'Username is already taken' : undefined);
    const showUsernameError =
        Boolean(usernameError) &&
        !isCheckingUsername &&
        (Boolean(formik.touched.username) || usernameValue.length >= 3);
    const usernameAvailable =
        !usernameFormatError && !isCheckingUsername && currentAvailability?.status === 'available';
    const usernameHelperText = showUsernameError
        ? usernameError
        : isCheckingUsername
          ? 'Checking availability…'
          : usernameAvailable
            ? 'Username is available'
            : 'Usernames are lowercase';

    // The account could not be loaded: offer to retry instead of letting the user in without a username
    if (loadFailed) {
        return (
            <Container component="main" maxWidth="sm">
                <Box sx={{ mt: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <Typography
                        variant="body1"
                        sx={{
                            color: "text.secondary",
                            textAlign: "center"
                        }}>
                        We couldn&apos;t load your account. Please check your connection and try again.
                    </Typography>
                    <Button variant="contained" color="secondary" onClick={retryLoading}>
                        Try again
                    </Button>
                </Box>
            </Container>
        );
    }

    // Still checking whether setup is needed
    if (needsSetup === null) {
        return (
            <Box
                sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "80vh"
                }}>
                <CircularProgress color="secondary" size={60} />
            </Box>
        );
    }

    // Username setup form
    if (needsSetup) {
        return (
            <Container component="main" maxWidth="sm">
                <Box
                    sx={{
                        mt: 14,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                    }}
                >
                    <Typography
                        component="h1"
                        variant="h5"
                        sx={{
                            fontWeight: 700,
                            pb: 2
                        }}>
                        Choose your username
                    </Typography>
                    <Typography
                        variant="body1"
                        sx={{
                            color: "text.secondary",
                            pb: 4,
                            textAlign: "center"
                        }}>
                        Your username is how other community members will see you
                    </Typography>
                    <Box
                        component="form"
                        onSubmit={formik.handleSubmit}
                        sx={{
                            mt: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            width: 280,
                        }}
                    >
                        <TextField
                            sx={{ mb: 2 }}
                            fullWidth
                            type="text"
                            id="username"
                            name="username"
                            placeholder="username"
                            autoComplete="off"
                            spellCheck={false}
                            value={formik.values.username}
                            onChange={(e) => formik.setFieldValue('username', e.target.value.toLowerCase())}
                            onBlur={formik.handleBlur}
                            error={showUsernameError}
                            helperText={usernameHelperText}
                            slotProps={{
                                htmlInput: { autoCapitalize: 'none', autoCorrect: 'off' },
                                formHelperText: usernameAvailable ? { sx: { color: 'success.main' } } : undefined,
                            }}
                            autoFocus
                        />
                        <Box sx={{ mt: 1, width: '100%' }}>
                            <TermsConsent checked={termsChecked} onChange={setTermsChecked} />
                        </Box>
                        {apiError && (
                            <Typography color="error" variant="body2" sx={{
                                pb: 1
                            }}>
                                {apiError}
                            </Typography>
                        )}
                        <Button
                            type="submit"
                            fullWidth
                            variant="contained"
                            color="secondary"
                            disabled={
                                submitting || !termsChecked || !formik.isValid || !formik.dirty || isCheckingUsername || Boolean(usernameError)
                            }
                            sx={{ mt: 3, py: 1.2 }}
                        >
                            {submitting ? <CircularProgress size={24} color="inherit" /> : 'Continue'}
                        </Button>
                        <Typography
                            variant="body1"
                            sx={{
                                color: "text.primary",
                                fontWeight: 600,
                                mt: 4,
                                textAlign: "center"
                            }}>
                            Already have an account?{' '}
                            <Link component={NextLink} href="/login" underline="always" color="secondary" sx={{
                                fontWeight: 700
                            }}>
                                Log in
                            </Link>
                        </Typography>
                    </Box>
                </Box>
            </Container>
        );
    }

    if (needsTerms) {
        return (
            <Container component="main" maxWidth="sm">
                <Box sx={{ mt: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, mx: 'auto', maxWidth: 320 }}>
                    <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
                        Before you continue
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary', textAlign: 'center' }}>
                        Please read and accept our terms to keep using {LEGAL_DETAILS.appName}.
                    </Typography>
                    <TermsConsent checked={termsChecked} onChange={setTermsChecked} />
                    {apiError && (
                        <Typography color="error" variant="body2">
                            {apiError}
                        </Typography>
                    )}
                    <Button
                        fullWidth
                        variant="contained"
                        color="secondary"
                        onClick={acceptTerms}
                        disabled={submitting || !termsChecked}
                        sx={{ py: 1.2 }}
                    >
                        {submitting ? <CircularProgress size={24} color="inherit" /> : 'Continue'}
                    </Button>
                    <Link component={NextLink} href="/delete-account" variant="body2" color="secondary" sx={{ mt: 2 }}>
                        Don&apos;t agree? How to delete your account
                    </Link>
                </Box>
            </Container>
        );
    }

    // Username is set and the terms are accepted — render the app
    return <>{children}</>;
}
