import { getIdToken } from '@/lib/auth/firebase-auth';
import { getAppCheckToken } from '@/lib/firebase-app-check';
import { USERNAME_REQUIRED_EVENT } from '@/lib/auth/username-required-event';

const REQUEST_TIMEOUT_MS = 9000;

/**
 * The backend refuses everything except choosing a username while an account has none. Tell the app, so the
 * username gate can ask for one even when this device still remembers an old "username chosen" flag
 * (e.g. the account was deleted on the backend while the device kept its session).
 */
async function announceIfUsernameRequired(response: Response): Promise<void> {
    if (response.status !== 403 || typeof window === 'undefined') return;
    try {
        const body = await response.clone().json();
        if (body?.error?.code === 'USERNAME_REQUIRED') {
            window.dispatchEvent(new Event(USERNAME_REQUIRED_EVENT));
        }
    } catch {
        // not a JSON body: nothing to announce
    }
}

/**
 * Injects the App Check token header into a Headers object.
 * Silently skips if App Check is not initialized (e.g., native Capacitor).
 */
async function attachAppCheckHeader(headers: Headers): Promise<void> {
    const appCheckToken = await getAppCheckToken();
    if (appCheckToken) {
        headers.set('X-Firebase-AppCheck', appCheckToken);
    }
}

/**
 * A fetch wrapper that:
 * 1. Injects a fresh Firebase ID token (Authorization: Bearer …) into every request
 * 2. Injects a Firebase App Check token (X-Firebase-AppCheck) for request verification
 * 3. On a 401 response, force-refreshes the token and retries the request ONCE
 * 4. Aborts requests that take longer than REQUEST_TIMEOUT_MS (default 9s)
 *
 * Use this instead of raw `fetch()` + `getAuthHeader()` for all authenticated API calls.
 */
export async function authenticatedFetch(
    input: RequestInfo | URL,
    init?: RequestInit
): Promise<Response> {
    // --- First attempt: use cached (or auto-refreshed) token ---
    const token = await getIdToken(false);
    const headers = new Headers(init?.headers);
    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }
    await attachAppCheckHeader(headers);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
        response = await fetch(input, { ...init, headers, signal: controller.signal });
    } finally {
        clearTimeout(timeoutId);
    }

    // --- If 401, force-refresh the token and retry once ---
    if (response.status === 401) {
        const freshToken = await getIdToken(true); // forceRefresh = true
        if (freshToken) {
            headers.set('Authorization', `Bearer ${freshToken}`);
            await attachAppCheckHeader(headers); // refresh App Check token too
            const retryController = new AbortController();
            const retryTimeoutId = setTimeout(() => retryController.abort(), REQUEST_TIMEOUT_MS);
            try {
                const retried = await fetch(input, { ...init, headers, signal: retryController.signal });
                await announceIfUsernameRequired(retried);
                return retried;
            } finally {
                clearTimeout(retryTimeoutId);
            }
        }
    }

    await announceIfUsernameRequired(response);
    return response;
}
