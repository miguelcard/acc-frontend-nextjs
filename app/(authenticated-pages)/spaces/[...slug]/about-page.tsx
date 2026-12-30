'use client';
import { usePathname } from 'next/navigation';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import CssBaseline from '@mui/material/CssBaseline';
import CircularProgress from '@mui/material/CircularProgress';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import ButtonBase from '@mui/material/ButtonBase';
import Divider from '@mui/material/Divider';
import EditIcon from '@mui/icons-material/Edit';
import { BackButtonAutoRouted } from '@/components/shared/back-button-auto-routed';
import { SpaceIconLogic } from '@/components/shared/space-icon';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import QueryError from '@/components/shared/QueryError/query-error';
import { ChangeAvatar } from '@/components/space/MoreOptionsMenu/change-avatar';
import { SpaceAboutTitle } from '@/components/space/SpaceAbout/space-about-title';
import { SpaceAboutDescription } from '@/components/space/SpaceAbout/space-about-description';
import { SpaceAboutMembers } from '@/components/space/SpaceAbout/space-about-members';
import { useAuth } from '@/lib/auth/auth-context';
import { useIsSpaceAdmin, useSpace } from '@/lib/hooks/queries';

/**
 * Extract the numeric space ID from the URL pathname.
 * Uses usePathname() which is reactive and always reflects the real browser
 * URL â€” unlike useParams() which may return the pre-rendered placeholder
 * slug ('_') in Capacitor static export.
 */
function useSpaceIdFromUrl(): number {
    const pathname = usePathname();
    const parts = pathname.split('/').filter(Boolean);
    if (parts[0] === 'spaces' && parts.length >= 2) {
        const id = Number(parts[1]);
        if (!isNaN(id) && id > 0) return id;
    }
    return NaN;
}

export default function SpaceAboutClient() {
    const id = useSpaceIdFromUrl();
    const { loading: authLoading } = useAuth();
    const { data: space, isLoading, isError } = useSpace(id);
    const isAdmin = useIsSpaceAdmin(id);

    if ((authLoading || isLoading) && !space) {
        return (
            <Box
                sx={{
                    py: 6,
                    display: "flex",
                    justifyContent: "center"
                }}><CircularProgress color="secondary" size={60} /></Box>
        );
    }

    if ((isError && !space) || !space) {
        return (
            <Container component="section" maxWidth="md">
                <QueryError message="Space not found." onRetry={() => window.location.reload()} />
            </Container>
        );
    }

    return (
        <Container
            component="section"
            maxWidth="md"
            sx={{
                minHeight: '100vh',
                position: 'relative',
                // room to scroll a field being edited above the keyboard, which overlays the page on native
                'body.keyboard-open &': { pb: 'var(--keyboard-height)' },
            }}
        >
            <CssBaseline />

            <Box
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    width: "100%",
                    py: 3,
                    gap: 2,
                    position: "relative",
                    zIndex: 1
                }}>
                {/* Back button */}
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        pt: 1
                    }}>
                    <Box sx={{
                        width: "60px"
                    }}>
                        <BackButtonAutoRouted />
                    </Box>
                </Box>

                {/* Space avatar: clickable, with the edit pencil badge on its bottom right corner (like the profile avatar) */}
                <Box
                    sx={{
                        display: "flex",
                        justifyContent: "center"
                    }}>
                    <DialogModal
                        button={
                            <ButtonBase aria-label="Change avatar" sx={{ borderRadius: '50%' }}>
                                <Badge
                                    overlap="circular"
                                    anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                                    badgeContent={
                                        <Avatar sx={{ bgcolor: 'background.paper', width: 30, height: 30, boxShadow: 1 }}>
                                            <EditIcon sx={{ fontSize: 18, color: 'grey.600' }} />
                                        </Avatar>
                                    }
                                >
                                    <Avatar sx={{ width: 88, height: 88, bgcolor: 'grey.500' }}>
                                        <SpaceIconLogic iconAlias={space.icon_alias} size="2xl" />
                                    </Avatar>
                                </Badge>
                            </ButtonBase>
                        }
                        childrenTitle="Change avatar"
                        childrenBody={<ChangeAvatar space={space} />}
                    />
                </Box>

                {/* Name and description are edited in place */}
                <SpaceAboutTitle key={`title-${space.id}`} space={space} />
                <SpaceAboutDescription key={`description-${space.id}`} space={space} />

                <Divider />

                {/* Members overview */}
                <SpaceAboutMembers spaceId={id} isAdmin={isAdmin} />
            </Box>
        </Container>
    );
}
