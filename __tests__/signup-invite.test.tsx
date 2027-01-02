/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FirebaseError } from 'firebase/app';
import SignUp from '@/app/(auth)/signup/page';

// These tests type into several MUI fields one key at a time, which can take longer than the default 5s
// when the whole suite runs in parallel.
jest.setTimeout(20000);

const mockPush = jest.fn();
let mockToken: string | null = 'tok-123';
let mockIsAnonymous: boolean | null = true;

import { LEGAL_DETAILS } from '@/lib/legal-details';

jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush }),
    useSearchParams: () => ({ get: (key: string) => (key === 'invite' ? mockToken : null) }),
}));

const mockLinkWithEmail = jest.fn();
const mockSignInWithEmail = jest.fn();
const mockSignOut = jest.fn();
const mockReloadUser = jest.fn();
jest.mock('@/lib/auth/auth-context', () => ({
    useAuth: () => ({
        linkWithEmail: mockLinkWithEmail,
        signInWithEmail: mockSignInWithEmail,
        signOut: mockSignOut,
        reloadUser: mockReloadUser,
        isAnonymous: mockIsAnonymous,
    }),
}));

const mockGetInviteDetails = jest.fn();
const mockAcceptInvite = jest.fn();
const mockCheckUsername = jest.fn();
const mockGetUser = jest.fn();
jest.mock('@/lib/fetch-mutations', () => ({
    getInviteDetails: (...args: unknown[]) => mockGetInviteDetails(...args),
    acceptInvite: (...args: unknown[]) => mockAcceptInvite(...args),
    checkUsernameOrEmailExist: (...args: unknown[]) => mockCheckUsername(...args),
}));
jest.mock('@/lib/fetch-queries', () => ({
    getUser: (...args: unknown[]) => mockGetUser(...args),
}));

/** Ticks the terms box when the form shows one (only when submitting creates the account). */
async function acceptTerms() {
    const box = screen.queryByRole('checkbox', { name: /i agree/i }) as HTMLInputElement | null;
    if (box && !box.checked) await userEvent.setup().click(box);
}

async function fillAndSubmit(buttonName: RegExp, username = 'newbie') {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), 'me@example.com');
    await user.type(screen.getByLabelText(/^password/i), 'secret123');
    if (username) await user.type(screen.getByLabelText(/username/i), username);
    await acceptTerms();
    await user.click(screen.getByRole('button', { name: buttonName }));
}

