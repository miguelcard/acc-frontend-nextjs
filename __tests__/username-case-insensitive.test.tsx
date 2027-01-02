/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InviteMembers } from '@/components/space/MoreOptionsMenu/invite-members';
import { UsernameSetupGate } from '@/components/auth/UsernameSetupGate/username-setup-gate';
import { getUsernameEmailSuggestions, checkUsernameOrEmailExist } from '@/lib/fetch-mutations';
import { getUser } from '@/lib/fetch-queries';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';

import { LEGAL_DETAILS } from '@/lib/legal-details';

jest.mock('@/lib/fetch-mutations', () => ({
    getUsernameEmailSuggestions: jest.fn(),
    checkUsernameOrEmailExist: jest.fn(),
}));

jest.mock('@/lib/fetch-queries', () => ({
    getUser: jest.fn(),
}));

const mockCreateSpaceRole = jest.fn();
const mockPatchUser = jest.fn();
const mockUsePatchUser = jest.fn();
jest.mock('@/lib/hooks/mutations', () => ({
    useCreateSpaceRole: () => ({ mutateAsync: mockCreateSpaceRole }),
    usePatchUser: (...args: unknown[]) => {
        mockUsePatchUser(...args);
        return { mutateAsync: mockPatchUser };
    },
}));

const mockUseSpaceMembers = jest.fn();
jest.mock('@/lib/hooks/queries', () => ({
    SPACE_MEMBERS_LIST_LIMIT: 20,
    useSpaceMembers: (...args: unknown[]) => mockUseSpaceMembers(...args),
}));

let mockIsOnline = true;
jest.mock('@/lib/hooks/useNetworkStatus', () => ({ useNetworkStatus: () => mockIsOnline }));

jest.mock('@/lib/auth/auth-context', () => ({
    useAuth: () => ({ user: { uid: 'firebase-uid-1' } }),
}));

const mockSuggestions = getUsernameEmailSuggestions as jest.Mock;
const mockCheckExists = checkUsernameOrEmailExist as jest.Mock;
const mockGetUser = getUser as jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockIsOnline = true;
    mockUseSpaceMembers.mockReturnValue({ data: { count: 0, results: [] } });
});

// â”€â”€â”€ Invite members box â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

