/**
 * @jest-environment jsdom
 */
import { act, cleanup, renderHook } from '@testing-library/react';
import { format, subDays } from 'date-fns';
import { useHabitScorecard } from '@/lib/hooks/useHabitScorecard';
import { createWeekUUID, generateWeekDays } from '@/lib/client-utils';
import { shiftWeek } from '@/lib/utils/week-swipe';
import { HabitT } from '@/lib/types-and-constants';

const weekCode = (weeksBack: number) => createWeekUUID(-6, shiftWeek(generateWeekDays(), -weeksBack)[6]);
const habit = (checkmarkDates: string[]) =>
    ({ id: 1, checkmarks: checkmarkDates.map((date, id) => ({ id, date, habit: 1 })) }) as unknown as HabitT;

afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
});

describe('useHabitScorecard week loading', () => {
    it('stays one week ahead of the user and asks for each week once', async () => {
        const fetchWeek = jest.fn().mockResolvedValue([]);
        const initial: HabitT[] = [];
        const { result } = renderHook(() => useHabitScorecard(initial, fetchWeek));
        await act(async () => {});
        expect(fetchWeek.mock.calls).toEqual([[weekCode(1)]]);

        await act(async () => result.current.goToPreviousWeek());
        expect(fetchWeek.mock.calls).toEqual([[weekCode(1)], [weekCode(2)]]);

        await act(async () => result.current.goToCurrentWeek());
        expect(fetchWeek).toHaveBeenCalledTimes(2);
    });

    it('asks again for a week that failed to load', async () => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        const fetchWeek = jest.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue([]);
        const initial: HabitT[] = [];
        const { result } = renderHook(() => useHabitScorecard(initial, fetchWeek));
        await act(async () => {});

        await act(async () => result.current.goToPreviousWeek());

        expect(fetchWeek.mock.calls.filter(([code]) => code === weekCode(1))).toHaveLength(2);
    });

    it('keeps the checkmark from a week ago when a refresh may not cover it', async () => {
        const weekAgo = subDays(new Date(), 7);
        // Noon, so the date reads the same in any time zone.
        const stored = `${format(weekAgo, 'yyyy-MM-dd')}T12:00:00`;
        const fetchWeek = jest.fn().mockResolvedValue([habit([stored])]);
        let habits = [habit([])];
        const { result, rerender } = renderHook(() => useHabitScorecard(habits, fetchWeek));
        await act(async () => {});

        habits = [habit([])];
        await act(async () => rerender());

        expect(result.current.checkedDates[weekAgo.toDateString()]?.[1]).toBeDefined();
    });
});
