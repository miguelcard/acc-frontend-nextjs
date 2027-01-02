const mockAuthenticatedFetch = jest.fn();

jest.mock('@/lib/authenticated-fetch', () => ({ authenticatedFetch: mockAuthenticatedFetch }));
// fetch-mutations transitively imports lib/firebase, which initialises the real Firebase SDK
// (needs an API key). The code under test never touches it, so replace it.
jest.mock('@/lib/firebase', () => ({ app: {}, auth: {} }));
jest.mock('@/lib/auth/firebase-auth', () => ({}));

import { acceptInvite, blockUser, createReport, createSpaceRole, revokePendingInvite, unblockUser } from '@/lib/fetch-mutations';
import { getPendingInvites } from '@/lib/fetch-queries';
import { getApiErrorMessage } from '@/lib/utils/utils';
import { GENERIC_ERROR_MESSAGE } from '@/lib/types-and-constants';
import { queryKeys } from '@/lib/query-keys';

const jsonResponse = (status: number, body: unknown) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
});

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    process.env.NEXT_PUBLIC_API = 'https://api.test';
});

describe('getPendingInvites', () => {
    it('GETs the invites of the space and returns the paginated body', async () => {
        const body = { count: 1, next: null, previous: null, results: [{ id: 5, email: 'a@test.com', can_revoke: true }] };
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(200, body));

        await expect(getPendingInvites(12)).resolves.toEqual(body);

        const [url, init] = mockAuthenticatedFetch.mock.calls[0];
        expect(url).toBe('https://api.test/v1/spaces/12/invites/');
        expect(init.method).toBe('GET');
    });

    it('throws on failure so React Query can manage the error state', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(404, { detail: 'Not found.' }));
        await expect(getPendingInvites(12)).rejects.toThrow('Not found.');
    });
});

describe('revokePendingInvite', () => {
    it('sends DELETE to the invite url and returns {} on 204', async () => {
        mockAuthenticatedFetch.mockResolvedValue({ ok: true, status: 204 });

        await expect(revokePendingInvite(12, 5)).resolves.toEqual({});

        const [url, init] = mockAuthenticatedFetch.mock.calls[0];
        expect(url).toMatch(/\/v1\/spaces\/12\/invites\/5$/);
        expect(init.method).toBe('DELETE');
    });

    it('surfaces the backend message when the user is not allowed to revoke (403)', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(403, { detail: 'Only a space admin or the person who sent the invite can revoke it.' }));
        await expect(revokePendingInvite(12, 5)).resolves.toEqual({
            error: 'Only a space admin or the person who sent the invite can revoke it.',
        });
    });

    it('explains that the invite is gone when the backend answers 404 (accepted or already cancelled)', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(404, { detail: 'No PendingInvite matches the given query.' }));
        await expect(revokePendingInvite(12, 5)).resolves.toEqual({ error: 'This invitation is no longer pending.' });
    });

    it('returns the generic message for other failures and for network errors', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(500, { detail: 'boom' }));
        await expect(revokePendingInvite(12, 5)).resolves.toEqual({ error: GENERIC_ERROR_MESSAGE });

        mockAuthenticatedFetch.mockRejectedValue(new Error('offline'));
        await expect(revokePendingInvite(12, 5)).resolves.toEqual({ error: GENERIC_ERROR_MESSAGE });
    });
});

