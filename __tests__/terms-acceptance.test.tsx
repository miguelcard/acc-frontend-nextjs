/**
 * @jest-environment jsdom
 */
import React, { useState } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsernameSetupGate } from '@/components/auth/UsernameSetupGate/username-setup-gate';
import { TermsConsent } from '@/components/legal/TermsConsent/terms-consent';
import { getUser } from '@/lib/fetch-queries';
import { LEGAL_DETAILS } from '@/lib/legal-details';

const mockPatchUser = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn() }) }));
jest.mock('@/lib/fetch-queries', () => ({ getUser: jest.fn() }));
jest.mock('@/lib/fetch-mutations', () => ({ checkUsernameOrEmailExist: jest.fn() }));
jest.mock('@/lib/hooks/mutations', () => ({ usePatchUser: () => ({ mutateAsync: mockPatchUser }) }));
jest.mock('@/lib/hooks/useNetworkStatus', () => ({ useNetworkStatus: () => true }));
jest.mock('@/lib/auth/auth-context', () => ({ useAuth: () => ({ user: { uid: 'uid-1' } }) }));

const mockGetUser = getUser as jest.Mock;
const TERMS = LEGAL_DETAILS.termsVersion;
const USERNAME_FLAG = 'username_configured_uid-1';
const TERMS_FLAG = 'terms_accepted_uid-1';

const renderGate = () =>
    render(
        <UsernameSetupGate>
            <div>app content</div>
        </UsernameSetupGate>,
    );
const continueButton = () => screen.getByRole('button', { name: /continue/i }) as HTMLButtonElement;

beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
});
afterEach(cleanup);

describe('accounts that have not accepted the current terms', () => {
    it.each([
        ['never accepted', null],
        ['accepted an older version', '2020-01-01'],
    ])('are asked before they get into the app (%s)', async (_label, terms_version) => {
        mockGetUser.mockResolvedValue({ id: 3, username: 'miggy', terms_version });
        mockPatchUser.mockResolvedValue({ terms_version: TERMS });
        const user = userEvent.setup();
        renderGate();

        expect(await screen.findByText('Before you continue')).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();
        expect(continueButton().disabled).toBe(true);

        await user.click(screen.getByRole('checkbox', { name: /i agree/i }));
        await user.click(continueButton());

        expect(await screen.findByText('app content')).toBeTruthy();
        expect(mockPatchUser).toHaveBeenCalledWith({ terms_version: TERMS });
        expect(localStorage.getItem(TERMS_FLAG)).toBe(TERMS);
    });

    it('stay on the terms when saving fails', async () => {
        mockGetUser.mockResolvedValue({ id: 3, username: 'miggy', terms_version: null });
        mockPatchUser.mockResolvedValue({ error: 'Something went wrong' });
        const user = userEvent.setup();
        renderGate();

        await user.click(await screen.findByRole('checkbox', { name: /i agree/i }));
        await user.click(continueButton());

        expect(await screen.findByText('Something went wrong')).toBeTruthy();
        expect(screen.queryByText('app content')).toBeNull();
        expect(localStorage.getItem(TERMS_FLAG)).toBeNull();
    });

    it('are not locked out when a known account cannot be loaded (offline)', async () => {
        localStorage.setItem(USERNAME_FLAG, 'true');
        localStorage.setItem(TERMS_FLAG, '2020-01-01');
        mockGetUser.mockRejectedValue(new Error('offline'));
        renderGate();

        expect(await screen.findByText('app content')).toBeTruthy();
    });
});

it('does not ask an account that already accepted', async () => {
    mockGetUser.mockResolvedValue({ id: 3, username: 'miggy', terms_version: TERMS });
    renderGate();

    expect(await screen.findByText('app content')).toBeTruthy();
    await waitFor(() => expect(localStorage.getItem(TERMS_FLAG)).toBe(TERMS));
});

it('shows the documents on top of the form and keeps the box as it was', async () => {
    function Form() {
        const [checked, setChecked] = useState(false);
        return <TermsConsent checked={checked} onChange={setChecked} />;
    }
    const user = userEvent.setup();
    render(<Form />);
    const box = () => screen.getByRole('checkbox', { name: /i agree/i, hidden: true }) as HTMLInputElement;

    await user.click(box());
    await user.click(screen.getByRole('button', { name: 'Terms of Service' }));
    expect(screen.getByRole('heading', { name: 'Terms of Service' })).toBeTruthy();
    expect(box().checked).toBe(true); // opening a document does not toggle the box

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Terms of Service' })).toBeNull());

    await user.click(await screen.findByRole('button', { name: 'Privacy Policy' }));
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeTruthy();
});
