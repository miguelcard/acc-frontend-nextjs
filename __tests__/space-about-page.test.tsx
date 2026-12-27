/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SpaceAboutClient from '@/app/(authenticated-pages)/spaces/[...slug]/about-page';
import { MoreOptionsMenu } from '@/components/space/MoreOptionsMenu/more-options-menu';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
    useRouter: () => ({ push: mockPush, back: jest.fn() }),
    usePathname: () => '/spaces/7/about',
}));

jest.mock('@/lib/auth/auth-context', () => ({
    useAuth: () => ({ loading: false, user: { uid: 'x' } }),
}));

const mockUseSpace = jest.fn();
const mockUseIsSpaceAdmin = jest.fn();
jest.mock('@/lib/hooks/queries', () => ({
    SPACE_MEMBERS_LIST_LIMIT: 20,
    useSpace: (...args: unknown[]) => mockUseSpace(...args),
    useIsSpaceAdmin: (...args: unknown[]) => mockUseIsSpaceAdmin(...args),
    useSpaceMembers: () => ({
        isLoading: false,
        data: {
            count: 2,
            results: [
                { id: 1, username: 'alice', name: 'Alice', avatar_seed: null, spacerole: { role: 'admin' } },
                { id: 2, username: 'bob', name: 'Bob', avatar_seed: null, spacerole: { role: 'member' } },
            ],
        },
    }),
}));

jest.mock('@/components/space/MoreOptionsMenu/change-avatar', () => ({ ChangeAvatar: () => <div>change avatar form</div> }));
jest.mock('@/components/space/MoreOptionsMenu/edit-space-title', () => ({ EditSpaceTitle: () => <div>edit title form</div> }));
jest.mock('@/components/space/MoreOptionsMenu/edit-space-description', () => ({ EditSpaceDescription: () => <div>edit description form</div> }));
jest.mock('@/components/space/MoreOptionsMenu/invite-members', () => ({ InviteMembers: () => <div>invite form</div> }));
jest.mock('@/components/space/MoreOptionsMenu/leave-space', () => ({ LeaveSpace: () => <div>leave form</div> }));
jest.mock('@/components/shared/UserAvatar/user-avatar', () => ({ __esModule: true, default: () => <span>avatar</span> }));
jest.mock('@/components/shared/SpaceMembers/member-profile-modal', () => ({ MemberProfileModal: () => null }));
jest.mock('@/components/shared/SpaceMembers/pending-invites-list', () => ({ PendingInvitesList: () => null }));
jest.mock('@/components/shared/space-icon', () => ({ SpaceIconLogic: () => <span>icon</span> }));

const space = { id: 7, name: 'Gym Buddies', description: 'We lift together', icon_alias: 'rocket' };

beforeEach(() => {
    jest.clearAllMocks();
    mockUseSpace.mockReturnValue({ data: space, isLoading: false, isError: false });
});

describe('SpaceAboutClient', () => {
    it('shows the title, description and members, with edit controls for every member', () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);

        expect(screen.getByText('Gym Buddies')).toBeTruthy();
        expect(screen.getByText('We lift together')).toBeTruthy();
        expect(screen.getByText('alice')).toBeTruthy();
        expect(screen.getByText('Admin')).toBeTruthy();
        expect(screen.getByLabelText('Change avatar')).toBeTruthy();
        expect(screen.getByLabelText('Rename space')).toBeTruthy();
        expect(screen.getByLabelText('Edit description')).toBeTruthy();
        expect(screen.getByLabelText('Invite member')).toBeTruthy();
    });

    it('opens the matching edit form when a pencil is clicked', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);
        const user = userEvent.setup();

        await user.click(screen.getByLabelText('Edit description'));
        expect(await screen.findByText('edit description form')).toBeTruthy();
    });

    it('opens the rename form when the space title text is clicked', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);
        const user = userEvent.setup();

        await user.click(screen.getByText('Gym Buddies'));
        expect(await screen.findByText('edit title form')).toBeTruthy();
    });

    it('opens the description edit form when the about text is clicked', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);
        const user = userEvent.setup();

        await user.click(screen.getByText('We lift together'));
        expect(await screen.findByText('edit description form')).toBeTruthy();
    });

    it('opens the invite form only after clicking the plus button', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);
        const user = userEvent.setup();

        expect(screen.queryByText('invite form')).toBeNull();
        await user.click(screen.getByLabelText('Invite member'));
        expect(await screen.findByText('invite form')).toBeTruthy();
    });

    it('shows an empty description placeholder when the space has no description', () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        mockUseSpace.mockReturnValue({ data: { ...space, description: '' }, isLoading: false, isError: false });
        render(<SpaceAboutClient />);

        expect(screen.getByText('No description yet.')).toBeTruthy();
    });

    it('only offers "Manage members" to admins, linking to the members page', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        const { unmount } = render(<SpaceAboutClient />);
        expect(screen.queryByRole('button', { name: 'Manage members' })).toBeNull();
        unmount();

        mockUseIsSpaceAdmin.mockReturnValue(true);
        render(<SpaceAboutClient />);
        await userEvent.setup().click(screen.getByRole('button', { name: 'Manage members' }));
        expect(mockPush).toHaveBeenCalledWith('/spaces/7/members');
    });
});

describe('MoreOptionsMenu', () => {
    it('has an "About space" entry that navigates to the about page', async () => {
        render(<MoreOptionsMenu space={space} />);
        const user = userEvent.setup();

        await user.click(screen.getByLabelText('More options'));
        expect(screen.queryByText('Space description')).toBeNull();
        await user.click(await screen.findByText('About space'));

        expect(mockPush).toHaveBeenCalledWith('/spaces/7/about');
    });
});
