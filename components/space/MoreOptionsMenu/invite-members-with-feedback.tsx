'use client';
import React, { useState, useEffect } from 'react';
import { INVITE_TOAST_DURATION_MS, InviteMembers } from './invite-members';
import { CustomSnackbar } from '@/components/shared/Snackbar/snackbar';

interface InviteMembersWithFeedbackProps {
    spaceId: number;
}

/**
 * Client wrapper component for InviteMembers that provides success feedback.
 * React Query handles cache invalidation — no need for router.refresh().
 */
export function InviteMembersWithFeedback({ spaceId }: InviteMembersWithFeedbackProps) {
    const [openToast, setOpenToast] = useState<boolean>(false);
    const [toastText, setToastText] = useState<string>('');

    // Auto-close toast after the invite toast duration
    useEffect(() => {
        if (openToast) {
            const timer = setTimeout(() => {
                setOpenToast(false);
            }, INVITE_TOAST_DURATION_MS);
            return () => clearTimeout(timer);
        }
    }, [openToast]);

    const handleToastClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') {
            return;
        }
        setOpenToast(false);
    };

    // The message depends on what happened: an existing user was added, or an invitation email was sent
    const handleToastOpen = (message?: string) => {
        setToastText(message ?? 'Invitation email sent!');
        setOpenToast(true);
    };

    return (
        <>
            <InviteMembers
                spaceId={spaceId}
                handleToastOpen={handleToastOpen}
            />
            <CustomSnackbar
                isOpen={openToast}
                handleCloseToast={handleToastClose}
                text={toastText}
                autoHideDuration={INVITE_TOAST_DURATION_MS}
            />
        </>
    );
}
