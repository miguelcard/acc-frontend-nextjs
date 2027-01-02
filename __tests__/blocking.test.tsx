/**
 * @jest-environment jsdom
 */
import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BlockedUsers } from '@/components/profile/BlockedUsers/blocked-users';
import { BlockButton } from '@/components/shared/Block/block-button';
import { getApiErrorMessage } from '@/lib/utils/utils';

const mockBlockedUsers = jest.fn();
const mockBlock = jest.fn();
const mockUnblock = jest.fn();
jest.mock('@/lib/hooks/queries', () => ({ useBlockedUsers: () => mockBlockedUsers() }));
jest.mock('@/lib/hooks/mutations', () => ({
    useBlockUser: () => ({ mutateAsync: mockBlock, isPending: false }),
    useUnblockUser: () => ({ mutateAsync: mockUnblock, isPending: false }),
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock('@/components/shared/UserAvatar/user-avatar', () => ({ __esModule: true, default: () => <span>avatar</span> }));
jest.mock('@/public/images/spaces/leave-space-warning.svg', () => ({ src: '/warning.svg' }));
// lib/utils transitively initialises the real Firebase SDK, which the code under test never touches
jest.mock('@/lib/firebase', () => ({ app: {}, auth: {} }));
jest.mock('@/lib/auth/firebase-auth', () => ({}));

const pest = { id: 7, username: 'pest', name: null, avatar_seed: null };

beforeEach(() => {
    jest.clearAllMocks();
    mockBlockedUsers.mockReturnValue({ data: [], isError: false });
    mockBlock.mockResolvedValue({});
    mockUnblock.mockResolvedValue({});
});
afterEach(cleanup);

describe('BlockButton', () => {
    it('explains what blocking does and only blocks after confirming', async () => {
        const user = userEvent.setup();
        render(<BlockButton userId={7} username="pest" />);

        await user.click(screen.getByRole('button', { name: 'Block user' }));
        expect(screen.getByText(/still see each other in spaces you already share/i)).toBeTruthy();
        expect(mockBlock).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: 'Block' }));

        await waitFor(() => expect(mockBlock).toHaveBeenCalledWith(7));
    });

    it('offers to unblock somebody already blocked', async () => {
        mockBlockedUsers.mockReturnValue({ data: [pest], isError: false });
        render(<BlockButton userId={7} username="pest" />);

        await userEvent.setup().click(screen.getByRole('button', { name: 'Unblock user' }));

        expect(mockUnblock).toHaveBeenCalledWith(7);
        expect(screen.queryByRole('button', { name: 'Block user' })).toBeNull();
    });

    it('shows neither action while it is unknown whether there is a block', () => {
        mockBlockedUsers.mockReturnValue({ data: undefined, isError: false });
        render(<BlockButton userId={7} username="pest" />);

        expect(screen.queryByRole('button')).toBeNull();
    });
});

describe('BlockedUsers list', () => {
    const open = async () => {
        const user = userEvent.setup();
        render(<BlockedUsers />);
        await user.click(screen.getByRole('button', { name: 'Blocked users' }));
        return user;
    };

    it('lists the blocked users and unblocks them', async () => {
        mockBlockedUsers.mockReturnValue({ data: [pest], isError: false });
        const user = await open();

        expect(screen.getByText('pest')).toBeTruthy();
        await user.click(screen.getByRole('button', { name: 'Unblock' }));

        expect(mockUnblock).toHaveBeenCalledWith(7);
    });

    it('says when there is nobody', async () => {
        await open();

        expect(screen.getByText(/haven.t blocked anyone/i)).toBeTruthy();
    });
});

it('shows the wording the backend chose when somebody cannot be added', () => {
    const detail = 'You have blocked this user. Unblock them to add them.';

    expect(getApiErrorMessage({ status: 400, detail, error: { code: 'USER_CANNOT_BE_ADDED' } })).toBe(detail);
});
