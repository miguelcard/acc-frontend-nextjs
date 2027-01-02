/**
 * @jest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';

const mockPathname = jest.fn();
jest.mock('next/navigation', () => ({
    usePathname: () => mockPathname(),
    useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));
// Auth never resolves here: the state the static export renders in
jest.mock('@/lib/auth/firebase-auth', () => ({ onAuthStateChanged: () => () => {} }));
jest.mock('@/lib/push-notifications', () => ({ unregisterPush: jest.fn() }));

import { AuthProvider } from '@/lib/auth/auth-context';
import { PrivacyPolicy } from '@/components/legal/PrivacyPolicy/privacy-policy';
import { TermsOfService } from '@/components/legal/TermsOfService/terms-of-service';
import { DeleteAccountInfo } from '@/components/legal/DeleteAccountInfo/delete-account-info';
import { LEGAL_DETAILS, LEGAL_PATHS } from '@/lib/legal-details';

const documents = [
    ['/privacy', 'Privacy Policy', PrivacyPolicy],
    ['/terms', 'Terms of Service', TermsOfService],
    ['/delete-account', 'Delete your account', DeleteAccountInfo],
] as const;

afterEach(cleanup);

describe('legal documents', () => {
    it('covers every public path', () => {
        expect(documents.map(([path]) => path)).toEqual([...LEGAL_PATHS]);
    });

    // Google Play asks for the app or publisher name and a way to get in touch
    it.each(documents)('%s names the app and publisher and gives a contact address', (_path, title, Document) => {
        render(<Document />);

        expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
        expect(document.body.textContent).toContain(LEGAL_DETAILS.appName);
        expect(document.body.textContent).toContain(LEGAL_DETAILS.publisherName);
        expect(screen.getAllByRole('link', { name: LEGAL_DETAILS.contactEmail }).length).toBeGreaterThan(0);
    });

    it.each(documents)('%s is rendered without waiting for sign-in', (path, title, Document) => {
        mockPathname.mockReturnValue(path);

        const html = renderToStaticMarkup(
            <AuthProvider>
                <Document />
            </AuthProvider>,
        );

        expect(html).toContain(title);
    });

    it('keeps every other page behind the loading screen', () => {
        mockPathname.mockReturnValue('/spaces');

        const html = renderToStaticMarkup(
            <AuthProvider>
                <p>app content</p>
            </AuthProvider>,
        );

        expect(html).not.toContain('app content');
    });
});