describe('SignUp page (invite flow)', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockToken = 'tok-123';
        mockIsAnonymous = true;
        mockGetInviteDetails.mockResolvedValue({ space_name: 'Gym Crew', masked_email: 'm***@example.com' });
        mockAcceptInvite.mockResolvedValue({});
        mockCheckUsername.mockResolvedValue({ username_taken: false });
        mockGetUser.mockResolvedValue({ profile_pending: true, username: null });
    });

    it('shows an error when the invite token is missing', async () => {
        mockToken = null;
        render(<SignUp />);
        expect(await screen.findByText(/no invite token found/i)).toBeTruthy();
        expect(mockGetInviteDetails).not.toHaveBeenCalled();
    });

    it('shows the backend error for an invalid invite', async () => {
        mockGetInviteDetails.mockResolvedValue({ error: 'Invite expired' });
        render(<SignUp />);
        expect(await screen.findByText('Invite expired')).toBeTruthy();
    });

    it('links the account, accepts the invite and redirects on success', async () => {
        mockLinkWithEmail.mockResolvedValue({});
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockLinkWithEmail).toHaveBeenCalledWith('me@example.com', 'secret123');
        expect(mockAcceptInvite).toHaveBeenCalledWith('tok-123', 'newbie', LEGAL_DETAILS.termsVersion);
        expect(mockSignInWithEmail).not.toHaveBeenCalled();
    });

    it('switches to sign-in mode when the email is already in use, then signs in', async () => {
        mockLinkWithEmail.mockRejectedValue(new FirebaseError('auth/email-already-in-use', 'exists'));
        mockSignInWithEmail.mockResolvedValue({});
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText(/already exists/i)).toBeTruthy();
        expect(screen.getByRole('button', { name: /sign in & join space/i })).toBeTruthy();
        expect(mockAcceptInvite).not.toHaveBeenCalled();

        await acceptTerms();
        await userEvent.setup().click(screen.getByRole('button', { name: /sign in & join space/i }));

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockSignInWithEmail).toHaveBeenCalledWith('me@example.com', 'secret123');
        expect(mockAcceptInvite).toHaveBeenCalledWith('tok-123');
    });

    it('shows a password error and does not accept the invite', async () => {
        mockLinkWithEmail.mockRejectedValue(new FirebaseError('auth/weak-password', 'weak'));
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText(/at least 6 characters/i)).toBeTruthy();
        expect(mockAcceptInvite).not.toHaveBeenCalled();
        expect(mockPush).not.toHaveBeenCalled();
    });

    it('shows the backend error when accepting the invite fails', async () => {
        mockLinkWithEmail.mockResolvedValue({});
        mockAcceptInvite.mockResolvedValue({ error: 'Email does not match invite' });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText('Email does not match invite')).toBeTruthy();
        expect(mockPush).not.toHaveBeenCalled();
    });

    it('rejects a mistyped email BEFORE linking it to the account', async () => {
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        mockGetInviteDetails.mockResolvedValueOnce({ email_matches: false });
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText(/invite was sent to m\*\*\*@example\.com/i)).toBeTruthy();
        expect(mockGetInviteDetails).toHaveBeenLastCalledWith('tok-123', 'me@example.com');
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
        expect(mockAcceptInvite).not.toHaveBeenCalled();
    });

    it('can retry with the right email after a rejected typo', async () => {
        mockLinkWithEmail.mockResolvedValue({});
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        mockGetInviteDetails.mockResolvedValueOnce({ email_matches: false });
        const user = userEvent.setup();
        await user.type(screen.getByLabelText(/email/i), 'typo@example.com');
        await user.type(screen.getByLabelText(/^password/i), 'secret123');
        await user.type(screen.getByLabelText(/username/i), 'newbie');
        await acceptTerms();
        await user.click(screen.getByRole('button', { name: /create account/i }));
        await screen.findByText(/invite was sent to/i);

        await user.clear(screen.getByLabelText(/email/i));
        await user.type(screen.getByLabelText(/email/i), 'me@example.com');
        await acceptTerms();
        await user.click(screen.getByRole('button', { name: /create account/i }));

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockLinkWithEmail).toHaveBeenCalledTimes(1);
        expect(mockLinkWithEmail).toHaveBeenCalledWith('me@example.com', 'secret123');
    });

    it('offers to start over when the session already has an account with another email', async () => {
        mockLinkWithEmail.mockRejectedValue(new FirebaseError('auth/provider-already-linked', 'linked'));
        mockSignOut.mockResolvedValue(undefined);
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText(/already signed in to an account with a different email/i)).toBeTruthy();
        await userEvent.setup().click(screen.getByRole('button', { name: /use a different account/i }));

        expect(mockSignOut).toHaveBeenCalledTimes(1);
        await waitFor(() => expect(screen.queryByText(/already signed in/i)).toBeNull());
    });

    it('lets a registered user switch account instead of being stuck', async () => {
        mockIsAnonymous = false;
        mockSignOut.mockResolvedValue(undefined);
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await userEvent.setup().click(screen.getByRole('button', { name: /use a different account/i }));
        expect(mockSignOut).toHaveBeenCalledTimes(1);
    });
    it('reloads the user after accepting so the invited email shows as verified', async () => {
        mockLinkWithEmail.mockResolvedValue({});
        mockReloadUser.mockResolvedValue(true);
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockReloadUser).toHaveBeenCalledTimes(1);
        expect(mockAcceptInvite.mock.invocationCallOrder[0]).toBeLessThan(mockReloadUser.mock.invocationCallOrder[0]);
    });

    it('still joins the space when the reload fails', async () => {
        mockLinkWithEmail.mockResolvedValue({});
        mockReloadUser.mockRejectedValue(new Error('offline'));
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
    });

    it('lets an already-registered user accept the invite without linking or signing in', async () => {
        mockIsAnonymous = false;
        render(<SignUp />);
        await screen.findByText('Gym Crew');

        expect(screen.queryByLabelText(/password/i)).toBeNull();
        await acceptTerms();
        await userEvent.setup().click(screen.getByRole('button', { name: /join space/i }));

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockAcceptInvite).toHaveBeenCalledWith('tok-123');
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
        expect(mockSignInWithEmail).not.toHaveBeenCalled();
    });

    it('shows the backend error when a registered user has a different email than the invite', async () => {
        mockIsAnonymous = false;
        mockAcceptInvite.mockResolvedValue({ error: 'This invite is for a different email address.' });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await acceptTerms();
        await userEvent.setup().click(screen.getByRole('button', { name: /join space/i }));

        expect(await screen.findByText(/different email address/i)).toBeTruthy();
        expect(mockPush).not.toHaveBeenCalled();
    });
});


