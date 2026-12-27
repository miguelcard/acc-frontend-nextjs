/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

jest.mock('@/public/images/spaces/create-habit-hand.svg', () => ({ src: '/create-habit-hand.svg' }));

const mockSuggestions = jest.fn();
jest.mock('@/lib/fetch-mutations', () => ({
    getUsernameEmailSuggestions: (...args: unknown[]) => mockSuggestions(...args),
}));

const mockCreateSpaceRole = jest.fn();
const mockCreateHabit = jest.fn();
jest.mock('@/lib/hooks/mutations', () => ({
    useCreateSpaceRole: () => ({ mutateAsync: mockCreateSpaceRole }),
    useCreateHabit: () => ({ mutateAsync: mockCreateHabit }),
}));

jest.mock('@/lib/hooks/queries', () => ({
    SPACE_MEMBERS_LIST_LIMIT: 20,
    useSpaceMembers: () => ({ data: { count: 0, results: [] } }),
}));

import CreateHabitAndInviteMembersModals from '@/components/space/CreateHabitModal/create-habit-modal';

beforeEach(() => {
    jest.clearAllMocks();
});

describe('CreateHabitAndInviteMembersModals invite feedback', () => {
    it('shows a success toast after inviting an existing user by username', async () => {
        mockSuggestions.mockResolvedValue({ results: [{ id: 1, username: 'miggy' }] });
        mockCreateSpaceRole.mockResolvedValue({ id: 99 });
        const user = userEvent.setup();
        render(<CreateHabitAndInviteMembersModals spaceId={7} isFirstSpaceHabit={true} />);

        await user.click(screen.getByRole('button', { name: /invite members/i }));
        await user.type(await screen.findByRole('combobox'), 'MIG');
        await user.click(await screen.findByText('miggy'));
        await user.click(screen.getByRole('button', { name: 'Invite' }));

        expect(await screen.findByText('User successfully invited!')).toBeTruthy();
        expect(mockCreateSpaceRole).toHaveBeenCalled();
        expect(mockCreateSpaceRole.mock.calls[0][0].formData).toMatchObject({
            username_email: 'miggy',
            space: 7,
            role: 'member',
        });
    });

    it('shows the invitation email toast when the backend sent an invite', async () => {
        mockSuggestions.mockResolvedValue({ results: [] });
        mockCreateSpaceRole.mockResolvedValue({
            detail: 'Invitation email sent to new@example.com',
            invited: true,
        });
        const user = userEvent.setup();
        render(<CreateHabitAndInviteMembersModals spaceId={7} isFirstSpaceHabit={true} />);

        await user.click(screen.getByRole('button', { name: /invite members/i }));
        await user.type(await screen.findByRole('combobox'), 'new@example.com');
        await user.click(screen.getByRole('button', { name: 'Invite' }));

        expect(
            await screen.findByText('Invitation email sent! They can join once they create an account.'),
        ).toBeTruthy();
    });
});
