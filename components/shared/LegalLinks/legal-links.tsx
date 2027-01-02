import NextLink from 'next/link';
import Box from '@mui/material/Box';

const LINKS = [
    { href: '/privacy', label: 'Privacy Policy' },
    { href: '/terms', label: 'Terms of Service' },
];

/** Links to the legal documents, for places inside the app. */
export function LegalLinks() {
    return (
        <Box component="nav" aria-label="Legal" sx={{ display: 'flex', justifyContent: 'center', gap: 3, py: 3, fontSize: '0.85em' }}>
            {LINKS.map(({ href, label }) => (
                <NextLink key={href} href={href}>
                    {label}
                </NextLink>
            ))}
        </Box>
    );
}
