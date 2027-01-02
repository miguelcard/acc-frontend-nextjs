'use client';

import { useState } from 'react';
import Checkbox from '@mui/material/Checkbox';
import Dialog from '@mui/material/Dialog';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { LegalDialogContext } from '@/components/legal/LegalDocument/legal-document';
import { PrivacyPolicy } from '@/components/legal/PrivacyPolicy/privacy-policy';
import { TermsOfService } from '@/components/legal/TermsOfService/terms-of-service';

interface Props {
    checked: boolean;
    onChange: (checked: boolean) => void;
}

/**
 * The box people tick before they get an account and can write things others see. The documents open on
 * top of the form, so nothing already typed is lost by reading them.
 */
export function TermsConsent({ checked, onChange }: Props) {
    const [open, setOpen] = useState(false);
    // Kept while the dialog closes, so it does not turn blank during the animation
    const [shown, setShown] = useState<'terms' | 'privacy'>('terms');
    const close = () => setOpen(false);

    const documentLink = (name: 'terms' | 'privacy', label: string) => (
        <Link
            component="button"
            type="button"
            color="secondary"
            onClick={() => {
                setShown(name);
                setOpen(true);
            }}
            sx={{ font: 'inherit', verticalAlign: 'baseline' }}
        >
            {label}
        </Link>
    );

    return (
        <>
            <FormControlLabel
                sx={{ alignItems: 'flex-start', mx: 0 }}
                control={<Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} color="secondary" sx={{ pt: 0 }} />}
                label={
                    <Typography variant="body2">
                        I agree to the {documentLink('terms', 'Terms of Service')} and have read the{' '}
                        {documentLink('privacy', 'Privacy Policy')}.
                    </Typography>
                }
            />
            <Dialog fullScreen open={open} onClose={close}>
                <LegalDialogContext.Provider value={close}>
                    {shown === 'terms' ? <TermsOfService /> : <PrivacyPolicy />}
                </LegalDialogContext.Provider>
            </Dialog>
        </>
    );
}