describe('InviteMembers', () => {
    it('suggests a username regardless of the case typed', async () => {
        mockSuggestions.mockResolvedValue({ results: [{ id: 1, username: 'miggy' }] });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={1} />);

        await user.type(screen.getByRole('combobox'), 'MIGGY');

        expect(await screen.findByText('miggy')).toBeTruthy();
    });

    it('also suggests when the stored username still has uppercase letters', async () => {
        mockSuggestions.mockResolvedValue({ results: [{ id: 1, username: 'Miggy' }] });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={1} />);

        await user.type(screen.getByRole('combobox'), 'miggy');

        expect(await screen.findByText('Miggy')).toBeTruthy();
    });

    it('does not suggest usernames that do not contain what was typed', async () => {
        mockSuggestions.mockResolvedValue({
            results: [{ id: 1, username: 'miggy' }, { id: 2, username: 'zzz' }],
        });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={1} />);

        await user.type(screen.getByRole('combobox'), 'Mig');

        await screen.findByText('miggy');
        expect(screen.queryByText('zzz')).toBeNull();
    });

    it('sends the trimmed text to the suggestions endpoint', async () => {
        mockSuggestions.mockResolvedValue({ results: [] });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={1} />);

        await user.type(screen.getByRole('combobox'), '  Mig ');

        await waitFor(() => expect(mockSuggestions).toHaveBeenCalled());
        mockSuggestions.mock.calls.forEach(([searched]) => expect(searched).toBe(searched.trim()));
    });

    it('disables auto-capitalization and auto-correct on the input', () => {
        render(<InviteMembers spaceId={1} />);
        const input = screen.getByRole('combobox');
        expect(input.getAttribute('autocapitalize')).toBe('none');
        expect(input.getAttribute('autocorrect')).toBe('off');
    });

    it('submits the chosen suggestion to add the member', async () => {
        mockSuggestions.mockResolvedValue({ results: [{ id: 1, username: 'miggy' }] });
        mockCreateSpaceRole.mockResolvedValue({ id: 99 });
        const handleToastOpen = jest.fn();
        const user = userEvent.setup();
        render(<InviteMembers spaceId={7} handleToastOpen={handleToastOpen} />);

        await user.type(screen.getByRole('combobox'), 'MIG');
        await user.click(await screen.findByText('miggy'));
        await user.click(screen.getByRole('button', { name: /invite/i }));

        await waitFor(() => expect(mockCreateSpaceRole).toHaveBeenCalled());
        expect(mockCreateSpaceRole.mock.calls[0][0].formData).toMatchObject({
            username_email: 'miggy',
            space: 7,
            role: 'member',
        });
        await waitFor(() => expect(handleToastOpen).toHaveBeenCalledWith('User successfully invited!'));
    });

    it('announces the invitation email when the backend invited an email without an account', async () => {
        mockSuggestions.mockResolvedValue({ results: [] });
        mockCreateSpaceRole.mockResolvedValue({ detail: 'Invitation email sent to new@example.com', invited: true });
        const handleToastOpen = jest.fn();
        const user = userEvent.setup();
        render(<InviteMembers spaceId={7} handleToastOpen={handleToastOpen} />);

        await user.type(screen.getByRole('combobox'), 'new@example.com');
        await user.click(screen.getByRole('button', { name: /invite/i }));

        await waitFor(() =>
            expect(handleToastOpen).toHaveBeenCalledWith('Invitation email sent! They can join from the link in it.'),
        );
    });

    it('clears the previous error when a new attempt is submitted', async () => {
        mockSuggestions.mockResolvedValue({ results: [] });
        mockCreateSpaceRole.mockResolvedValueOnce({ error: 'No user found with username or email "Nobody".' });
        mockCreateSpaceRole.mockResolvedValueOnce({ id: 99 });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={7} handleToastOpen={jest.fn()} />);

        await user.type(screen.getByRole('combobox'), 'Nobody');
        await user.click(screen.getByRole('button', { name: /invite/i }));
        expect(await screen.findByText(/No user found/)).toBeTruthy();

        // the field is cleared after a submit, so the user types the next name
        await user.type(screen.getByRole('combobox'), 'Somebody');
        await user.click(screen.getByRole('button', { name: /invite/i }));
        await waitFor(() => expect(mockCreateSpaceRole).toHaveBeenCalledTimes(2));
        await waitFor(() => expect(screen.queryByText(/No user found/)).toBeNull());
    });

    it('lets the backend decide for free-typed values and shows its error', async () => {
        mockSuggestions.mockResolvedValue({ results: [] });
        mockCreateSpaceRole.mockResolvedValue({ error: 'No user found with username or email "Nobody".' });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={7} />);

        await user.type(screen.getByRole('combobox'), 'Nobody');
        await user.click(screen.getByRole('button', { name: /invite/i }));

        expect(await screen.findByText(/No user found/)).toBeTruthy();
        expect(mockCreateSpaceRole.mock.calls[0][0].formData.username_email).toBe('Nobody');
    });

    it('does not suggest users who are already members of the space, including the current user', async () => {
        mockUseSpaceMembers.mockReturnValue({
            data: {
                count: 2,
                results: [
                    { id: 1, username: 'miggy', email: 'miggy@test.com' },
                    { id: 2, username: 'admin1', email: 'admin1@test.com' },
                ],
            },
        });
        mockSuggestions.mockResolvedValue({
            results: [
                { id: 1, username: 'miggy' },
                { id: 2, username: 'admin1' },
                { id: 3, username: 'miggy2' },
            ],
        });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={1} />);

        await user.type(screen.getByRole('combobox'), 'MIG');

        expect(await screen.findByText('miggy2')).toBeTruthy();
        expect(screen.queryByText('miggy')).toBeNull();
        expect(screen.queryByText('admin1')).toBeNull();
    });

    it('rejects an existing member typed manually without calling the backend', async () => {
        mockUseSpaceMembers.mockReturnValue({
            data: {
                count: 1,
                results: [{ id: 1, username: 'miggy', email: 'miggy@test.com' }],
            },
        });
        mockSuggestions.mockResolvedValue({ results: [] });
        const user = userEvent.setup();
        render(<InviteMembers spaceId={7} />);

        await user.type(screen.getByRole('combobox'), 'miggy');
        await user.click(screen.getByRole('button', { name: /invite/i }));

        expect(await screen.findByText('User is already a member of this space.')).toBeTruthy();
        expect(mockCreateSpaceRole).not.toHaveBeenCalled();
    });
});

