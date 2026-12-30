import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { getSwipeAxis, getSwipeStep, SwipeAxisT, WeekStepT } from '@/lib/utils/week-swipe';

export const SLIDE_OUT_MS = 130;
export const SLIDE_IN_MS = 220;
const SNAP_BACK_MS = 200;
/** How much the calendar gives when swiping towards a week that doesn't exist yet. */
const EDGE_RESISTANCE = 0.2;
/** The date label only nudges and fades, so it never slides over the arrows. */
const LABEL_TRAVEL = 24;
const CLICK_SWALLOW_MS = 500;

/** Height that fills the screen down to the bottom navigation, given what sits above the swipe area. */
export const weekSwipeMinHeight = (pxAbove: number) =>
    `calc(100vh - ${pxAbove}px - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px))`;

/** Styles for the element that receives the swipe ref. */
export const weekSwipeAreaSx = {
    touchAction: 'pan-y',
    // Room to swipe below the cards when there are only a few habits.
    minHeight: weekSwipeMinHeight(300),
    // No press effect on whatever the finger happened to start a swipe on.
    '&[data-swiped] .MuiTouchRipple-root': { display: 'none' },
};

type UseWeekSwipeOptionsT = {
    isPastWeek: boolean;
    onPreviousWeek: () => void;
    onNextWeek: () => void;
    onCurrentWeek: () => void;
};

/**
 * Lets the user change week by swiping sideways, with the calendar following the finger.
 * Attach `setSwipeArea` as the ref of the swipe area and mark what should move inside it with
 * `data-week-slide`: "days" travels the whole width, "label" nudges and fades.
 * The `show…Week` functions change the week with the same transition, for buttons.
 *
 * Touch listeners are native ones on purpose: they can hide a sideways swipe from pull-to-refresh,
 * and they ignore dialogs, which React would bubble through the portal.
 */
