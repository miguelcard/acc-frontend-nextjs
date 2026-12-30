/**
 * @jest-environment jsdom
 */
import React, { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SLIDE_IN_MS, SLIDE_OUT_MS, useWeekSwipe } from '@/lib/hooks/useWeekSwipe';
import { getSwipeAxis, getSwipeStep, isPastWeek, shiftWeek } from '@/lib/utils/week-swipe';
import { generateWeekDays } from '@/lib/client-utils';

const WIDTH = 400;

const onPrevious = jest.fn();
const onNext = jest.fn();
const onCurrent = jest.fn();
const onDayClick = jest.fn();

function Calendar({ startsInPast = false }: { startsInPast?: boolean }) {
    const [weeksBack, setWeeksBack] = useState(startsInPast ? 2 : 0);
    const { setSwipeArea, showNextWeek } = useWeekSwipe({
        isPastWeek: weeksBack > 0,
        onPreviousWeek: () => {
            onPrevious();
            setWeeksBack((n) => n + 1);
        },
        onNextWeek: () => {
            onNext();
            setWeeksBack((n) => n - 1);
        },
        onCurrentWeek: onCurrent,
    });
    return (
        <div ref={setSwipeArea} data-testid="area">
            <button onClick={showNextWeek}>next</button>
            <div data-testid="days" data-week-slide="days">
                <button onClick={onDayClick}>day</button>
            </div>
        </div>
    );
}

const point = (x: number, y = 0) => ({ clientX: x, clientY: y });

function drag(fromX: number, toX: number, { ms = 400, y = 0 } = {}) {
    const day = screen.getByText('day');
    fireEvent.touchStart(day, { touches: [point(fromX)] });
    act(() => {
        jest.advanceTimersByTime(ms);
    });
    fireEvent.touchMove(day, { touches: [point(toX, y)] });
    fireEvent.touchEnd(day, { touches: [], changedTouches: [point(toX, y)] });
}

const finishAnimations = () =>
    act(() => {
        jest.advanceTimersByTime(SLIDE_OUT_MS + SLIDE_IN_MS);
    });

beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, value: WIDTH });
});

afterEach(() => {
    cleanup();
    jest.useRealTimers();
});

describe('week math and gesture decisions', () => {
    it('moves whole weeks, Monday to Sunday', () => {
        const week = generateWeekDays(new Date(2027, 0, 1));
        const previous = shiftWeek(week, -1);
        expect(previous[0].toDateString()).toBe(new Date(2026, 11, 21).toDateString());
        expect(previous[6].toDateString()).toBe(new Date(2026, 11, 27).toDateString());
    });

    it('knows the current week is not a past one', () => {
        expect(isPastWeek(generateWeekDays())).toBe(false);
        expect(isPastWeek(shiftWeek(generateWeekDays(), -1))).toBe(true);
    });

    it('decides between swipe and scroll only after some travel', () => {
        expect(getSwipeAxis(5, 3)).toBeNull();
        expect(getSwipeAxis(-20, 5)).toBe('horizontal');
        expect(getSwipeAxis(8, 30)).toBe('vertical');
    });

    it('changes week on a long drag or a quick flick', () => {
        expect(getSwipeStep(120, 600, WIDTH)).toBe(-1);
        expect(getSwipeStep(-120, 600, WIDTH)).toBe(1);
        expect(getSwipeStep(50, 100, WIDTH)).toBe(-1);
        expect(getSwipeStep(50, 600, WIDTH)).toBe(0);
    });
});

describe('useWeekSwipe', () => {
    it('follows the finger, then slides to the previous week', () => {
        render(<Calendar />);
        const days = screen.getByTestId('days');
        const day = screen.getByText('day');

        fireEvent.touchStart(day, { touches: [point(100)] });
        fireEvent.touchMove(day, { touches: [point(220)] });
        expect(days.style.transform).toBe('translateX(120px)');

        fireEvent.touchEnd(day, { touches: [], changedTouches: [point(220)] });
        expect(onPrevious).not.toHaveBeenCalled();
        finishAnimations();

        expect(onPrevious).toHaveBeenCalledTimes(1);
        expect(days.style.transform).toBe('');
    });

    it('snaps back after a short slow drag', () => {
        render(<Calendar />);
        drag(100, 150, { ms: 600 });
        finishAnimations();

        expect(onPrevious).not.toHaveBeenCalled();
        expect(screen.getByTestId('days').style.transform).toBe('');
    });

    it('does not go past the current week, and only gives a little while dragging', () => {
        render(<Calendar />);
        const day = screen.getByText('day');

        fireEvent.touchStart(day, { touches: [point(300)] });
        fireEvent.touchMove(day, { touches: [point(100)] });
        expect(screen.getByTestId('days').style.transform).toBe('translateX(-40px)');
        fireEvent.touchEnd(day, { touches: [], changedTouches: [point(100)] });
        finishAnimations();

        expect(onNext).not.toHaveBeenCalled();
    });

    it('commits the running change when a second swipe starts early', () => {
        render(<Calendar />);
        drag(100, 260);
        drag(100, 260);
        finishAnimations();

        expect(onPrevious).toHaveBeenCalledTimes(2);
    });

    it('slides for buttons too, stopping at the current week', () => {
        render(<Calendar startsInPast />);
        fireEvent.click(screen.getByText('next'));
        fireEvent.click(screen.getByText('next'));
        fireEvent.click(screen.getByText('next'));
        finishAnimations();

        expect(onNext).toHaveBeenCalledTimes(2);
    });

    it('hides a sideways swipe from ancestors such as pull-to-refresh, but not a scroll', () => {
        const ancestorTouchMove = jest.fn();
        const { container } = render(<Calendar />);
        container.addEventListener('touchmove', ancestorTouchMove);

        drag(100, 200, { y: 20 });
        expect(ancestorTouchMove).not.toHaveBeenCalled();

        finishAnimations();
        drag(100, 105, { y: 80 });
        expect(ancestorTouchMove).toHaveBeenCalledTimes(1);
    });

    it('does not press what the swipe started on, but lets the next tap through', () => {
        render(<Calendar />);
        const day = screen.getByText('day');

        drag(100, 150, { ms: 600 });
        fireEvent.click(day);
        expect(onDayClick).not.toHaveBeenCalled();

        fireEvent.touchStart(day, { touches: [point(100)] });
        fireEvent.touchEnd(day, { touches: [], changedTouches: [point(100)] });
        fireEvent.click(day);
        expect(onDayClick).toHaveBeenCalledTimes(1);
    });
});
