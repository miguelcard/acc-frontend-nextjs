'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import { CustomSnackbar } from '@/components/shared/Snackbar/snackbar';
import UserAvatar from '@/components/shared/UserAvatar/user-avatar';
import { MemberProfileModal } from '@/components/shared/SpaceMembers/member-profile-modal';
import { PendingInvitesList } from '@/components/shared/SpaceMembers/pending-invites-list';
import { InviteMembers, INVITE_TOAST_DURATION_MS } from '@/components/space/MoreOptionsMenu/invite-members';
import { SPACE_MEMBERS_LIST_LIMIT, useSpaceMembers } from '@/lib/hooks/queries';
import { MemberT } from '@/lib/types-and-constants';

interface SpaceAboutMembersProps {
    spaceId: number;
    isAdmin: boolean;
}

/**
 * Compact, read-only overview of the space members for the "About space" page.
 * Any member can invite (the backend allows adding regular members); admins also
 * get a link to the full members page, where roles and removals are managed.
 */
export function SpaceAboutMembers({ spaceId, isAdmin }: SpaceAboutMembersProps) {
    const router = useRouter();
    const { data: response, isLoading } = useSpaceMembers(spaceId, SPACE_MEMBERS_LIST_LIMIT);
    const [selectedMember, setSelectedMember] = useState<MemberT | null>(null);
    const [toastMessage, setToastMessage] = useState<string>('');
    const [openToast, setOpenToast] = useState<boolean>(false);

    const members: MemberT[] = response?.results ?? [];

    return (
        <Box>
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between"
                }}>
                <Typography
                    variant="subtitle2"
                    sx={{
                        fontWeight: 600,
                        color: "text.secondary"
                    }}>
                    Members{response ? ` (${response.count})` : ''}
                </Typography>
                <DialogModal
                    button={
                        <IconButton size="small" aria-label="Invite member" color="secondary">
                            <PersonAddIcon fontSize="small" />
                        </IconButton>
                    }
                    childrenTitle="Invite member"
                    childrenBody={
                        <InviteMembers
                            spaceId={spaceId}
                            handleToastOpen={(message?: string) => {
                                setToastMessage(message ?? 'Invitation email sent!');
                                setOpenToast(true);
                            }}
                        />
                    }
                    keyboardLift={1}
                />
            </Box>

            {isLoading && (
                <Box
                    sx={{
                        py: 2,
                        display: "flex",
                        justifyContent: "center"
                    }}>
                    <CircularProgress size={24} />
                </Box>
            )}

            {!isLoading && members.length === 0 && (
                <Box sx={{
                    py: 2
                }}>
                    <Typography variant="body2" sx={{
                        color: "text.secondary"
                    }}>
                        No members found in this space.
                    </Typography>
                </Box>
            )}

            {members.length > 0 && (
                <List sx={{ width: '100%', bgcolor: 'transparent' }}>
                    {members.map((member) => (
                        <ListItemButton
                            key={member.id}
                            onClick={() => setSelectedMember(member)}
                            sx={{ px: 0, py: 0.5, borderRadius: 1 }}
                        >
                            <ListItemAvatar>
                                <UserAvatar user={member} circleDiameter={40} />
                            </ListItemAvatar>
                            <ListItemText
                                primary={
                                    <Box
                                        sx={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 1
                                        }}>
                                        <Typography component="span" variant="body1" sx={{
                                            fontWeight: 500
                                        }}>
                                            {member.username}
                                        </Typography>
                                        {member.spacerole?.role === 'admin' && (
                                            <Chip
                                                label="Admin"
                                                size="small"
                                                sx={{
                                                    fontSize: '0.7rem',
                                                    height: 20,
                                                    bgcolor: 'rgba(82, 73, 245, 0.15)',
                                                    color: 'rgba(82, 73, 245, 0.95)',
                                                    fontWeight: 600,
                                                }}
                                            />
                                        )}
                                    </Box>
                                }
                                secondary={
                                    <Typography component="span" variant="body2" sx={{
                                        color: "text.secondary"
                                    }}>
                                        {member.name || ''}
                                    </Typography>
                                }
                            />
                        </ListItemButton>
                    ))}
                </List>
            )}

            <PendingInvitesList spaceId={spaceId} />

            {isAdmin && (
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "center",
                        pt: 1
                    }}>
                    <Button size="small" color="secondary" sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.95rem' }} onClick={() => router.push(`/spaces/${spaceId}/members`)}>
                        Manage members
                    </Button>
                </Box>
            )}

            <MemberProfileModal
                member={selectedMember}
                open={!!selectedMember}
                onClose={() => setSelectedMember(null)}
            />
            <CustomSnackbar
                isOpen={openToast}
                text={toastMessage}
                handleCloseToast={() => setOpenToast(false)}
                autoHideDuration={INVITE_TOAST_DURATION_MS}
            />
        </Box>
    );
}
