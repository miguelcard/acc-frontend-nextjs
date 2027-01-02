/**
 * Mutation hooks — wrap every write operation (POST/PATCH/DELETE) and
 * automatically invalidate the relevant cached queries on success.
 */
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import {
    createSpace,
    patchSpace,
    createHabit,
    patchHabit,
    deleteHabit,
    createSpaceRole,
    revokePendingInvite,
    deleteSpaceRole,
    removeUserFromSpace,
    updateSpaceRole,
    patchUser,
    addCheckmark,
    deleteCheckmark,
    createReport,
    blockUser,
    unblockUser,
} from '@/lib/fetch-mutations';
import { FormikValues } from 'formik';
import { CreateHabitT, CheckMarkT, CreateReportT, HabitT, SpaceT } from '@/lib/types-and-constants';

// ────────────────────────────────────────────────────────────
// Spaces
// ────────────────────────────────────────────────────────────

export function useCreateSpace() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (formData: FormikValues) => createSpace(formData),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.spaces });
        },
    });
}

export function usePatchSpace(spaceId: number, options: { attemptWhenOffline?: boolean } = {}) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ formData, id }: { formData: FormikValues; id: number }) =>
            patchSpace(formData, id),
        // Same choice as usePatchUser: inline editors must fail rather than spin until the connection is back.
        networkMode: options.attemptWhenOffline ? 'always' : 'online',
        onSuccess: (updatedSpace: SpaceT, { formData }) => {
            // Show the saved values at once instead of the old ones until the refetch lands. Only the fields that
            // were sent are copied: the rest of this response has a different shape from the cached space.
            if (updatedSpace && !updatedSpace.error) {
                const saved = Object.fromEntries(Object.keys(formData).map((key) => [key, updatedSpace[key as keyof SpaceT]]));
                qc.setQueryData(queryKeys.space(spaceId), (old: SpaceT | undefined) => old && { ...old, ...saved });
            }
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaces });
        },
    });
}

// ────────────────────────────────────────────────────────────
// Habits
// ────────────────────────────────────────────────────────────

export function useCreateHabit(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (habit: CreateHabitT) => createHabit(habit),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaces });
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
            // Invalidate all checkmark queries for this space
            qc.invalidateQueries({ queryKey: queryKeys.spaceCheckmarks(spaceId) });
        },
    });
}

export function usePatchHabit(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ newHabitData, id }: { newHabitData: any; id: number }) =>
            patchHabit(newHabitData, id),
        onSuccess: (updatedHabit: HabitT & { error?: string }) => {
            // Optimistic update: splice the returned habit into the cached space
            // immediately so the scorecard re-renders without waiting for the
            // background refetch (avoids the 1–2 s stale-display window).
            // Guard: skip when the server returned an error object instead of a habit.
            if (updatedHabit && !updatedHabit.error && updatedHabit.id) {
                qc.setQueryData(queryKeys.space(spaceId), (old: SpaceT | undefined) => {
                    if (!old || !old.space_habits) return old;
                    return {
                        ...old,
                        space_habits: old.space_habits.map((h) =>
                            h.id === updatedHabit.id ? updatedHabit : h
                        ),
                    };
                });
            }
            // Background refetch to reconcile any other stale state.
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
            qc.invalidateQueries({ queryKey: queryKeys.spaceCheckmarks(spaceId) });
            // Config changes trigger XP settlement — refresh the Profile XP display.
            qc.invalidateQueries({ queryKey: queryKeys.xpStats });
        },
    });
}

export function useDeleteHabit(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (habit: HabitT) => deleteHabit(habit),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaces });
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
            qc.invalidateQueries({ queryKey: queryKeys.spaceCheckmarks(spaceId) });
        },
    });
}

// ────────────────────────────────────────────────────────────
// Space Roles (invite / leave / remove / promote)
// ────────────────────────────────────────────────────────────

export function useCreateSpaceRole(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ formData }: { formData: FormikValues }) =>
            createSpaceRole(formData, spaceId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaceMembers(spaceId) });
        },
    });
}

export function useRevokePendingInvite(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ inviteId }: { inviteId: number }) => revokePendingInvite(spaceId, inviteId),
        // Runs even when the call resolved with `{ error }` (e.g. the invite was already accepted),
        // so the list is always refreshed to what the server really has.
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.spaceInvites(spaceId) });
        },
    });
}

export function useDeleteSpaceRole() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (spaceId: number) => deleteSpaceRole(spaceId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.spaces });
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
        },
    });
}

export function useRemoveUserFromSpace(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ userId }: { userId: number }) =>
            removeUserFromSpace(spaceId, userId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.spaceMembers(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
        },
    });
}

export function useUpdateSpaceRole(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ spaceroleId, role }: { spaceroleId: number; role: string }) =>
            updateSpaceRole(spaceroleId, role, spaceId),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.spaceMembers(spaceId) });
        },
    });
}

// ────────────────────────────────────────────────────────────
// User
// ────────────────────────────────────────────────────────────

export function usePatchUser(options: { attemptWhenOffline?: boolean } = {}) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (formData: FormikValues) => patchUser(formData),
        // By default a save waits (spinning) until the connection is back. With attemptWhenOffline it is tried
        // right away and fails like any other error, for places that must not hang (e.g. the username prompt).
        networkMode: options.attemptWhenOffline ? 'always' : 'online',
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.user });
        },
    });
}

// ────────────────────────────────────────────────────────────
// Checkmarks
// ────────────────────────────────────────────────────────────

export function useAddCheckmark(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (checkmark: { habit: number; status: string; date: string; client_date: string }) =>
            addCheckmark(checkmark),
        onSuccess: () => {
            // Invalidate the space query so space_habits (with embedded checkmarks) are refreshed on next mount
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaceCheckmarks(spaceId) });
            // Also invalidate recurrentHabits so "All Habits" page reflects the change
            // on next visit, and streak badges are refreshed.
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
            // Invalidate XP stats so the Profile page reflects newly awarded XP immediately.
            qc.invalidateQueries({ queryKey: queryKeys.xpStats });
        },
    });
}

export function useDeleteCheckmark(spaceId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (checkmark: CheckMarkT) => deleteCheckmark(checkmark),
        onSuccess: () => {
            // Invalidate the space query so space_habits (with embedded checkmarks) are refreshed on next mount
            qc.invalidateQueries({ queryKey: queryKeys.space(spaceId) });
            qc.invalidateQueries({ queryKey: queryKeys.spaceCheckmarks(spaceId) });
            // Also invalidate recurrentHabits so "All Habits" page reflects the change
            // on next visit, and streak badges are refreshed.
            qc.invalidateQueries({ queryKey: queryKeys.recurrentHabits });
            // Invalidate XP stats so the Profile page reflects XP changes immediately.
            qc.invalidateQueries({ queryKey: queryKeys.xpStats });
        },
    });
}

// ────────────────────────────────────────────────────────────
// Reports
// ────────────────────────────────────────────────────────────

/** Nothing cached changes. Tried right away even when offline, so the form never hangs. */
export function useCreateReport() {
    return useMutation({
        mutationFn: (report: CreateReportT) => createReport(report),
        networkMode: 'always',
    });
}

// ────────────────────────────────────────────────────────────
// Blocked users
// ────────────────────────────────────────────────────────────

export function useBlockUser() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (userId: number) => blockUser(userId),
        networkMode: 'always',
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.blockedUsers });
        },
    });
}

export function useUnblockUser() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (userId: number) => unblockUser(userId),
        networkMode: 'always',
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: queryKeys.blockedUsers });
        },
    });
}
