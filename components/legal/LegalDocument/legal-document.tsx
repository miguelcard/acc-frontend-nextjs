'use client';

import { createContext, useContext } from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import { LEGAL_DETAILS } from '@/lib/legal-details';

interface Props {
    title: string;
    children: React.ReactNode;
}

/** Holds the close function when a document is shown in a dialog on top of a form, instead of as its own page. */
export const LegalDialogContext = createContext<(() => void) | null>(null);

/** Page frame shared by the legal documents. */
export function LegalDocument({ title, children }: Props) {
    const router = useRouter();
    const closeDialog = useContext(LegalDialogContext);

    // Someone who opened the document from a link has nothing to go back to
    function handleBack() {
        if (closeDialog) closeDialog();
        else if (window.history.length > 1) router.back();
        else router.push('/');
    }

    return (
        <Container
            component="main"
            maxWidth="sm"
            sx={{
                pt: 'calc(var(--safe-area-inset-top) + 16px)',
                pb: 'calc(var(--safe-area-inset-bottom) + 48px)',
                lineHeight: 1.6,
                '& li': { mb: 0.5 },
                '& a': { textDecoration: 'underline' },
            }}
        >
            <Button
                startIcon={closeDialog ? <CloseIcon /> : <ArrowBackIcon />}
                onClick={handleBack}
                color="inherit"
                sx={{ textTransform: 'none', ml: -1 }}
            >
                {closeDialog ? 'Close' : 'Back'}
            </Button>
            <Typography component="h1" variant="h5" sx={{ fontWeight: 800, mt: 2 }}>
                {title}
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>
                {LEGAL_DETAILS.appName} · Last updated {LEGAL_DETAILS.lastUpdated}
            </Typography>
            {children}
            {!closeDialog && (
                <Box component="nav" aria-label="Legal" sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 5, fontSize: '0.85em' }}>
                    <NextLink href="/privacy">Privacy Policy</NextLink>
                    <NextLink href="/terms">Terms of Service</NextLink>
                    <NextLink href="/delete-account">Delete your account</NextLink>
                </Box>
            )}
        </Container>
    );
}

export function LegalSection({ heading, children }: { heading: string; children: React.ReactNode }) {
    return (
        <Box component="section" sx={{ mt: 3 }}>
            <Typography component="h2" variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                {heading}
            </Typography>
            {children}
        </Box>
    );
}

export function ContactLink() {
    return <a href={`mailto:${LEGAL_DETAILS.contactEmail}`}>{LEGAL_DETAILS.contactEmail}</a>;
}
