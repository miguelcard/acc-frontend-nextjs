/**
 * The API sends calendar days such as "2026-12-30". They have to mean that day wherever the user is.
 *
 * @jest-environment ./__tests__/timezone-environment.js
 */
import { format } from 'date-fns';
import { checkedDatesMap } from '@/lib/client-utils';
import { computeHabitProgress, configForDate } from '@/lib/utils/compute-habit-progress';
import { toggleCheckmark } from '@/components/space/ScoreCard/score-card-sizes/checkmark-toggle';
import { CheckedDatesT, HabitT } from '@/lib/types-and-constants';

declare function setTimeZone(zone: string): void;

jest.mock('react-hot-toast', () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

/** Each zone with its offset on 15 January 2026, in minutes as `getTimezoneOffset` counts them. */
const ZONES: [string, number][] = [
    ['Pacific/Pago_Pago', 660],
    ['America/Los_Angeles', 480],
    ['America/Bogota', 300],
    ['America/Santiago', 180], // its clocks skip midnight once a year
    ['UTC', 0],
    ['Europe/Vienna', -60],
    ['Asia/Kolkata', -330],
    ['Pacific/Kiritimati', -840],
];

const habit = ({ dates = [], ...overrides }: Partial<HabitT> & { dates?: string[] } = {}) =>
    ({
        id: 1,
        times: 1,
        time_frame: 'W',
        checkmarks: dates.map((date, id) => ({ id, date, habit: 1 })),
        ...overrides,
    }) as HabitT;

describe.each(ZONES)('calendar days in %s', (zone, januaryOffset) => {
    beforeAll(() => setTimeZone(zone));

    it('really runs in that time zone', () => {
        // Without this, the tests below could pass just because the machine happens to be east of UTC.
        expect(new Date(2026, 0, 15).getTimezoneOffset()).toBe(januaryOffset);
    });

    it('shows a checkmark on the day the server stored, on every day of the year', () => {
        const days = Array.from({ length: 365 }, (_, i) => new Date(2026, 0, 1 + i, 12));
        const stored = days.map((day) => format(day, 'yyyy-MM-dd'));

        const shown = Object.keys(checkedDatesMap([habit({ dates: stored })]));

        expect(shown).toEqual(days.map((day) => day.toDateString()));
    });

    it('keeps a checkmark on the tapped day once the server sends it back', async () => {
        const tapped = new Date(2026, 11, 30, 21, 0);
        let local: CheckedDatesT = {};
        // The server answers with the date it was given.
        const addCheckmark = jest.fn(async (body) => ({ id: 7, ...body }));

        await toggleCheckmark(
            tapped,
            habit(),
            undefined as never,
            (update) => {
                local = typeof update === 'function' ? update(local) : update;
            },
            addCheckmark,
            jest.fn()
        );
        const saved = local[tapped.toDateString()][1];
        const afterReload = checkedDatesMap([habit({ checkmarks: [saved] })]);

        expect(Object.keys(afterReload)).toEqual([tapped.toDateString()]);
    });

    it('counts a Monday toward its own week', () => {
        const weekly = habit({ dates: ['2026-12-28'] });
        const checked = checkedDatesMap([weekly]);

        expect(computeHabitProgress(weekly, checked, new Date(2026, 11, 28))).toBe(1);
        expect(computeHabitProgress(weekly, checked, new Date(2026, 11, 21))).toBe(0);
    });

    it('counts the first of a month toward that month', () => {
        const monthly = habit({ dates: ['2027-01-01'], time_frame: 'M' });
        const checked = checkedDatesMap([monthly]);

        expect(computeHabitProgress(monthly, checked, new Date(2027, 0, 15))).toBe(1);
        expect(computeHabitProgress(monthly, checked, new Date(2026, 11, 15))).toBe(0);
    });

    it('starts a new goal at local midnight of its first day', () => {
        const changed = habit({
            times: 5,
            config_history: [
                { effective_from: '2026-01-05', times: 2, time_frame: 'W' },
                { effective_from: '2026-12-28', times: 5, time_frame: 'W' },
            ],
        });

        expect(configForDate(changed, new Date(2026, 11, 27, 23, 59)).times).toBe(2);
        expect(configForDate(changed, new Date(2026, 11, 28, 0, 0)).times).toBe(5);
    });
});
