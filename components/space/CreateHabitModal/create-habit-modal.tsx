import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import AddCircleRoundedIcon from '@mui/icons-material/AddCircleRounded';
import createHabitImage from '@/public/images/spaces/create-habit-hand.svg';
import CreateHabitForm from './create-habit-form';
import { Button, IconButton } from '@mui/material';
import Portal from '@mui/material/Portal';
import { InviteMembers, INVITE_TOAST_DURATION_MS } from '../MoreOptionsMenu/invite-members';
import AddRoundedIcon  from '@mui/icons-material/AddRounded';
import { JSXElementConstructor, ReactElement, useState } from 'react';
import { CustomSnackbar } from '@/components/shared/Snackbar/snackbar';

type Props = 
{ 
    spaceId: number;
    isFirstSpaceHabit: boolean;
};

/**
 * @param { spaceId :number }
 * The Modal for creating a Habit
 */
export default function CreateHabitAndInviteMembersModals(props: Props) {
    
    const {spaceId, isFirstSpaceHabit} = props;

    const [openToast, setOpenToast] = useState<boolean>(false);
    const [toastText, setToastText] = useState<string>('');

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

    const buttonStyles = {
        backdropFilter: 'blur(7px)',
        WebkitBackdropFilter: 'blur(7px)',
        bgcolor: 'rgba(82, 73, 245, 0.75)',
        border: '1px solid rgba(101, 93, 255, 0.47)',
        borderRadius: '32px',
        whiteSpace: 'nowrap',
        boxShadow: '0 4px 30px rgba(0, 0, 0, 0.1)',
        color: '#ffffff',
        fontWeight: 600,
        padding: '4px 10px',
        transition: 'all 0.3s ease',
        textTransform: 'none',
        '&:hover': {
            bgcolor: 'rgba(101, 93, 255, 0.9)',
            boxShadow: '0 8px 40px rgba(0, 0, 0, 0.15)',
        },
        ...(isFirstSpaceHabit && {
            animation: 'pulse 5s infinite',
            '@keyframes pulse': {
                '0%': { transform: 'scale(1)' },
                '50%': { transform: 'scale(1.05)' },
                '100%': { transform: 'scale(1)' },
            },
        }),
    };

    return (
        // Portaled onto document.body: while pulling to refresh, the PullToRefresh wrapper
        // gets a CSS transform, which would make this fixed box position relative to the
        // page content instead of the viewport (buttons jumping up next to the habits).
        <Portal>
            <Box
                sx={{
                    position: 'fixed',
                    right: 'clamp(6px, 3vw, 110px)',
                    // Position above the bottom nav (56px) + safe area inset + gap
                    bottom: 'calc(56px + var(--safe-area-inset-bottom) + 16px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 2,
                    mb: 1,
                }}
            >
                {isFirstSpaceHabit && (
                    <DialogModal
                        button={<BottomActionButton text={'Invite Members'} icon={<AddCircleRoundedIcon />} sx={buttonStyles} />}
                        childrenTitle={'Invite Members'}
                        childrenBody={<InviteMembers spaceId={spaceId} handleToastOpen={handleToastOpen} />}
                        keyboardLift={1}
                    />
                )}
                <CreateHabitDialogModal
                    button={
                        isFirstSpaceHabit ? (
                            <BottomActionButton text={'Add your first habit'} icon={<AddCircleRoundedIcon />} sx={buttonStyles} />
                        ) : (
                            <BottomActionButtonSmall icon={<AddRoundedIcon />} />
                        )
                    }
                    spaceId={spaceId}
                />
                <CustomSnackbar
                    isOpen={openToast}
                    text={toastText}
                    handleCloseToast={handleToastClose}
                    autoHideDuration={INVITE_TOAST_DURATION_MS}
                />
            </Box>
        </Portal>
    );
}

// Defined at module level (not inside CreateHabitAndInviteMembersModals) so they keep a stable identity
// between renders instead of being remounted every time.
const BottomActionButton = ({ text, icon, ...rest }: { text: string; icon: React.ReactNode; [key: string]: any }) => (
    <Button variant="contained" endIcon={icon} {...rest}>
        {text}
    </Button>
);

const BottomActionButtonSmall = ({ icon, ...rest }: { icon: React.ReactNode; [key: string]: any }) => (
    <IconButton color="secondary" aria-label="add habit" size='small' {...rest}>
        <AddCircleRoundedIcon sx={{fontSize: '2.3em'}}/>
    </IconButton>
);


export const CreateHabitDialogTitle = () => (
    // mb: -1 offsets part of the DialogTitle's bottom padding to keep the title close to the input
    <Box
        sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
            mb: -1
        }}>
        <Box sx={{ my: 0.5 }}>
            <img src={createHabitImage.src ?? createHabitImage} width={130} alt="habit" style={{ height: 'auto' }} />
        </Box>
        <Typography
            sx={{
                fontWeight: 600,
                fontSize: "1em",
                pb: 0.5
            }}>
            Create new Habit
        </Typography>
    </Box>
);

/**
 * Shared wrapper for the "Create Habit" dialog — single source of truth for
 * title, form body and keyboard-lift so every call-site behaves identically.
 */
export function CreateHabitDialogModal({
    button,
    spaceId,
    onOpenChange,
}: {
    button: ReactElement<any, string | JSXElementConstructor<any>>;
    spaceId: number;
    onOpenChange?: (isOpen: boolean) => void;
}) {
    return (
        <DialogModal
            button={button}
            childrenTitle={<CreateHabitDialogTitle />}
            childrenBody={<CreateHabitForm spaceId={spaceId} />}
            keyboardLift={0.85}
            onOpenChange={onOpenChange}
        />
    );
}