export function useWeekSwipe(options: UseWeekSwipeOptionsT) {
    const [area, setSwipeArea] = useState<HTMLElement | null>(null);
    const optionsRef = useRef(options);
    const slideRef = useRef<((step: WeekStepT, changeWeek: () => void) => void) | null>(null);

    useLayoutEffect(() => {
        optionsRef.current = options;
    });

    useEffect(() => {
        if (!area) return;

        let start: { x: number; y: number; time: number } | null = null;
        let axis: SwipeAxisT | null = null;
        let swallowClicksUntil = 0;
        let timer: ReturnType<typeof setTimeout> | undefined;
        /** Set while the old week is sliding out, so it can be completed early. */
        let finishSlideOut: (() => void) | null = null;

        const width = () => area.offsetWidth || window.innerWidth;
        const movingElements = () => area.querySelectorAll<HTMLElement>('[data-week-slide]');

        const moveTo = (x: number, durationMs: number) => {
            movingElements().forEach((element) => {
                const isLabel = element.dataset.weekSlide === 'label';
                const travel = isLabel ? Math.max(-LABEL_TRAVEL, Math.min(LABEL_TRAVEL, x)) : x;
                element.style.transition = durationMs ? `transform ${durationMs}ms ease-out, opacity ${durationMs}ms ease-out` : 'none';
                element.style.transform = `translateX(${travel}px)`;
                element.style.opacity = isLabel ? String(1 - Math.min(Math.abs(x) / width(), 1)) : '';
            });
        };

        const clearStyles = () => {
            movingElements().forEach((element) => {
                element.style.transition = '';
                element.style.transform = '';
                element.style.opacity = '';
            });
        };

        /** Jumps to the end of any running animation. */
        const settle = () => {
            finishSlideOut?.();
            clearTimeout(timer);
            clearStyles();
        };

        const snapBack = () => {
            moveTo(0, SNAP_BACK_MS);
            timer = setTimeout(clearStyles, SNAP_BACK_MS);
        };

        const slide = (step: WeekStepT, changeWeek: () => void) => {
            if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                clearStyles();
                changeWeek();
                return;
            }
            // Going back, the days leave to the right and the new ones come in from the left.
            const exit = step === -1 ? width() : -width();
            const slideIn = () => {
                clearTimeout(timer);
                finishSlideOut = null;
                flushSync(changeWeek);
                moveTo(-exit, 0);
                void area.offsetWidth; // apply the starting position before animating away from it
                moveTo(0, SLIDE_IN_MS);
                timer = setTimeout(clearStyles, SLIDE_IN_MS);
            };
            moveTo(exit, SLIDE_OUT_MS);
            finishSlideOut = slideIn;
            timer = setTimeout(slideIn, SLIDE_OUT_MS);
        };

        slideRef.current = (step, changeWeek) => {
            settle();
            // Checked after settling: finishing a slide can land on the current week.
            if (step === 1 && !optionsRef.current.isPastWeek) return;
            slide(step, changeWeek);
        };

        const cancelGesture = () => {
            if (start && axis === 'horizontal') snapBack();
            start = null;
        };

        const onTouchStart = (event: TouchEvent) => {
            swallowClicksUntil = 0;
            if (event.touches.length !== 1) {
                cancelGesture();
                return;
            }
            settle();
            delete area.dataset.swiped;
            axis = null;
            start = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: Date.now() };
        };

        const onTouchMove = (event: TouchEvent) => {
            if (!start) return;
            const dx = event.touches[0].clientX - start.x;
            axis ??= getSwipeAxis(dx, event.touches[0].clientY - start.y);
            if (axis === 'vertical') return;

            // Pull-to-refresh listens on an ancestor and would drag the page down during a sideways swipe.
            event.stopPropagation();
            if (axis === null) return;

            if (event.cancelable) event.preventDefault();
            area.dataset.swiped = '';
            const isBlocked = dx < 0 && !optionsRef.current.isPastWeek;
            moveTo(isBlocked ? dx * EDGE_RESISTANCE : dx, 0);
        };

        const onTouchEnd = (event: TouchEvent) => {
            const gesture = start;
            start = null;
            if (!gesture || axis !== 'horizontal') return;

            swallowClicksUntil = Date.now() + CLICK_SWALLOW_MS;
            const dx = event.changedTouches[0].clientX - gesture.x;
            const step = getSwipeStep(dx, Date.now() - gesture.time, width());
            if (step === 0 || (step === 1 && !optionsRef.current.isPastWeek)) {
                snapBack();
                return;
            }
            slide(step, step === -1 ? optionsRef.current.onPreviousWeek : optionsRef.current.onNextWeek);
        };

        // A swipe that starts on a checkbox or a habit title must not press it.
        const onClick = (event: MouseEvent) => {
            if (Date.now() >= swallowClicksUntil) return;
            event.preventDefault();
            event.stopPropagation();
        };

        area.addEventListener('touchstart', onTouchStart, { passive: true });
        area.addEventListener('touchmove', onTouchMove, { passive: false });
        area.addEventListener('touchend', onTouchEnd);
        area.addEventListener('touchcancel', cancelGesture);
        area.addEventListener('click', onClick, true);

        return () => {
            clearTimeout(timer);
            slideRef.current = null;
            area.removeEventListener('touchstart', onTouchStart);
            area.removeEventListener('touchmove', onTouchMove);
            area.removeEventListener('touchend', onTouchEnd);
            area.removeEventListener('touchcancel', cancelGesture);
            area.removeEventListener('click', onClick, true);
        };
    }, [area]);

    return {
        setSwipeArea,
        showPreviousWeek: () => slideRef.current?.(-1, optionsRef.current.onPreviousWeek),
        showNextWeek: () => slideRef.current?.(1, optionsRef.current.onNextWeek),
        showCurrentWeek: () => {
            if (optionsRef.current.isPastWeek) slideRef.current?.(1, optionsRef.current.onCurrentWeek);
        },
    };
}
