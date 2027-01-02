/**
 * @jest-environment jsdom
 */
import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemberProfileModal } from '@/components/shared/SpaceMembers/member-profile-modal';
import { ReportButton } from '@/components/shared/Report/report-button';
import { MemberT } from '@/lib/types-and-constants';

const mockCreateReport = jest.fn();
const mockToastSuccess = jest.fn();
jest.mock('@/lib/hooks/mutations', () => ({
    useCreateReport: () => ({ mutateAsync: mockCreateReport, isPending: false }),
    useBlockUser: () => ({ mutateAsync: jest.fn(), isPending: false }),
    useUnblockUser: () => ({ mutateAsync: jest.fn(), isPending: false }),
}));
jest.mock('@/lib/hooks/queries', () => ({
    useUser: () => ({ data: { id: 1 } }),
    useBlockedUsers: () => ({ data: [] }),
    useMemberPublicStats: () => ({ data: undefined, isLoading: false, isError: false }),
}));
jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: (...args: unknown[]) => mockToastSuccess(...args) } }));
jest.mock('@/components/profile/XPCard/xp-card', () => ({ XPCardContent: () => null }));
jest.mock('@/components/shared/UserAvatar/user-avatar', () => ({ __esModule: true, default: () => <span>avatar</span> }));
jest.mock('@/public/images/spaces/leave-space-warning.svg', () => ({ src: '/warning.svg' }));

beforeEach(() => jest.clearAllMocks());
afterEach(cleanup);

const sendButton = () => screen.getByRole('button', { name: /send report/i }) as HTMLButtonElement;

async function openForm() {
    const user = userEvent.setup();
    render(<ReportButton targetType="habit" targetId={9} />);
    await user.click(screen.getByRole('button', { name: 'Report habit' }));
    return user;
}

describe('reporting', () => {
    it('needs a reason, then sends the report and closes', async () => {
        mockCreateReport.mockResolvedValue({ id: 1 });
        const user = await openForm();
        expect(sendButton().disabled).toBe(true);

        await user.click(screen.getByRole('radio', { name: 'Hate speech' }));
        await user.click(screen.getByLabelText(/details/i));
        await user.paste('  look at this  '); // pasted: typing each key is slow enough to time out on a busy machine
        await user.click(sendButton());

        expect(mockCreateReport).toHaveBeenCalledWith({ target_type: 'habit', target_id: 9, reason: 'hate', details: 'look at this' });
        await waitFor(() => expect(screen.queryByRole('button', { name: /send report/i })).toBeNull());
        expect(mockToastSuccess).toHaveBeenCalled();
    });

    it('keeps the form and says why when it cannot be sent', async () => {
        mockCreateReport.mockResolvedValue({ error: 'Too many reports sent. Please try again later.' });
        const user = await openForm();

        await user.click(screen.getByRole('radio', { name: 'Something else' }));
        await user.click(sendButton());

        expect(await screen.findByText('Too many reports sent. Please try again later.')).toBeTruthy();
        expect(sendButton()).toBeTruthy();
        expect(mockToastSuccess).not.toHaveBeenCalled();
    });
});

describe('member profile', () => {
    const member = (id: number) => ({ id, username: `user${id}`, name: null }) as unknown as MemberT;

    it('offers to report or block another member', () => {
        render(<MemberProfileModal member={member(2)} open onClose={jest.fn()} />);

        expect(screen.getByRole('button', { name: 'Report user' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Block user' })).toBeTruthy();
    });

    it('does not offer to report or block yourself', () => {
        render(<MemberProfileModal member={member(1)} open onClose={jest.fn()} />);

        expect(screen.queryByRole('button', { name: 'Report user' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Block user' })).toBeNull();
    });
});
