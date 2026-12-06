/**
 * @jest-environment jsdom
 */
import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useUser } from '@/lib/hooks/queries';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';

const mockGetUser = jest.fn();
jest.mock('@/lib/fetch-queries', () => ({
    getUser: (...args: unknown[]) => mockGetUser(...args),
    getSpace: jest.fn(),
    getUserSpaces: jest.fn(),
    getUsersFromSpace: jest.fn(),
    getAllUserRecurrentHabits: jest.fn(),
    getXPStats: jest.fn(),
    getMemberPublicStats: jest.fn(),
    getPendingInvites: jest.fn(),
}));
jest.mock('@/lib/fetch-mutations', () => ({ getAllHabitsAndCheckmarksFromSpace: jest.fn() }));
jest.mock('@/lib/auth/auth-context', () => ({
    useAuth: () => ({ loading: false, user: { uid: 'firebase-uid-1' } }),
}));

function renderUseUser() {
    const client = new QueryClient({ defaultOptions: { queries: { retryDelay: 1 } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return renderHook(() => useUser(), { wrapper });
}

let listener: jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
    listener = jest.fn();
    window.addEventListener(USERNAME_REQUIRED_EVENT, listener);
});

afterEach(() => window.removeEventListener(USERNAME_REQUIRED_EVENT, listener));

describe('useUser', () => {
    it('returns the profile of a user that has one', async () => {
        mockGetUser.mockResolvedValue({ id: 3, username: 'miggy' });
        const { result } = renderUseUser();

        await waitFor(() => expect(result.current.data).toEqual({ id: 3, username: 'miggy' }));
        expect(listener).not.toHaveBeenCalled();
    });

    it('never exposes a pending profile as data (pages would crash on its missing username)', async () => {
        mockGetUser.mockResolvedValue({ id: null, username: null, profile_pending: true });
        const { result } = renderUseUser();

        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(result.current.data).toBeUndefined();
    });

    it('tells the username gate to ask for a username, and does not retry', async () => {
        mockGetUser.mockResolvedValue({ id: null, username: null, profile_pending: true });
        const { result } = renderUseUser();

        await waitFor(() => expect(result.current.isError).toBe(true));
        expect(listener).toHaveBeenCalledTimes(1);
        expect(mockGetUser).toHaveBeenCalledTimes(1);
    });

    it('still retries once on an ordinary failure', async () => {
        mockGetUser.mockRejectedValueOnce(new Error('network')).mockResolvedValue({ id: 3, username: 'miggy' });
        const { result } = renderUseUser();

        await waitFor(() => expect(result.current.data).toEqual({ id: 3, username: 'miggy' }));
        expect(mockGetUser).toHaveBeenCalledTimes(2);
        expect(listener).not.toHaveBeenCalled();
    });
});
