'use client';

import NextLink from 'next/link';
import { ContactLink, LegalDocument, LegalSection } from '@/components/legal/LegalDocument/legal-document';
import { LEGAL_DETAILS } from '@/lib/legal-details';

const { appName, publisherName, legalName, country, hostingProvider, minimumAge } = LEGAL_DETAILS;

/** Must describe what the app and the API really do: update it together with any change to the data they handle. */
export function PrivacyPolicy() {
    return (
        <LegalDocument title="Privacy Policy">
            <p>
                {appName} is a habit-accountability app published by {publisherName} ({legalName}, {country}), who is responsible for your
                personal data. For anything about privacy, write to <ContactLink />.
            </p>

            <LegalSection heading="What we collect">
                <ul>
                    <li>
                        <strong>Account:</strong> when you open the app or website, an anonymous account with a random ID is created. If you
                        save your account, we also keep your email address. Your password is handled by Firebase Authentication; our servers
                        do not store it.
                    </li>
                    <li>
                        <strong>Profile:</strong> your username, your name if you add one, and the avatar you pick.
                    </li>
                    <li>
                        <strong>What you create:</strong> habits and their descriptions, check-ins, points, levels and streaks, spaces and
                        their names and descriptions, and your memberships and roles.
                    </li>
                    <li>
                        <strong>Invitations:</strong> the email address of anyone you invite who has no account yet or has not confirmed it. Only invite people you
                        know.
                    </li>
                    <li>
                        <strong>Terms:</strong> which version of the Terms of Service you accepted, and when.
                    </li>
                    <li>
                        <strong>Reports:</strong> if you report something, your reason, what you write and a copy of the reported text. If
                        someone reports you or your content, we keep the same about it.
                    </li>
                    <li>
                        <strong>Blocks:</strong> whom you have blocked.
                    </li>
                    <li>
                        <strong>Notifications:</strong> if you allow them, a push notification token for your device.
                    </li>
                    <li>
                        <strong>Technical data:</strong> your IP address and records of requests to our servers, used to run and protect the
                        service.
                    </li>
                </ul>
                <p>
                    Your device also stores your sign-in session and a temporary copy of your data, so the app can show it when you are
                    offline. The app contains no advertising and we do not use analytics tools to track you.
                </p>
            </LegalSection>

            <LegalSection heading="Why we use it">
                <ul>
                    <li>To provide the service you asked for: your account, habits, spaces and invitations (performance of a contract).</li>
                    <li>To keep the service working and prevent abuse (our legitimate interest).</li>
                    <li>To send you push notifications (your consent, which you can withdraw in your device settings).</li>
                </ul>
                <p>We do not sell your personal data.</p>
            </LegalSection>

            <LegalSection heading="Who can see your data">
                <ul>
                    <li>
                        <strong>Members of your spaces</strong> can see your username, name, avatar, the habits you share in that space and
                        your check-ins on them. They do not receive your email address.
                    </li>
                    <li>
                        <strong>Other signed-in users</strong> can find you by username, add you to a space, and see a summary of your level,
                        points and streaks.
                    </li>
                    <li>
                        <strong>People you invite by email</strong> receive your username and the name of the space. Until they accept,
                        members of that space can see the address the invitation was sent to.
                    </li>
                    <li>
                        <strong>Reports</strong> are seen only by us. The reported person is not told who reported them.
                    </li>
                    <li>
                        <strong>Blocks</strong> are your own list. We do not tell the person you block.
                    </li>
                </ul>
            </LegalSection>

            <LegalSection heading="Services we use">
                <ul>
                    <li>Google Firebase, for sign-in and push notifications.</li>
                    <li>Resend, to send invitation emails.</li>
                    <li>DiceBear (api.dicebear.com), which draws avatars and receives the avatar code and your IP address.</li>
                    <li>{hostingProvider}, which hosts our servers and database.</li>
                    <li>We also disclose data when the law requires it.</li>
                </ul>
                <p>
                    Some of these providers process data outside your country, including in the United States, under the safeguards the law
                    requires for such transfers.
                </p>
            </LegalSection>

            <LegalSection heading="How long we keep it">
                <p>
                    We keep your data while your account exists. Invitations that are not accepted are deleted about 30 days after they
                    expire. When you <NextLink href="/delete-account">delete your account</NextLink>, your data is removed as described
                    there. Server logs and backups can keep copies for a short time until they are overwritten. We keep reports for as long as we
                    need them to deal with the matter and any dispute about it, also if the accounts involved are deleted.
                </p>
            </LegalSection>

            <LegalSection heading="Your rights">
                <p>
                    You can ask for a copy of your data, have it corrected or deleted, restrict or object to its use, and receive it in a
                    portable format. Write to <ContactLink />. You can also complain to your data protection authority.
                </p>
            </LegalSection>

            <LegalSection heading="Children">
                <p>
                    {appName} is not meant for anyone under {minimumAge}. In some countries, including parts of the EU, people under 16 or
                    another age need a parent or guardian to consent to the use of their data. If you believe a child has given us data
                    without the consent required, write to us and we will delete it.
                </p>
            </LegalSection>

            <LegalSection heading="Changes">
                <p>We may update this policy. The date at the top shows the latest version, and we will tell you about important changes.</p>
            </LegalSection>
        </LegalDocument>
    );
}
