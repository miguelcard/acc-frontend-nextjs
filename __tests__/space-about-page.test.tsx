/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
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

const mockPatchSpace = jest.fn();
jest.mock('@/lib/hooks/mutations', () => ({
    usePatchSpace: () => ({ mutateAsync: mockPatchSpace }),
}));

jest.mock('@/components/space/MoreOptionsMenu/change-avatar', () => ({ ChangeAvatar: () => <div>change avatar form</div> }));
jest.mock('@/components/space/MoreOptionsMenu/edit-space-title', () => ({ EditSpaceTitle: () => <div>edit title form</div> }));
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
    mockPatchSpace.mockResolvedValue({ ...space });
});

/** Renders the page as a plain member and starts editing by tapping the given text. */
async function startEditing(shownText: string) {
    mockUseIsSpaceAdmin.mockReturnValue(false);
    render(<SpaceAboutClient />);
    const user = userEvent.setup();
    await user.click(screen.getByText(shownText));
    return user;
}

const nameField = () => screen.getByRole('textbox', { name: 'Space name' }) as HTMLTextAreaElement;
const descriptionField = () => screen.getByRole('textbox', { name: 'Space description' }) as HTMLTextAreaElement;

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

describe('SpaceAboutClient in-place editing', () => {
    it('turns the title into a focused field, without a dialog, when the pencil is clicked', async () => {
        mockUseIsSpaceAdmin.mockReturnValue(false);
        render(<SpaceAboutClient />);

        await userEvent.setup().click(screen.getByLabelText('Rename space'));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(nameField().value).toBe('Gym Buddies');
        expect(document.activeElement).toBe(nameField());
        expect(nameField().selectionStart).toBe('Gym Buddies'.length);
    });

    it('saves the trimmed name on Enter and goes back to showing text', async () => {
        const user = await startEditing('Gym Buddies');

        await user.clear(nameField());
        await user.type(nameField(), '  Early Birds {Enter}');

        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
        expect(mockPatchSpace).toHaveBeenCalledWith({ formData: { name: 'Early Birds' }, id: 7 });
    });

    it('saves the description with the Save button, keeping line breaks', async () => {
        const user = await startEditing('We lift together');

        await user.type(descriptionField(), '{Enter}Every morning');
        expect(mockPatchSpace).not.toHaveBeenCalled();
        await user.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
        expect(mockPatchSpace).toHaveBeenCalledWith({ formData: { description: 'We lift together\nEvery morning' }, id: 7 });
    });

    it('allows emptying the description', async () => {
        const user = await startEditing('We lift together');

        await user.clear(descriptionField());
        await user.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(mockPatchSpace).toHaveBeenCalledWith({ formData: { description: '' }, id: 7 }));
    });

    it('discards the draft on Cancel and on Escape', async () => {
        const user = await startEditing('Gym Buddies');

        await user.type(nameField(), ' 2');
        await user.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(screen.queryByRole('textbox')).toBeNull();

        await user.click(screen.getByText('Gym Buddies'));
        expect(nameField().value).toBe('Gym Buddies');
        await user.type(nameField(), ' 3{Escape}');

        expect(screen.queryByRole('textbox')).toBeNull();
        expect(mockPatchSpace).not.toHaveBeenCalled();
    });

    it('closes without a request when nothing changed', async () => {
        const user = await startEditing('Gym Buddies');

        await user.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull());
        expect(mockPatchSpace).not.toHaveBeenCalled();
    });

    it('does not save a blank name', async () => {
        const user = await startEditing('Gym Buddies');

        await user.clear(nameField());
        await user.type(nameField(), '   {Enter}');

        expect((await screen.findByRole('alert')).textContent).toBe('Space name is required');
        expect(mockPatchSpace).not.toHaveBeenCalled();
    });

    it('does not save a description over the limit', async () => {
        const user = await startEditing('We lift together');

        await user.clear(descriptionField());
        await user.click(descriptionField());
        await user.paste('a'.repeat(221));
        await user.click(screen.getByRole('button', { name: 'Save' }));

        expect((await screen.findByRole('alert')).textContent).toBe('A maximum of 220 characters is allowed');
        expect(screen.getByText('221/220')).toBeTruthy();
        expect(mockPatchSpace).not.toHaveBeenCalled();
    });

    it('keeps the draft and shows a message when saving fails', async () => {
        mockPatchSpace.mockResolvedValue({ error: 'nope' });
        const user = await startEditing('Gym Buddies');

        await user.type(nameField(), ' 2{Enter}');

        expect((await screen.findByRole('alert')).textContent).toBe('Unable to update the space name. Please try again later.');
        expect(nameField().value).toBe('Gym Buddies 2');
    });

    it('scrolls the editor above the on-screen keyboard when it opens', async () => {
        const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0 });
        Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
        const scrollIntoView = jest.fn();
        Element.prototype.scrollIntoView = scrollIntoView;
        jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ bottom: 600 } as DOMRect);

        await startEditing('We lift together');
        expect(scrollIntoView).not.toHaveBeenCalled();

        document.body.classList.add('keyboard-open');
        viewport.height = 450;
        viewport.dispatchEvent(new Event('resize'));
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'smooth' });

        document.body.classList.remove('keyboard-open');
        jest.restoreAllMocks();
        Reflect.deleteProperty(window, 'visualViewport');
        Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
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
