'use client';
import React, { useState } from 'react';
import { formatDistanceToNowStrict } from 'date-fns';
import { Avatar, Box, Dialog, DialogContent, DialogTitle, IconButton, List, ListItem, ListItemAvatar, ListItemText, Typography } from '@mui/material';
import { grey } from '@mui/material/colors';
import CloseIcon from '@mui/icons-material/Close';
import MailOutlineIcon from '@mui/icons-material/MailOutlineOutlined';
import { CustomSnackbar } from '@/components/shared/Snackbar/snackbar';
import { WarningConfirmationForm } from '@/components/shared/WarningConfirmationForm/warning-confirmation-form';
import { usePendingInvites } from '@/lib/hooks/queries';
import { useRevokePendingInvite } from '@/lib/hooks/mutations';
import { PendingInviteT } from '@/lib/types-and-constants';

function expiryLabel(expiresAt: string): string {
    const expires = new Date(expiresAt);
    if (expires.getTime() <= Date.now()) return 'Expired';
    return `Expires in ${formatDistanceToNowStrict(expires)}`;
}

/**
 * Invitations sent to emails without an account that have not been accepted yet. Each one holds a seat
 * in the space, so they are listed here and can be cancelled to free the seat (and kill the invite link).
 * Renders nothing when there are none. Admins and the person who sent an invite can cancel it,
 * the backend tells which ones through `can_revoke`.
 */
export function PendingInvitesList({ spaceId }: { spaceId: number }) {
    const { data } = usePendingInvites(spaceId);
    const revokeMutation = useRevokePendingInvite(spaceId);
    const [inviteToRevoke, setInviteToRevoke] = useState<PendingInviteT | null>(null);
    const [openToast, setOpenToast] = useState<boolean>(false);

    const invites: PendingInviteT[] = data?.results ?? [];

    return (
        <>
            {invites.length > 0 && (
                <Box sx={{
                    pt: 2
                }}>
                    <Typography
                        variant="subtitle2"
                        sx={{
                            fontWeight: 600,
                            color: "text.secondary"
                        }}>
                        Pending invitations ({invites.length})
                    </Typography>
                    <Typography
                        variant="caption"
                        sx={{
                            color: "text.secondary",
                            display: "block"
                        }}>
                        Each one holds a seat until it is accepted or expires.
                    </Typography>
                    <List sx={{ width: '100%', bgcolor: 'transparent' }}>
                        {invites.map((invite) => (
                            <ListItem
                                key={invite.id}
                                // pr reserves room for the cancel button (it is absolutely positioned), so long emails wrap instead of going under it
                                sx={{ pl: 0, pr: 6, py: 0.5 }}
                                secondaryAction={
                                    invite.can_revoke ? (
                                        <IconButton
                                            edge="end"
                                            aria-label={`Cancel invitation for ${invite.email}`}
                                            onClick={() => setInviteToRevoke(invite)}
                                            disabled={revokeMutation.isPending}
                                            sx={{ color: grey[500] }}
                                        >
                                            <CloseIcon fontSize="small" />
                                        </IconButton>
                                    ) : undefined
                                }
                            >
                                <ListItemAvatar>
                                    <Avatar sx={{ width: 40, height: 40, bgcolor: 'grey.300', color: 'grey.700' }}>
                                        <MailOutlineIcon fontSize="small" />
                                    </Avatar>
                                </ListItemAvatar>
                                <ListItemText
                                    sx={{ minWidth: 0 }}
                                    primary={
                                        <Typography
                                            component="span"
                                            variant="body1"
                                            sx={{
                                                fontWeight: 500,
                                                overflowWrap: 'anywhere'
                                            }}>
                                            {invite.email}
                                        </Typography>
                                    }
                                    secondary={
                                        <Typography
                                            component="span"
                                            variant="body2"
                                            sx={{
                                                color: "text.secondary",
                                                display: "block"
                                            }}>
                                            {[invite.invited_by_username ? `Invited by ${invite.invited_by_username}` : null, expiryLabel(invite.expires_at)]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </Typography>
                                    }
                                />
                            </ListItem>
                        ))}
                    </List>
                </Box>
            )}

            <Dialog open={inviteToRevoke !== null} onClose={() => setInviteToRevoke(null)} fullWidth maxWidth="sm">
                <DialogTitle sx={{ m: 0, pt: 2, textAlign: 'center' }}>
                    Cancel Invitation
                </DialogTitle>
                <IconButton
                    aria-label="close"
                    onClick={() => setInviteToRevoke(null)}
                    sx={{ position: 'absolute', right: 8, top: 8, color: (theme) => theme.palette.grey[500] }}
                >
                    <CloseIcon />
                </IconButton>
                <DialogContent sx={{ px: 4 }}>
                    <WarningConfirmationForm
                        warningMessage={`Cancel the invitation sent to ${inviteToRevoke?.email ?? 'this email'}? Their invitation link will stop working and the seat will be free again. You can invite them again later.`}
                        submitButtonText="Cancel Invitation"
                        errorFallbackMessage="Unable to cancel the invitation, please try again later."
                        onConfirm={async () => {
                            if (!inviteToRevoke) return;
                            const result = await revokeMutation.mutateAsync({ inviteId: inviteToRevoke.id });
                            if (result?.error) {
                                return { error: result.error };
                            }
                            setOpenToast(true);
                        }}
                        handleCloseDialog={() => setInviteToRevoke(null)}
                    />
                </DialogContent>
            </Dialog>

            {/* Outside the list so the toast survives revoking the last invitation (the list disappears) */}
            <CustomSnackbar isOpen={openToast} text="Invitation cancelled." handleCloseToast={() => setOpenToast(false)} />
        </>
    );
}
