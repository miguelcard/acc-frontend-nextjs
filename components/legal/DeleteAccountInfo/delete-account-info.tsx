'use client';

import { ContactLink, LegalDocument, LegalSection } from '@/components/legal/LegalDocument/legal-document';
import { LEGAL_DETAILS } from '@/lib/legal-details';

const { appName, publisherName } = LEGAL_DETAILS;

/** The web page Google Play asks for: how to request deletion without installing the app again. */
export function DeleteAccountInfo() {
    return (
        <LegalDocument title="Delete your account">
            <p>
                You can have your {appName} account, published by {publisherName}, and its data deleted at any time.
            </p>

            <LegalSection heading="In the app">
                <ol>
                    <li>Open your profile.</li>
                    <li>
                        Choose <strong>Delete account</strong>.
                    </li>
                    <li>Enter your password, or if you are a guest, type the confirmation word.</li>
                    <li>
                        Choose <strong>Delete my account</strong>. The deletion happens immediately and cannot be undone.
                    </li>
                </ol>
            </LegalSection>

            <LegalSection heading="Without the app">
                <p>
                    Write to <ContactLink /> from the email address of your account, with the subject “Delete my account” and your username.
                    We delete the account within 30 days and confirm by email. If your account has no email address, send your username and
                    we will ask for details that show it is yours.
                </p>
            </LegalSection>

            <LegalSection heading="What is deleted">
                <ul>
                    <li>Your sign-in account, email address and profile.</li>
                    <li>Your habits, check-ins, points, levels and streaks.</li>
                    <li>Your memberships, your notification tokens and unaccepted invitations sent to your email address.</li>
                    <li>Spaces in which you were the only member.</li>
                    <li>Your list of blocked people, and your place on anyone else&apos;s.</li>
                </ul>
            </LegalSection>

            <LegalSection heading="What remains">
                <ul>
                    <li>Spaces with other members, including their names and descriptions. Another member takes over.</li>
                    <li>Unaccepted invitations you sent to others, until they are cleared about 30 days after they expire.</li>
                    <li>Reports you sent or that are about you. The copy of the reported text in them can include your username.</li>
                    <li>Server logs and backups, for a short time until they are overwritten.</li>
                </ul>
            </LegalSection>
        </LegalDocument>
    );
}
