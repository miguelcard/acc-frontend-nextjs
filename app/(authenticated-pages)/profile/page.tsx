'use client';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import toast from 'react-hot-toast';
import ChangeUserAvatarModal from '@/components/profile/ChangeUserAvatarModal/change-user-avatar-modal';
import ChangeUserFields from '@/components/profile/ChangeUserFields/change-user-fields';
import XPCard from '@/components/profile/XPCard/xp-card';
import VerifyEmailNotice from '@/components/profile/VerifyEmailNotice/verify-email-notice';
import { getDisplayEmail } from '@/lib/utils/email';
import { useUser } from '@/lib/hooks/queries';
import QueryError from '@/components/shared/QueryError/query-error';
import { LegalLinks } from '@/components/shared/LegalLinks/legal-links';
import { BlockedUsers } from '@/components/profile/BlockedUsers/blocked-users';


/**
 * Page where user sees his profile and can edit his data
 */
export default function Profile() {
    const { data: user, isLoading, isError, refetch } = useUser();

    if (isLoading && !user) {
        return (
            <Box
                sx={{
                    py: 6,
                    display: "flex",
                    justifyContent: "center"
                }}><CircularProgress color="secondary" size={60} /></Box>
        );
    }

    if ((isError && !user) || !user) {
        return (
            <Container component="section" maxWidth="lg">
                <QueryError onRetry={() => refetch()} />
            </Container>
        );
    }

    return (
        <>
            <Container component="section" maxWidth="lg" sx={{ pb: 5 }}>
                <Box
                    sx={{
                        display: "flex",
                        flexDirection: 'column',
                        justifyContent: "center",
                        alignItems: "center"
                    }}>
                    <Typography
                        sx={{
                            fontSize: '1.3em',
                            fontWeight: 800,
                            pt: 4,
                            pb: 6
                        }}>
                        Profile
                    </Typography>

                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 3,
                            maxWidth: '100%',
                            px: 2
                        }}>
                        <ChangeUserAvatarModal user={user} />
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 0.5,
                                minWidth: 0
                            }}>
                            <Typography
                                sx={{
                                    fontSize: '1.6em',
                                    fontWeight: 600,
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }}>
                                {user.username}
                            </Typography>
                            <IconButton
                                size='small'
                                onClick={() => {
                                    navigator.clipboard.writeText(user.username);
                                    toast('Username copied to clipboard', { icon: '📋' });
                                }}
                                sx={{ color: 'text.secondary' }}
                            >
                                <ContentCopyIcon sx={{ fontSize: '0.9rem' }} />
                            </IconButton>
                        </Box>
                    </Box>
                    {getDisplayEmail(user.email) && (
                        <Typography
                            sx={{
                                fontSize: '1em',
                                fontWeight: 500,
                                pt: 3,
                                maxWidth: '100%',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                px: 2
                            }}>
                            {user.email}
                        </Typography>
                    )}

                    <VerifyEmailNotice />

                    {/* XP & level card */}
                    <Box
                        sx={{
                            width: '100%',
                            display: 'flex',
                            justifyContent: 'center',
                            px: 2,
                            pt: 3
                        }}>
                        <XPCard />
                    </Box>

                    <ChangeUserFields user={user} />

                    <BlockedUsers />

                    <LegalLinks />

                </Box>
            </Container>
        </>
    );
}
