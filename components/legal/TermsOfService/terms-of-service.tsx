'use client';

import NextLink from 'next/link';
import { ContactLink, LegalDocument, LegalSection } from '@/components/legal/LegalDocument/legal-document';
import { LEGAL_DETAILS } from '@/lib/legal-details';

const { appName, publisherName, legalName, country, minimumAge } = LEGAL_DETAILS;

export function TermsOfService() {
    return (
        <LegalDocument title="Terms of Service">
            <p>
                These terms are an agreement between you and {publisherName} ({legalName}, {country}) about using {appName}. By using the
                app you accept them and our <NextLink href="/privacy">Privacy Policy</NextLink>. If you do not agree, do not use the app.
            </p>

            <LegalSection heading="Who can use it">
                <p>
                    You must be at least {minimumAge} years old. If the law where you live requires you to be older to agree to these terms
                    or to the use of your data, you need a parent or guardian to agree for you.
                </p>
            </LegalSection>

            <LegalSection heading="Your account">
                <p>
                    You can start as a guest. A guest account exists only on your device: if you remove the app or clear its data without
                    saving the account, you lose access to it. Keep your password safe. You are responsible for what happens under your
                    account.
                </p>
            </LegalSection>

            <LegalSection heading="Your content">
                <p>
                    What you write and record stays yours. You allow us to store it, process it and show it to the people you share spaces
                    with, as far as needed to run the service.
                </p>
            </LegalSection>

            <LegalSection heading="What is not allowed">
                <p>Do not use usernames, names, space or habit texts, invitations or any other part of the service to:</p>
                <ul>
                    <li>harass, bully, threaten or humiliate anyone;</li>
                    <li>spread hatred against people because of who they are;</li>
                    <li>share sexual content, or anything that sexualises or endangers children;</li>
                    <li>promote violence, self-harm or anything illegal;</li>
                    <li>impersonate someone or publish their personal information without permission;</li>
                    <li>send spam, or add or invite people who do not want to be added;</li>
                    <li>infringe the rights of others, or attack, overload or misuse the service.</li>
                </ul>
            </LegalSection>

            <LegalSection heading="Reporting and moderation">
                <p>
                    In the app you can report a member from their profile, a space from its menu, and someone else&apos;s habit after tapping its name.
                    You can also block someone from their profile, or write to <ContactLink />. We review reports and may remove content, or suspend or delete accounts that
                    break these terms.
                </p>
            </LegalSection>

            <LegalSection heading="The service">
                <p>
                    {appName} is provided free of charge and as it is. It may change, be interrupted or be discontinued. It helps you keep
                    track of habits and is not medical, psychological or other professional advice.
                </p>
            </LegalSection>

            <LegalSection heading="Liability">
                <p>
                    As far as the law allows, we are not liable for indirect damage or loss of data arising from use of the service. Nothing
                    in these terms limits liability that the law does not allow to be limited, or your rights as a consumer.
                </p>
            </LegalSection>

            <LegalSection heading="Ending">
                <p>
                    You can <NextLink href="/delete-account">delete your account</NextLink> at any time. We may end your access if you break
                    these terms.
                </p>
            </LegalSection>

            <LegalSection heading="Law and changes">
                <p>
                    The law of {country} applies, without taking away protections you have where you live. We may update these terms and will
                    tell you about important changes. Questions: <ContactLink />.
                </p>
            </LegalSection>
        </LegalDocument>
    );
}
