/**
 * React Query key factory.
 * Centralises every cache key so invalidation is consistent across the app.
 */
export const queryKeys = {
    // ---- User ----
    user: ['user'] as const,
    blockedUsers: ['user', 'blocks'] as const,

    // ---- Spaces ----
    spaces: ['spaces'] as const,
    space: (id: number) => ['space', id] as const,

    // ---- Space members ----
    spaceMembers: (spaceId: number, limit?: number) =>
        limit !== undefined
            ? (['space', spaceId, 'members', limit] as const)
            : (['space', spaceId, 'members'] as const),

    // ---- Space pending invites (nested under the space key, so invalidating the space refreshes them too) ----
    spaceInvites: (spaceId: number) => ['space', spaceId, 'invites'] as const,

    // ---- Space checkmarks (date-range pagination) ----
    spaceCheckmarks: (spaceId: number, dateRange?: string) =>
        dateRange !== undefined
            ? (['space', spaceId, 'checkmarks', dateRange] as const)
            : (['space', spaceId, 'checkmarks'] as const),

    // ---- Habits ----
    recurrentHabits: ['habits', 'recurrent'] as const,

    // ---- XP Stats ----
    xpStats: ['user', 'xp-stats'] as const,

    // ---- Member public stats ----
    memberPublicStats: (userId: number) => ['user', userId, 'public-stats'] as const,
};
