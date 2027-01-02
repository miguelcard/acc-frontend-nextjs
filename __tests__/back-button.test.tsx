/**
 * @jest-environment jsdom
 */
import React from 'react';
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TermsConsent } from '@/components/legal/TermsConsent/terms-consent';
import { registerBackButton } from '@/lib/capacitor-plugins';

const mockMinimize = jest.fn();
let mockPressBack: (event: { canGoBack: boolean }) => void;

// The legal documents have a back link that uses the router
jest.mock('next/navigation', () => ({ useRouter: () => ({ back: jest.fn(), push: jest.fn() }) }));
jest.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
jest.mock('@capacitor/splash-screen', () => ({ SplashScreen: {} }));
jest.mock('@capacitor/status-bar', () => ({ StatusBar: {}, Style: {} }));
jest.mock('@capacitor/app', () => ({
    App: {
        addListener: (_name: string, listener: typeof mockPressBack) => {
            mockPressBack = listener;
            return Promise.resolve({ remove: jest.fn() });
        },
        minimizeApp: () => mockMinimize(),
    },
}));

beforeEach(() => {
    jest.clearAllMocks();
    registerBackButton();
});
afterEach(cleanup);

const pressBack = () => act(() => mockPressBack({ canGoBack: false }));

it('closes the open terms instead of leaving the app', async () => {
    const user = userEvent.setup();
    render(<TermsConsent checked={false} onChange={jest.fn()} />);
    await user.click(screen.getByRole('button', { name: /terms of service/i }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    pressBack();

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mockMinimize).not.toHaveBeenCalled();
});

it('leaves the app when nothing is open and there is no page to go back to', () => {
    render(<TermsConsent checked={false} onChange={jest.fn()} />);

    pressBack();

    expect(mockMinimize).toHaveBeenCalled();
});
