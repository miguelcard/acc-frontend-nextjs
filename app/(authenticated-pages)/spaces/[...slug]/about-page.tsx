'use client';
import { usePathname } from 'next/navigation';
import Typography from '@mui/material/Typography';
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
import { EditSpaceTitle } from '@/components/space/MoreOptionsMenu/edit-space-title';
import { EditSpaceDescription } from '@/components/space/MoreOptionsMenu/edit-space-description';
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

    const hasDescription = Boolean(space.description?.trim());

    return (
        <Container component="section" maxWidth="md" sx={{ minHeight: '100vh', position: 'relative' }}>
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

                {/* Title: clicking the text or the pencil opens the rename dialog */}
                <Box
                    sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        px: 2
                    }}>
                    <DialogModal
                        button={
                            <ButtonBase
                                aria-label="Rename space"
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 0.5,
                                    px: 1,
                                    py: 0.5,
                                    borderRadius: 1,
                                    color: 'inherit',
                                    '&:hover': { bgcolor: 'action.hover' }
                                }}
                            >
                                <Typography
                                    variant="h5"
                                    component="span"
                                    sx={{
                                        fontWeight: 600,
                                        textAlign: "center",
                                        overflowWrap: 'anywhere'
                                    }}>
                                    {space.name}
                                </Typography>
                                <EditIcon sx={{ fontSize: 18, color: 'grey.600', flexShrink: 0 }} />
                            </ButtonBase>
                        }
                        childrenTitle="Rename space"
                        childrenBody={<EditSpaceTitle space={space} />}
                        keyboardLift={1}
                    />
                </Box>

                {/* Description: clicking the text or the pencil opens the edit dialog */}
                <Box>
                    <DialogModal
                        button={
                            <ButtonBase
                                aria-label="Edit description"
                                sx={{
                                    display: 'block',
                                    width: 'calc(100% + 8px)',
                                    textAlign: 'inherit',
                                    color: 'inherit',
                                    p: 0.5,
                                    mx: -0.5,
                                    borderRadius: 1,
                                    '&:hover': { bgcolor: 'action.hover' }
                                }}
                            >
                                <Box
                                    component="span"
                                    sx={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between"
                                    }}>
                                    <Typography
                                        component="span"
                                        variant="subtitle2"
                                        sx={{
                                            fontWeight: 600,
                                            color: "text.secondary"
                                        }}>
                                        About
                                    </Typography>
                                    <EditIcon sx={{ fontSize: 18, color: 'grey.600' }} />
                                </Box>
                                <Typography
                                    component="span"
                                    variant="body1"
                                    sx={{
                                        display: 'block',
                                        whiteSpace: 'pre-wrap',
                                        overflowWrap: 'anywhere',
                                        pt: 0.5,
                                        color: hasDescription ? 'text.primary' : 'text.secondary'
                                    }}
                                >
                                    {hasDescription ? space.description : 'No description yet.'}
                                </Typography>
                            </ButtonBase>
                        }
                        childrenTitle="Space description"
                        childrenBody={<EditSpaceDescription space={space} />}
                        keyboardLift={1}
                    />
                </Box>

                <Divider />

                {/* Members overview */}
                <SpaceAboutMembers spaceId={id} isAdmin={isAdmin} />
            </Box>
        </Container>
    );
}
