'use client';
import React, { useState, useEffect } from 'react';
import { INVITE_TOAST_DURATION_MS, InviteMembers } from './invite-members';
import { CustomSnackbar } from '@/components/shared/Snackbar/snackbar';

interface InviteMembersModalWithFeedbackProps {
    spaceId: number;
    children?: React.ReactNode;
}

/**
 * Client wrapper component for InviteMembers in modal context that provides success feedback
 * Shows a toast message when a member is successfully invited
 */
export function InviteMembersModalWithFeedback({ spaceId, children }: InviteMembersModalWithFeedbackProps) {
    const [openToast, setOpenToast] = useState<boolean>(false);
    const [toastText, setToastText] = useState<string>('Invitation email sent!');

    const handleToastClose = (event?: React.SyntheticEvent | Event, reason?: string) => {
        if (reason === 'clickaway') {
            return;
        }
        setOpenToast(false);
    };

    const handleToastOpen = (message?: string) => {
        setToastText(message ?? 'Invitation email sent!');
        setOpenToast(true);
    };

    // Auto-close toast after the invite toast duration
    useEffect(() => {
        if (openToast) {
            const timer = setTimeout(() => {
                setOpenToast(false);
            }, INVITE_TOAST_DURATION_MS);
            return () => clearTimeout(timer);
        }
    }, [openToast]);

    return (
        <>
            <InviteMembers
                spaceId={spaceId}
                handleToastOpen={handleToastOpen}
            >
                {children}
            </InviteMembers>
            <CustomSnackbar
                isOpen={openToast}
                handleCloseToast={handleToastClose}
                text={toastText}
                autoHideDuration={INVITE_TOAST_DURATION_MS}
            />
        </>
    );
}
