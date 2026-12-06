/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PendingInvitesList } from '@/components/shared/SpaceMembers/pending-invites-list';

const mockUsePendingInvites = jest.fn();
const mockRevoke = jest.fn();
jest.mock('@/lib/hooks/queries', () => ({
    usePendingInvites: (...args: unknown[]) => mockUsePendingInvites(...args),
}));
jest.mock('@/lib/hooks/mutations', () => ({
    useRevokePendingInvite: () => ({ mutateAsync: mockRevoke, isPending: false }),
}));
// The real form pulls in an svg and Formik; only its contract with the list matters here.
jest.mock('@/components/shared/WarningConfirmationForm/warning-confirmation-form', () => ({
    WarningConfirmationForm: ({ warningMessage, submitButtonText, onConfirm, handleCloseDialog }: any) => (
        <div>
            <p>{warningMessage}</p>
            <button
                onClick={async () => {
                    const response = await onConfirm();
                    if (!response?.error) handleCloseDialog?.();
                }}
            >
                {submitButtonText}
            </button>
        </div>
    ),
}));

const inDays = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000 + 60_000).toISOString();

const mine = { id: 1, email: 'mine@test.com', invited_by_username: 'bob', created_at: '2025-01-01T00:00:00Z', expires_at: inDays(3), can_revoke: true };
const theirs = { id: 2, email: 'theirs@test.com', invited_by_username: 'alice', created_at: '2025-01-01T00:00:00Z', expires_at: inDays(6), can_revoke: false };

const withInvites = (...results: unknown[]) =>
    mockUsePendingInvites.mockReturnValue({ data: { count: results.length, next: null, previous: null, results } });

beforeEach(() => {
    jest.clearAllMocks();
    mockRevoke.mockResolvedValue({});
});

describe('PendingInvitesList', () => {
    it('renders nothing while loading and when there are no pending invitations', () => {
        mockUsePendingInvites.mockReturnValue({ data: undefined });
        const { container, unmount } = render(<PendingInvitesList spaceId={7} />);
        expect(container.textContent).toBe('');
        unmount();

        withInvites();
        const second = render(<PendingInvitesList spaceId={7} />);
        expect(screen.queryByText(/Pending invitations/)).toBeNull();
        expect(second.container.textContent).toBe('');
    });

    it('asks for the invites of the given space', () => {
        withInvites(mine);
        render(<PendingInvitesList spaceId={7} />);
        expect(mockUsePendingInvites).toHaveBeenCalledWith(7);
    });

    it('lists the invitations with who sent them and when they expire', () => {
        withInvites(mine, theirs);
        render(<PendingInvitesList spaceId={7} />);

        expect(screen.getByText('Pending invitations (2)')).toBeTruthy();
        expect(screen.getByText('mine@test.com')).toBeTruthy();
        expect(screen.getByText('Invited by bob · Expires in 3 days')).toBeTruthy();
        expect(screen.getByText('theirs@test.com')).toBeTruthy();
        expect(screen.getByText('Invited by alice · Expires in 6 days')).toBeTruthy();
    });

    it('only offers the cancel button on the invitations the user can revoke', () => {
        withInvites(mine, theirs);
        render(<PendingInvitesList spaceId={7} />);

        expect(screen.getByLabelText('Cancel invitation for mine@test.com')).toBeTruthy();
        expect(screen.queryByLabelText('Cancel invitation for theirs@test.com')).toBeNull();
    });

    it('does not break when the inviter account no longer exists', () => {
        withInvites({ ...mine, invited_by_username: null });
        render(<PendingInvitesList spaceId={7} />);
        expect(screen.getByText('Expires in 3 days')).toBeTruthy();
    });

    it('asks for confirmation, then revokes the invitation and confirms with a toast', async () => {
        withInvites(mine);
        render(<PendingInvitesList spaceId={7} />);
        const user = userEvent.setup();

        await user.click(screen.getByLabelText('Cancel invitation for mine@test.com'));
        const dialog = await screen.findByRole('dialog');
        expect(within(dialog).getByText(/Cancel the invitation sent to mine@test.com/)).toBeTruthy();
        expect(mockRevoke).not.toHaveBeenCalled();

        await user.click(within(dialog).getByRole('button', { name: 'Cancel Invitation' }));

        await waitFor(() => expect(mockRevoke).toHaveBeenCalledWith({ inviteId: 1 }));
        expect(await screen.findByText('Invitation cancelled.')).toBeTruthy();
    });

    it('does not show the success toast when the backend refuses the revoke', async () => {
        mockRevoke.mockResolvedValue({ error: 'This invitation is no longer pending.' });
        withInvites(mine);
        render(<PendingInvitesList spaceId={7} />);
        const user = userEvent.setup();

        await user.click(screen.getByLabelText('Cancel invitation for mine@test.com'));
        const dialog = await screen.findByRole('dialog');
        await user.click(within(dialog).getByRole('button', { name: 'Cancel Invitation' }));

        await waitFor(() => expect(mockRevoke).toHaveBeenCalled());
        expect(screen.queryByText('Invitation cancelled.')).toBeNull();
        // the dialog stays open so the user can see the form's error
        expect(screen.getByRole('dialog')).toBeTruthy();
    });
});
