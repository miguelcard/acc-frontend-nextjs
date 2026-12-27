/**
 * @jest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import { CheckBoxWithDay } from '@/components/space/ScoreCard/score-card-sizes/small-screen-habit-score-card';

jest.mock('@/components/space/ScoreCard/score-card-sizes/habit-score-card.module.css', () => ({}));
jest.mock('@/public/images/spaces/checkbox-tick.svg', () => ({ src: '/checkbox-tick.svg' }));
jest.mock('@/styles/fonts/fonts', () => ({ ubuntu: { className: 'ubuntu' } }));
jest.mock('@/components/space/ScoreCard/score-card-sizes/HabitOptionsMenu/habit-options-menu', () => ({
    HabitOptionsMenu: () => null,
}));
jest.mock('@/lib/hooks/mutations', () => ({
    useAddCheckmark: () => ({ mutateAsync: jest.fn() }),
    useDeleteCheckmark: () => ({ mutateAsync: jest.fn() }),
}));

// 2024-01-01 was a Monday, so the label is "Mo".
const monday = new Date(2024, 0, 1);

describe('CheckBoxWithDay weekday label colors', () => {
    it('renders the weekday letters in grey when it is not today', () => {
        render(<CheckBoxWithDay date={monday} isToday={false} isDisabled={false} />);

        const label = screen.getByText('Mo');
        expect(getComputedStyle(label).color).toBe('rgb(189, 189, 189)');
    });

    it('renders the weekday letters in green when it is today and enabled', () => {
        render(<CheckBoxWithDay date={monday} isToday={true} isDisabled={false} />);

        const label = screen.getByText('Mo');
        expect(getComputedStyle(label).color).toBe('rgba(0, 242, 157, 0.61)');
    });

    it('keeps the weekday letters grey when today is disabled (another member)', () => {
        render(<CheckBoxWithDay date={monday} isToday={true} isDisabled={true} />);

        const label = screen.getByText('Mo');
        expect(getComputedStyle(label).color).toBe('rgb(189, 189, 189)');
    });
});