// â”€â”€â”€ Username setup gate (after anonymous sign-in) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

describe('UsernameSetupGate', () => {
    const TERMS = LEGAL_DETAILS.termsVersion;

    /** A device that already knows this account: username chosen and terms accepted. */
    function rememberAccount() {
        localStorage.setItem('username_configured_firebase-uid-1', 'true');
        localStorage.setItem('terms_accepted_firebase-uid-1', TERMS);
    }

    async function tickTerms(user: ReturnType<typeof userEvent.setup>) {
        await user.click(screen.getByRole('checkbox', { name: /i agree/i }));
    }

    async function renderGateNeedingSetup() {
        mockGetUser.mockResolvedValue({ username: 'fb_abcdef' });
        mockCheckExists.mockResolvedValue({ username_taken: false });
        mockPatchUser.mockResolvedValue({});
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        return (await screen.findByPlaceholderText('username')) as HTMLInputElement;
    }

    it('shows the app straight away for users that already chose a username', async () => {
        mockGetUser.mockResolvedValue({ username: 'miggy', terms_version: TERMS });
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        expect(await screen.findByText('app content')).toBeTruthy();
        expect(screen.queryByPlaceholderText('username')).toBeNull();
    });

    it('asks for a username when the backend has no user for this session yet', async () => {
        mockGetUser.mockResolvedValue({ id: null, username: null, profile_pending: true });
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        expect(await screen.findByPlaceholderText('username')).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();
    });

    it('does NOT let the user in when the account cannot be loaded, and offers to retry', async () => {
        mockGetUser.mockRejectedValueOnce(new Error('offline'));
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );

        expect(await screen.findByText(/couldn.t load your account/i)).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();

        mockGetUser.mockResolvedValue({ username: 'miggy', terms_version: TERMS });
        await userEvent.setup().click(screen.getByRole('button', { name: /try again/i }));

        expect(await screen.findByText('app content')).toBeTruthy();
        expect(mockGetUser).toHaveBeenCalledTimes(2);
    });

    it('a retry that finds no username yet shows the form', async () => {
        mockGetUser.mockRejectedValueOnce(new Error('offline'));
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        await screen.findByText(/couldn.t load your account/i);

        mockGetUser.mockResolvedValue({ username: null, profile_pending: true });
        await userEvent.setup().click(screen.getByRole('button', { name: /try again/i }));

        expect(await screen.findByPlaceholderText('username')).toBeTruthy();
    });

    it('a pending-profile answer shows the form and a later "username required" event re-checks even with a stale flag', async () => {
        rememberAccount(); // this device remembers a chosen username
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        expect(await screen.findByText('app content')).toBeTruthy();
        expect(mockGetUser).not.toHaveBeenCalled();

        // the backend no longer has that account: it refuses a request with USERNAME_REQUIRED
        mockGetUser.mockResolvedValue({ id: null, username: null, profile_pending: true });
        window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));

        expect(await screen.findByPlaceholderText('username')).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();
        expect(localStorage.getItem('username_configured_firebase-uid-1')).toBeNull();
    });

    it('does not loop when the backend keeps answering "username required" (throttled)', async () => {
        rememberAccount();
        render(
            <UsernameSetupGate>
                <div>app content</div>
            </UsernameSetupGate>,
        );
        await screen.findByText('app content');

        // the check finds a real username, so the app comes back, yet requests keep being refused
        mockGetUser.mockResolvedValue({ id: 3, username: 'miggy', terms_version: TERMS });
        window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));
        await waitFor(() => expect(mockGetUser).toHaveBeenCalledTimes(1));
        await waitFor(() => expect(localStorage.getItem('username_configured_firebase-uid-1')).toBe('true'));
        await screen.findByText('app content');

        window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));
        window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(mockGetUser).toHaveBeenCalledTimes(1);
    });

    it('says so when the user is offline, instead of leaving the button spinning, and saves once back online', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();
        mockIsOnline = false;

        await user.type(input, 'miggy');
        await tickTerms(user);
        const button = screen.getByRole('button', { name: /continue/i });
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
        await user.click(button);

        expect(await screen.findByText(/you're offline/i)).toBeTruthy();
        expect(mockPatchUser).not.toHaveBeenCalled();
        expect(screen.queryByText('app content')).toBeNull();
        // the button is usable again (no spinner), so the user can retry
        expect((screen.getByRole('button', { name: /continue/i }) as HTMLButtonElement).disabled).toBe(false);
    });

    it('saves the username straight away instead of waiting for a connection (the status can be wrong)', async () => {
        await renderGateNeedingSetup();
        expect(mockUsePatchUser).toHaveBeenCalledWith({ attemptWhenOffline: true });
    });

    it('lowercases the input and disables auto-capitalization', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();

        await user.type(input, 'MiGgY');

        await waitFor(() => expect(input.value).toBe('miggy'));
        expect(input.getAttribute('autocapitalize')).toBe('none');
    });

    it('lowercases pasted text too and tells the user usernames are lowercase', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();

        expect(screen.getByText(/usernames are lowercase/i)).toBeTruthy();
        await user.click(input);
        await user.paste('PASTED_Name');

        await waitFor(() => expect(input.value).toBe('pasted_name'));
    });

    it('checks availability and saves the lowercase username, then shows the app', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();

        await user.type(input, 'MiGgY');
        await tickTerms(user);
        const button = screen.getByRole('button', { name: /continue/i });
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
        await user.click(button);

        await waitFor(() => expect(mockPatchUser).toHaveBeenCalledWith({ username: 'miggy', terms_version: TERMS }));
        expect(mockCheckExists).toHaveBeenCalledWith('miggy', null);
        expect(await screen.findByText('app content')).toBeTruthy();
        expect(localStorage.getItem('username_configured_firebase-uid-1')).toBe('true');
    });

    it('does not save a username that is already taken', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();
        mockCheckExists.mockResolvedValue({ username_taken: true });

        await user.type(input, 'Miggy');
        await user.tab();

        expect(await screen.findByText('Username is already taken')).toBeTruthy();
        expect((screen.getByRole('button', { name: /continue/i }) as HTMLButtonElement).disabled).toBe(true);
        expect(mockPatchUser).not.toHaveBeenCalled();
    });

    it('shows why a username is taken while typing, before leaving the field', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();
        mockCheckExists.mockResolvedValue({ username_taken: true });

        await user.type(input, 'miggy');

        expect(await screen.findByText('Username is already taken')).toBeTruthy();
    });

    it('waits for a pause in typing before checking availability, and checks only the final name', async () => {
        jest.useFakeTimers();
        try {
            const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
            const input = await renderGateNeedingSetup();

            await user.type(input, 'miggy');
            expect(mockCheckExists).not.toHaveBeenCalled();

            await act(async () => {
                jest.advanceTimersByTime(300);
            });
            await waitFor(() => expect(mockCheckExists).toHaveBeenCalledTimes(1));
            expect(mockCheckExists).toHaveBeenCalledWith('miggy', null);
        } finally {
            jest.useRealTimers();
        }
    });

    it('rejects names starting with fb_ whatever the case typed', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();

        await user.type(input, 'FB_sneaky');
        await user.tab();

        expect(await screen.findByText('Username cannot start with "fb_"')).toBeTruthy();
    });

    it('shows the backend error and keeps the form when saving fails', async () => {
        const user = userEvent.setup();
        const input = await renderGateNeedingSetup();
        mockPatchUser.mockResolvedValue({ error: 'Something went wrong' });

        await user.type(input, 'miggy');
        await tickTerms(user);
        const button = screen.getByRole('button', { name: /continue/i });
        await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false));
        await user.click(button);

        expect(await screen.findByText('Something went wrong')).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();
    });
});