describe('SignUp page: choosing a username', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockToken = 'tok-123';
        mockIsAnonymous = true;
        mockGetInviteDetails.mockResolvedValue({ space_name: 'Gym Crew', masked_email: 'm***@example.com' });
        mockAcceptInvite.mockResolvedValue({});
        mockCheckUsername.mockResolvedValue({ username_taken: false });
        mockGetUser.mockResolvedValue({ profile_pending: true, username: null });
        mockLinkWithEmail.mockResolvedValue({});
    });

    it('asks for a username when creating the account, but not when signing in or already registered', async () => {
        const { unmount } = render(<SignUp />);
        await screen.findByText('Gym Crew');
        expect(screen.getByLabelText(/username/i)).toBeTruthy();
        unmount();

        mockIsAnonymous = false;
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        expect(screen.queryByLabelText(/username/i)).toBeNull();
    });

    it('does not ask for a username when this session already has one, and does not block signing up with it', async () => {
        mockGetUser.mockResolvedValue({ id: 5, username: 'miggy' });
        mockCheckUsername.mockResolvedValue({ username_taken: true }); // their own name counts as taken
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await waitFor(() => expect(screen.queryByLabelText(/username/i)).toBeNull());

        await fillAndSubmit(/create account/i, '');

        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockAcceptInvite).toHaveBeenCalledWith('tok-123');
    });

    it('still asks for a username when the session only has a placeholder one', async () => {
        mockGetUser.mockResolvedValue({ id: 5, username: 'fb_abcdef' });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        expect(screen.getByLabelText(/username/i)).toBeTruthy();
    });

    it('still asks for a username when the profile cannot be loaded', async () => {
        mockGetUser.mockRejectedValue(new Error('offline'));
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        expect(screen.getByLabelText(/username/i)).toBeTruthy();
    });
    it('lowercases what is typed', async () => {
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        const input = screen.getByLabelText(/username/i) as HTMLInputElement;
        await userEvent.setup().type(input, 'NewBie');
        expect(input.value).toBe('newbie');
    });

    it.each([
        ['a too short one', 'ab', 'at least 3 characters'],
        ['a reserved prefix', 'fb_sneaky', 'cannot start with "fb_"'],
        ['invalid characters', 'no spaces!', 'only contain letters'],
    ])('refuses %s BEFORE linking the email to the account', async (_label, value, message) => {
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i, value);

        expect(await screen.findByText(new RegExp(message, 'i'))).toBeTruthy();
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
        expect(mockAcceptInvite).not.toHaveBeenCalled();
    });

    it('does not submit anything without a username (the field is required)', async () => {
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i, '');

        expect(mockGetInviteDetails).toHaveBeenCalledTimes(1); // only the initial token check
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
        expect(mockAcceptInvite).not.toHaveBeenCalled();
    });

    it('refuses a username that is already taken BEFORE linking the email', async () => {
        mockCheckUsername.mockResolvedValue({ username_taken: true });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText('Username is already taken')).toBeTruthy();
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
        expect(mockAcceptInvite).not.toHaveBeenCalled();
    });

    it('keeps asking for a username when the backend rejects it after the email was linked', async () => {
        mockAcceptInvite.mockResolvedValueOnce({ error: 'A user with that username already exists.', usernameError: true });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        await fillAndSubmit(/create account/i);

        expect(await screen.findByText('A user with that username already exists.')).toBeTruthy();
        expect(mockPush).not.toHaveBeenCalled();
        // the email is linked now: the form still offers the username to fix
        expect(screen.getByLabelText(/username/i)).toBeTruthy();
    });

    it('shows the username field to an already registered account when the backend asks for one', async () => {
        mockIsAnonymous = false;
        mockAcceptInvite.mockResolvedValueOnce({ error: 'Choose a username to continue.', usernameError: true });
        render(<SignUp />);
        await screen.findByText('Gym Crew');
        const user = userEvent.setup();

        await acceptTerms();
        await user.click(screen.getByRole('button', { name: /join space/i }));
        expect(await screen.findByText('Choose a username to continue.')).toBeTruthy();

        await user.type(screen.getByLabelText(/username/i), 'newbie');
        await acceptTerms();
        await user.click(screen.getByRole('button', { name: /join space/i }));

        await waitFor(() => expect(mockAcceptInvite).toHaveBeenLastCalledWith('tok-123', 'newbie', LEGAL_DETAILS.termsVersion));
        await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/spaces'));
        expect(mockLinkWithEmail).not.toHaveBeenCalled();
    });
});
