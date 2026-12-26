import fs from 'fs';
import path from 'path';
import vm from 'vm';

interface FakeFetchEvent {
    request: { url: string };
    respondWith: (response: Promise<unknown>) => void;
}

type FetchListener = (event: FakeFetchEvent) => void;

function loadServiceWorker(fetchMock: jest.Mock) {
    const source = fs.readFileSync(path.join(process.cwd(), 'public', 'capacitor-sw.js'), 'utf8');
    const listeners: Record<string, (...args: unknown[]) => void> = {};
    const self = {
        location: { origin: 'http://localhost' },
        addEventListener: (type: string, listener: (...args: unknown[]) => void) => {
            listeners[type] = listener;
        },
        skipWaiting: jest.fn(),
        clients: { claim: jest.fn(() => Promise.resolve()) },
    };

    vm.runInNewContext(
        source,
        {
            self,
            URL,
            fetch: fetchMock,
            Promise,
        },
        { filename: 'capacitor-sw.js' },
    );

    return { fetchListener: listeners.fetch as FetchListener };
}

function dispatchFetch(listener: FetchListener, url: string) {
    let response: Promise<unknown> | undefined;
    listener({
        request: { url },
        respondWith: (promise) => {
            response = promise;
        },
    });
    return response;
}

function requestUrl(input: unknown): string {
    return typeof input === 'string' ? input : (input as { url: string }).url;
}

function createFetchMock(existingPaths: string[] = []) {
    return jest.fn((input: unknown) => {
        const url = requestUrl(input);
        const pathname = new URL(url, 'http://localhost').pathname;
        if (existingPaths.includes(pathname)) {
            return Promise.resolve({ ok: true, url: pathname });
        }
        return Promise.resolve({ ok: false, status: 404, url: pathname });
    });
}

describe('capacitor service worker route fallbacks', () => {
    it.each([
        ['/spaces/42/about', '/spaces/_/about.html'],
        ['/spaces/42/about?_rsc=abc', '/spaces/_/about.html'],
        ['/spaces/42/about.txt', '/spaces/_/about.txt'],
        ['/spaces/42/about.txt?_rsc=abc', '/spaces/_/about.txt'],
        ['/spaces/42/members', '/spaces/_/members.html'],
        ['/spaces/42/members.txt?_rsc=abc', '/spaces/_/members.txt'],
        ['/spaces/42', '/spaces/_.html'],
        ['/spaces/42.txt', '/spaces/_.txt'],
    ])('serves the catch-all file for %s when the static file is missing', async (pathname, fallback) => {
        const fetchMock = createFetchMock();
        const { fetchListener } = loadServiceWorker(fetchMock);

        const response = dispatchFetch(fetchListener, `http://localhost${pathname}`);

        expect(response).toBeDefined();
        await expect(response).resolves.toMatchObject({ url: fallback });
        expect(fetchMock.mock.calls[1][0]).toBe(fallback);
    });

    it('returns the original response when the requested file exists', async () => {
        const fetchMock = createFetchMock(['/spaces/42/about']);
        const { fetchListener } = loadServiceWorker(fetchMock);

        const response = dispatchFetch(fetchListener, 'http://localhost/spaces/42/about');

        await expect(response).resolves.toEqual({ ok: true, url: '/spaces/42/about' });
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('falls back when the original request rejects', async () => {
        const fetchMock = jest.fn((input: unknown) => {
            const url = requestUrl(input);
            if (url.startsWith('http://localhost/')) {
                return Promise.reject(new Error('network error'));
            }
            return Promise.resolve({ ok: true, url });
        });
        const { fetchListener } = loadServiceWorker(fetchMock);

        const response = dispatchFetch(fetchListener, 'http://localhost/spaces/42/about.txt');

        await expect(response).resolves.toEqual({ ok: true, url: '/spaces/_/about.txt' });
    });

    it('ignores unknown space sub-routes', () => {
        const fetchMock = createFetchMock();
        const { fetchListener } = loadServiceWorker(fetchMock);

        const response = dispatchFetch(fetchListener, 'http://localhost/spaces/42/settings');

        expect(response).toBeUndefined();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('ignores requests from other origins', () => {
        const fetchMock = createFetchMock();
        const { fetchListener } = loadServiceWorker(fetchMock);

        const response = dispatchFetch(fetchListener, 'https://other.example/spaces/42/about');

        expect(response).toBeUndefined();
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
