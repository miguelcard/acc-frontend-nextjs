import * as Yup from 'yup';
import { checkUsernameOrEmailExist } from '@/lib/fetch-mutations';

/**
 * Username rules, shared by every place where a user chooses one (the "Choose your username" gate and
 * the invite signup page). They mirror the backend rules, which are the source of truth:
 * - 3–20 chars, alphanumeric + dashes/underscores
 * - cannot use the "fb_" prefix reserved for placeholder usernames
 * - not taken yet (async check against the backend)
 */
/**
 * Synchronous username rules (no backend call), for live field validation.
 * The full `usernameSchema` below adds the async availability check.
 */
export const usernameFormatSchema = Yup
    .string()
    .required('Username is required')
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be at most 20 characters')
    .matches(
        /^[a-zA-Z0-9_-]+$/,
        'Username can only contain letters, numbers, dashes, and underscores'
    )
    .test('no-reserved-prefix', 'Username cannot start with "fb_"', function (value) {
        if (!value) return true;
        return !value.toLowerCase().startsWith('fb_');
    });

export const usernameSchema = usernameFormatSchema
    .test('unique', 'Username is already taken', async function (value) {
        if (!value || value.length < 3) return true; // skip check for incomplete input
        const exists = await checkUsernameOrEmailExist(value, null);
        return !exists.username_taken;
    });

/**
 * Validates a username outside of a Formik form.
 * @returns the first validation message, or undefined when the username is valid
 */
export async function getUsernameError(username: string): Promise<string | undefined> {
    try {
        await usernameSchema.validate(username);
        return undefined;
    } catch (err) {
        if (err instanceof Yup.ValidationError) return err.message;
        throw err;
    }
}
