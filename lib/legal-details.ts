/**
 * Who publishes the app and how to reach them, as shown on the legal pages.
 * TODO(deploy): replace the YOUR_ values and confirm the rest before publishing (see README "Pre-launch checklist").
 */
export const LEGAL_DETAILS = {
    appName: 'AvidHabits',
    publisherName: 'Softmig Software',
    legalName: 'YOUR_LEGAL_NAME',
    country: 'YOUR_COUNTRY',
    hostingProvider: 'YOUR_HOSTING_PROVIDER',
    contactEmail: 'contact@avid-habits.com',
    minimumAge: 13,
    /** Raise this (to the date of the change) when the terms change in a way people have to accept again. */
    termsVersion: '2026-12-31',
    lastUpdated: '31 December 2026',
} as const;

/** Public documents: readable by anyone, without waiting for a session. */
export const LEGAL_PATHS: readonly string[] = ['/privacy', '/terms', '/delete-account'];

export function hasAcceptedTerms(version: string | null | undefined): boolean {
    return !!version && version >= LEGAL_DETAILS.termsVersion;
}
