/**
 * Query hooks — wrap every read operation (GET) with caching,
 * deduplication, and automatic refetching via React Query.
 */
'use client';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { getUser, getSpace, getUserSpaces, getUsersFromSpace, getAllUserRecurrentHabits, getXPStats, getMemberPublicStats, getPendingInvites, getBlockedUsers } from '@/lib/fetch-queries';
import { getAllHabitsAndCheckmarksFromSpace } from '@/lib/fetch-mutations';
import { useAuth } from '@/lib/auth/auth-context';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';

// ────────────────────────────────────────────────────────────
// User
// ────────────────────────────────────────────────────────────

/** The backend has no user for this session yet (no username chosen): there is no profile to show. */
const USERNAME_REQUIRED_ERROR_CODE = 'USERNAME_REQUIRED';

function usernameRequiredError(): Error {
    // a code instead of an Error subclass: `instanceof` is unreliable for subclasses of Error on older JS targets
    return Object.assign(new Error('Username required'), { code: USERNAME_REQUIRED_ERROR_CODE });
}

function isUsernameRequiredError(error: unknown): boolean {
    return (error as { code?: string } | null)?.code === USERNAME_REQUIRED_ERROR_CODE;
}

/**
 * Loads the profile of the signed-in user. When the backend answers that the profile is still pending it is
 * NOT returned as data (pages would crash on its missing username): the username gate is told to ask for one,
 * and the query fails instead.
 */
async function getProfile() {
    const user = await getUser();
    if (user?.profile_pending) {
        if (typeof window !== 'undefined') window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));
        throw usernameRequiredError();
    }
    return user;
}

export function useUser() {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.user,
        queryFn: getProfile,
        enabled: !authLoading && !!firebaseUser,
        staleTime: 5 * 60 * 1000, // 5 minutes
        // a missing username will not fix itself by asking again
        retry: (failureCount, error) => !isUsernameRequiredError(error) && failureCount < 1,
    });
}

// ────────────────────────────────────────────────────────────
// Spaces
// ────────────────────────────────────────────────────────────
export function useUserSpaces() {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.spaces,
        queryFn: getUserSpaces,
        enabled: !authLoading && !!firebaseUser,
        staleTime: 2 * 60 * 1000,
    });
}

export function useSpace(id: number) {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.space(id),
        queryFn: () => getSpace(id),
        enabled: !authLoading && !!firebaseUser && id > 0,
        staleTime: 2 * 60 * 1000,
    });
}

// ────────────────────────────────────────────────────────────
// Space members
// ────────────────────────────────────────────────────────────
export function useSpaceMembers(spaceId: number, limit: number) {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.spaceMembers(spaceId, limit),
        queryFn: () => getUsersFromSpace(spaceId, limit),
        enabled: !authLoading && !!firebaseUser && spaceId > 0,
        staleTime: 2 * 60 * 1000,
    });
}

/** Number of members fetched for the member lists, shared so the React Query cache entry is reused. */
export const SPACE_MEMBERS_LIST_LIMIT = 20;

/**
 * Pending invitations of a space (unaccepted and unexpired), the ones holding a seat.
 */
export function usePendingInvites(spaceId: number) {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.spaceInvites(spaceId),
        queryFn: () => getPendingInvites(spaceId),
        enabled: !authLoading && !!firebaseUser && spaceId > 0,
        staleTime: 2 * 60 * 1000,
    });
}

/**
 * True when the current user has the 'admin' role in the given space.
 */
export function useIsSpaceAdmin(spaceId: number): boolean {
    const { data: members } = useSpaceMembers(spaceId, SPACE_MEMBERS_LIST_LIMIT);
    const { data: currentUser } = useUser();
    const currentMember = members?.results?.find((m: { id: number }) => m.id === currentUser?.id);
    return currentMember?.spacerole?.role === 'admin';
}

// ────────────────────────────────────────────────────────────
// Space checkmarks (date-range pagination)
// ────────────────────────────────────────────────────────────
export function useSpaceCheckmarks(spaceId: number, dateRange: string) {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.spaceCheckmarks(spaceId, dateRange),
        queryFn: () => getAllHabitsAndCheckmarksFromSpace(spaceId, dateRange),
        enabled: !authLoading && !!firebaseUser && spaceId > 0 && !!dateRange,
        staleTime: 2 * 60 * 1000,
    });
}

// ────────────────────────────────────────────────────────────
// Habits
// ────────────────────────────────────────────────────────────
export function useAllRecurrentHabits() {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.recurrentHabits,
        queryFn: getAllUserRecurrentHabits,
        enabled: !authLoading && !!firebaseUser,
        staleTime: 2 * 60 * 1000,
    });
}

// ────────────────────────────────────────────────────────────
// XP Stats
// ────────────────────────────────────────────────────────────
export function useXPStats() {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.xpStats,
        queryFn: getXPStats,
        enabled: !authLoading && !!firebaseUser,
        staleTime: 5 * 60 * 1000, // 5 minutes — reconciliation is cheap but no need to spam
    });
}

// ────────────────────────────────────────────────────────────
// Member public stats
// ────────────────────────────────────────────────────────────
export function useMemberPublicStats(userId: number | null) {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.memberPublicStats(userId ?? 0),
        queryFn: () => getMemberPublicStats(userId!),
        enabled: !!userId && !authLoading && !!firebaseUser,
        staleTime: 5 * 60 * 1000,
    });
}

// ────────────────────────────────────────────────────────────
// Blocked users
// ────────────────────────────────────────────────────────────

export function useBlockedUsers() {
    const { user: firebaseUser, loading: authLoading } = useAuth();
    return useQuery({
        queryKey: queryKeys.blockedUsers,
        queryFn: getBlockedUsers,
        enabled: !authLoading && !!firebaseUser,
    });
}
