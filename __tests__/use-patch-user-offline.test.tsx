/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { usePatchUser } from '@/lib/hooks/mutations';

const mockPatchUser = jest.fn();
jest.mock('@/lib/fetch-mutations', () => ({
    patchUser: (...args: unknown[]) => mockPatchUser(...args),
    createSpace: jest.fn(),
    patchSpace: jest.fn(),
    createHabit: jest.fn(),
    patchHabit: jest.fn(),
    deleteHabit: jest.fn(),
    createSpaceRole: jest.fn(),
    revokePendingInvite: jest.fn(),
    deleteSpaceRole: jest.fn(),
    removeUserFromSpace: jest.fn(),
    updateSpaceRole: jest.fn(),
    addCheckmark: jest.fn(),
    deleteCheckmark: jest.fn(),
}));

function render(options?: { attemptWhenOffline?: boolean }) {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return renderHook(() => usePatchUser(options), { wrapper });
}

beforeEach(() => {
    jest.clearAllMocks();
    mockPatchUser.mockResolvedValue({ id: 1, username: 'miggy' });
    onlineManager.setOnline(false);
});

afterEach(() => onlineManager.setOnline(true));

describe('usePatchUser while offline', () => {
    it('by default waits for the connection instead of saving (the save is paused)', async () => {
        const { result } = render();

        act(() => {
            result.current.mutate({ username: 'miggy' });
        });

        await waitFor(() => expect(result.current.isPaused).toBe(true));
        expect(mockPatchUser).not.toHaveBeenCalled();
    });

    it('with attemptWhenOffline it tries right away', async () => {
        const { result } = render({ attemptWhenOffline: true });

        await act(async () => {
            await result.current.mutateAsync({ username: 'miggy' });
        });

        expect(mockPatchUser).toHaveBeenCalledWith({ username: 'miggy' });
        expect(result.current.isPaused).toBe(false);
    });
});