describe('space member limit error', () => {
    const limitResponse = {
        detail: 'This space has reached the maximum of 7 members on the free tier. No more people can be added or invited.',
        error: { code: 'SPACE_MEMBER_LIMIT_REACHED', meta: { limit: 7 } },
    };

    it('is mapped to a message that includes the limit', () => {
        const message = getApiErrorMessage({ status: 400, ...limitResponse });
        expect(message).toContain('maximum of 7 members');
        expect(message).toContain('cancel a pending invitation');
    });

    it('createSpaceRole returns that message as a string, not the raw error object', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(400, limitResponse));

        const result = await createSpaceRole({ username_email: 'x@test.com', role: 'member', space: 12 }, 12);

        expect(typeof result.error).toBe('string');
        expect(result.error).toContain('maximum of 7 members');
    });

    it('createSpaceRole shows a readable message when the invite rate limit is hit (429)', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(429, {
            detail: 'Too many invitations sent. Please try again later.',
            error: { code: 'RATE_LIMIT_EXCEEDED', meta: { limit: 10, window: '1 hour', action: 'invitations' } },
        }));

        const result = await createSpaceRole({ username_email: 'x@test.com', role: 'member', space: 12 }, 12);

        expect(result.error).toBe("You've reached the limit of 10 invitations per 1 hour. Please try again later.");
    });

    it('rate limit message falls back to a generic one when the backend sends no details', () => {
        expect(getApiErrorMessage({ status: 429, detail: '', error: { code: 'RATE_LIMIT_EXCEEDED' } }))
            .toBe('Too many requests. Please wait a moment and try again.');
    });

    it('createSpaceRole keeps the email delivery message for 5xx responses', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(503, { detail: "We can't send invitation emails right now." }));
        const result = await createSpaceRole({ username_email: 'x@test.com', role: 'member', space: 12 }, 12);
        expect(result.error).toBe("We can't send invitation emails right now.");
    });

    it('createSpaceRole shows the already-member message instead of the raw error object', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(400, {
            detail: 'User is already a member of this space.',
            error: { code: 'ALREADY_SPACE_MEMBER' },
        }));

        const result = await createSpaceRole({ username_email: 'miggy', role: 'member', space: 12 }, 12);

        expect(result.error).toBe('User is already a member of this space.');
    });
});

describe('queryKeys.spaceInvites', () => {
    it('lives under the space key, so invalidating the space also refreshes the invites', () => {
        expect(queryKeys.spaceInvites(12)).toEqual(['space', 12, 'invites']);
        expect(queryKeys.spaceInvites(12).slice(0, 2)).toEqual(queryKeys.space(12));
    });
});

describe('acceptInvite', () => {
    it('sends the accepted terms together with the username of a new account', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(201, {}));

        await acceptInvite('tok', 'newbie', '2026-12-31');

        const [, init] = mockAuthenticatedFetch.mock.calls[0];
        expect(JSON.parse(init.body)).toEqual({ token: 'tok', username: 'newbie', terms_version: '2026-12-31' });
    });
});

describe('createReport', () => {
    const report = { target_type: 'space' as const, target_id: 4, reason: 'spam' };

    it('posts the report', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(201, { id: 1 }));

        await expect(createReport(report)).resolves.toEqual({ id: 1 });

        const [url, init] = mockAuthenticatedFetch.mock.calls[0];
        expect(url).toBe('https://api.test/v1/reports/');
        expect(init.method).toBe('POST');
        expect(JSON.parse(init.body)).toEqual(report);
    });

    it('passes on the rate limit message and hides other server errors', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(429, { detail: 'Too many reports sent. Please try again later.' }));
        await expect(createReport(report)).resolves.toEqual({ error: 'Too many reports sent. Please try again later.' });

        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(404, { detail: 'Not found.' }));
        await expect(createReport(report)).resolves.toEqual({ error: GENERIC_ERROR_MESSAGE });
    });
});

describe('blockUser / unblockUser', () => {
    it('posts the user id to block and deletes it to unblock', async () => {
        mockAuthenticatedFetch.mockResolvedValue(jsonResponse(201, {}));
        await expect(blockUser(7)).resolves.toEqual({});
        mockAuthenticatedFetch.mockResolvedValue({ ok: true, status: 204 });
        await expect(unblockUser(7)).resolves.toEqual({});

        const [[blockUrl, blockInit], [unblockUrl, unblockInit]] = mockAuthenticatedFetch.mock.calls;
        expect([blockUrl, blockInit.method, blockInit.body]).toEqual(['https://api.test/v1/blocks/', 'POST', '{"user_id":7}']);
        expect([unblockUrl, unblockInit.method]).toEqual(['https://api.test/v1/blocks/7/', 'DELETE']);
    });

    it('returns an error instead of throwing', async () => {
        mockAuthenticatedFetch.mockRejectedValue(new Error('offline'));

        await expect(blockUser(7)).resolves.toEqual({ error: GENERIC_ERROR_MESSAGE });
        await expect(unblockUser(7)).resolves.toEqual({ error: GENERIC_ERROR_MESSAGE });
    });
});
