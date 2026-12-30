import { useState, useCallback, useEffect, useRef } from 'react';
import { startOfDay, subDays } from 'date-fns';
import { CheckedDatesT, HabitT } from '@/lib/types-and-constants';
import { checkedDatesMap, createWeekUUID, generateWeekDays, isWithinLast7Days } from '@/lib/client-utils';
import { isPastWeek, shiftWeek } from '@/lib/utils/week-swipe';

/**
 * Custom hook to manage habit scorecard state and logic
 * Shared between ScoreCard and AllUserHabitsView components
 * 
 * At the end returns object with various functions that depend on states
 */
export function useHabitScorecard(initialHabits: HabitT[], fetchWeek?: (dateRangeCode: string) => Promise<HabitT[]>) {
    const newCheckedDates = useCallback((habits: HabitT[]) => checkedDatesMap(habits), []);

    // ============================= States declaration and initialization
    const [dates, setDates] = useState(() => generateWeekDays());
    const [checkedDates, setCheckedDates] = useState<CheckedDatesT>(newCheckedDates(initialHabits));

    // ============================= Sync checkedDates when a background refetch brings fresh server data
    //
    // Problem this solves: when a component mounts with stale cached habits (because a checkmark was
    // added from a different page since the last fetch), useState only reads `initialHabits` once.
    // When the background refetch completes and the parent re-renders with fresh `initialHabits`,
    // `checkedDates` would stay stale. This effect merges the new server data in.
    //
    // Merge strategy: shallow-merge at the date level so that past weeks fetched via
    // `loadWeek` (date-range pagination) are preserved, while the current
    // server data takes precedence for any date it covers.
    const prevHabitsRef = useRef<HabitT[]>(initialHabits);
    useEffect(() => {
        if (prevHabitsRef.current !== initialHabits) {
            prevHabitsRef.current = initialHabits;
            const fresh = checkedDatesMap(initialHabits);
            // Build the set of habit IDs whose checkmarks are being refreshed.
            const refreshedHabitIds = new Set(initialHabits.map(h => String(h.id)));
            setCheckedDates(prev => {
                // Strip every (date → habitId) entry that belongs to a refreshed habit.
                // Without this, removed checkmarks linger in `prev` because
                // checkedDatesMap only emits dates that *have* checkmarks — it never
                // emits an empty entry to signal "nothing here any more".
                const cleaned: CheckedDatesT = {};
                for (const [date, habitsForDate] of Object.entries(prev)) {
                    // Only clean dates that initialHabits is sure to cover. Past-week pagination
                    // data falls outside them and must be preserved as-is; wiping it would
                    // make past checkmarks disappear after a mutation triggers a refetch.
                    // The server's window starts at today - 7 by its own (UTC) date, which can
                    // already be tomorrow here, so today - 6 is the oldest date to rely on.
                    const day = new Date(date);
                    if (!isWithinLast7Days(day) || day < subDays(startOfDay(new Date()), 6)) {
                        cleaned[date] = habitsForDate;
                        continue;
                    }
                    const kept = Object.fromEntries(
                        Object.entries(habitsForDate).filter(([hId]) => !refreshedHabitIds.has(hId))
                    );
                    if (Object.keys(kept).length > 0) {
                        cleaned[date] = kept;
                    }
                }
                // Re-add exactly what the server returned for these habits.
                for (const [date, habitsForDate] of Object.entries(fresh)) {
                    cleaned[date] = { ...(cleaned[date] ?? {}), ...habitsForDate };
                }
                return cleaned;
            });
        }
    }, [initialHabits]);

    // ============================= Load past weeks
    const requestedWeeksRef = useRef(new Set<string>());
    const fetchWeekRef = useRef(fetchWeek);
    useEffect(() => {
        fetchWeekRef.current = fetchWeek;
    });

    const loadWeek = useCallback(async (week: Date[]) => {
        const request = fetchWeekRef.current;
        const dateRangeCode = createWeekUUID(-6, week[6]);
        if (!request || requestedWeeksRef.current.has(dateRangeCode)) return;
        requestedWeeksRef.current.add(dateRangeCode);

        try {
            const fetched = checkedDatesMap(await request(dateRangeCode));
            setCheckedDates((prev) => {
                const next = { ...prev };
                for (const [date, habitsForDate] of Object.entries(fetched)) {
                    next[date] = { ...next[date], ...habitsForDate };
                }
                return next;
            });
        } catch (error) {
            // Forget the request, so the week is asked for again the next time it is shown.
            requestedWeeksRef.current.delete(dateRangeCode);
            console.warn('Could not load the checkmarks of a week:', error);
        }
    }, []);

    useEffect(() => {
        // The current week comes with `initialHabits`, so only past weeks need a request.
        if (isPastWeek(dates)) loadWeek(dates);
        // Stay one week ahead of the user, so the checkmarks are already there after a swipe back.
        loadWeek(shiftWeek(dates, -1));
    }, [dates, loadWeek]);

    // ============================= Week navigation
    const goToPreviousWeek = useCallback(() => setDates((current) => shiftWeek(current, -1)), []);
    const goToNextWeek = useCallback(() => setDates((current) => shiftWeek(current, 1)), []);
    const goToCurrentWeek = useCallback(() => setDates(generateWeekDays()), []);

    return {
        dates,
        isPastWeek: isPastWeek(dates),
        goToPreviousWeek,
        goToNextWeek,
        goToCurrentWeek,
        checkedDates,
        setCheckedDates,
    };
}
