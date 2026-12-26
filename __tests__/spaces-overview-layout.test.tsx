/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import SpacesOverview from '@/components/spaces/SpacesOverview/spaces-overview';

const mockUseUserSpaces = jest.fn();
jest.mock('@/lib/hooks/queries', () => ({
    useUserSpaces: () => mockUseUserSpaces(),
}));

jest.mock('@/public/images/spaces/spaces-intro.png', () => ({ src: '/spaces-intro.png' }));

jest.mock('@/components/spaces/SpacesOverview/single-space-card', () => ({
    CustomCard: ({ space, children }: any) => (
        <div data-testid={`space-card-${space.id}`}>{children}</div>
    ),
}));

jest.mock('@/components/spaces/SpacesOverview/space-users-information', () => ({
    SpaceDefaultDescription: () => null,
}));

jest.mock('@/components/shared/SpaceMembers/space-members', () => ({
    AvatarsGroup: () => null,
    MembersList: () => null,
}));

jest.mock('@/components/shared/SpaceMembers/clickable-avatars-group', () => ({
    ClickableAvatarsGroup: ({ children }: any) => <>{children}</>,
}));

const makeSpace = (id: number) => ({
    id,
    name: `Space ${id}`,
    description: '',
    icon_alias: 'rocket',
});

function mockSpaces(count: number) {
    mockUseUserSpaces.mockReturnValue({
        data: { results: Array.from({ length: count }, (_, i) => makeSpace(i + 1)) },
        isLoading: false,
        isError: false,
        refetch: jest.fn(),
    });
}

beforeEach(() => {
    jest.clearAllMocks();
});

describe('SpacesOverview layout', () => {
    it('fills the row with a single space', () => {
        mockSpaces(1);
        render(<SpacesOverview />);

        const gridItem = screen.getByTestId('space-card-1').parentElement!;
        expect(gridItem.className).toMatch(/MuiGrid-grid-xs-12/);
        expect(gridItem.className).toMatch(/MuiGrid-grid-md-12/);
        expect(gridItem.className).toMatch(/MuiGrid-grid-lg-12/);

        const gridContainer = gridItem.parentElement!;
        expect(gridContainer.className).toMatch(/MuiGrid-container/);
        expect(window.getComputedStyle(gridContainer).width).toBe('100%');
    });

    it('keeps multiple spaces in two columns on tablet and desktop', () => {
        mockSpaces(2);
        render(<SpacesOverview />);

        const firstGridItem = screen.getByTestId('space-card-1').parentElement!;
        const secondGridItem = screen.getByTestId('space-card-2').parentElement!;
        for (const item of [firstGridItem, secondGridItem]) {
            expect(item.className).toMatch(/MuiGrid-grid-xs-12/);
            expect(item.className).toMatch(/MuiGrid-grid-md-6/);
            expect(item.className).toMatch(/MuiGrid-grid-lg-6/);
        }
    });
});
