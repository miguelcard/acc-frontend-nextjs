/** Week math and gesture decisions behind the swipeable calendar. The touch wiring is in `useWeekSwipe`. */
import { generateWeekDays } from '@/lib/client-utils';

export type SwipeAxisT = 'horizontal' | 'vertical';
/** -1 is the previous week, 1 the next one. */
export type WeekStepT = -1 | 1;

/** How far the finger has to travel before the gesture counts as a swipe or a scroll. */
const AXIS_LOCK_DISTANCE = 10;
/** A drag this far, relative to the swipe area, changes the week. */
const COMMIT_WIDTH_RATIO = 0.25;
/** A quick flick changes the week with a much shorter drag. Velocity is in px per ms. */
const FLICK_VELOCITY = 0.35;
const FLICK_MIN_DISTANCE = 30;

/** The Monday to Sunday week `offset` weeks away from the week in `dates`. */
export function shiftWeek(dates: Date[], offset: number): Date[] {
    const monday = new Date(dates[0]);
    monday.setDate(monday.getDate() + offset * 7);
    return generateWeekDays(monday);
}

/** True when the whole week is behind us. There is nothing to show after the current week. */
export function isPastWeek(dates: Date[]): boolean {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return dates[6] < startOfToday;
}

export function getSwipeAxis(dx: number, dy: number): SwipeAxisT | null {
    if (Math.max(Math.abs(dx), Math.abs(dy)) < AXIS_LOCK_DISTANCE) return null;
    return Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical';
}

/** The week change a released drag asks for: swiping right goes back, swiping left goes forward, 0 stays. */
export function getSwipeStep(dx: number, durationMs: number, width: number): WeekStepT | 0 {
    const distance = Math.abs(dx);
    const isFlick = distance >= FLICK_MIN_DISTANCE && distance / Math.max(durationMs, 1) >= FLICK_VELOCITY;
    if (!isFlick && distance < width * COMMIT_WIDTH_RATIO) return 0;
    return dx > 0 ? -1 : 1;
}
