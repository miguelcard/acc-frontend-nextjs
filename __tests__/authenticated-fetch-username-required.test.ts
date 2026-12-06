/**
 * @jest-environment jsdom
 */
const mockGetIdToken = jest.fn();
jest.mock('@/lib/auth/firebase-auth', () => ({ getIdToken: (...args: unknown[]) => mockGetIdToken(...args) }));
jest.mock('@/lib/firebase-app-check', () => ({ getAppCheckToken: jest.fn().mockResolvedValue(null) }));

import { authenticatedFetch } from '@/lib/authenticated-fetch';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';

const response = (status: number, body: unknown) => ({
    status,
    ok: status >= 200 && status < 300,
    clone: () => ({ json: async () => body }),
});

let listener: jest.Mock;

beforeEach(() => {
    jest.clearAllMocks();
    mockGetIdToken.mockResolvedValue('tok');
    listener = jest.fn();
    window.addEventListener(USERNAME_REQUIRED_EVENT, listener);
});

afterEach(() => {
    window.removeEventListener(USERNAME_REQUIRED_EVENT, listener);
});

describe('authenticatedFetch announces "username required"', () => {
    it('fires the event on a 403 with the USERNAME_REQUIRED code and still returns the response', async () => {
        const res = response(403, { detail: 'Choose a username to continue.', error: { code: 'USERNAME_REQUIRED' } });
        global.fetch = jest.fn().mockResolvedValue(res) as any;

        await expect(authenticatedFetch('https://api.test/x')).resolves.toBe(res);

        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('stays quiet for other 403s, other statuses and non-JSON bodies', async () => {
        for (const res of [
            response(403, { detail: 'You do not have permission.' }),
            response(400, { error: { code: 'USERNAME_REQUIRED' } }),
            response(200, {}),
            { status: 403, ok: false, clone: () => ({ json: async () => { throw new Error('not json'); } }) },
        ]) {
            global.fetch = jest.fn().mockResolvedValue(res) as any;
            await authenticatedFetch('https://api.test/x');
        }

        expect(listener).not.toHaveBeenCalled();
    });
});
