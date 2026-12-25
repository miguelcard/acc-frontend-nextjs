'use client';
import { UserT } from "@/lib/types-and-constants";
import Avatar from "@mui/material/Avatar";
import Badge from "@mui/material/Badge";
import Typography from "@mui/material/Typography";
import EditIcon from '@mui/icons-material/Edit';
import DialogModal from "@/components/shared/DialogModal/dialog-modal";
import ButtonBase from "@mui/material/ButtonBase";
import UserAvatar from "@/components/shared/UserAvatar/user-avatar";
import ChangeUserAvatarFormikStepper from "./change-user-avatar-formik-stepper";

interface ChangeUserAvatarModalProps {
    user: UserT;
}

/**
 * The modal which contains the formik form to change the user's avatar
 */
export default function ChangeUserAvatarModal({user} : ChangeUserAvatarModalProps) {

    return (
        <>
            <DialogModal
                button={<CLickableAvatar user={user} />}
                childrenTitle={
                    <Typography
                        sx={{
                            fontWeight: 600,
                            fontSize: '1em'
                        }}>
                        Change your Avatar
                    </Typography>}
                childrenBody={
                    <ChangeUserAvatarFormikStepper user={user} />
                }
                keyboardLift={0.85}
            />
        </>
    );
}

/**
 * The user avatar which can be clicked in order to change the current Avatar
 */
const CLickableAvatar = ({user, ...props} : {user: UserT, [key: string]: any})  => (
        <ButtonBase {...props} >
            <Badge
                overlap="circular"
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                badgeContent={
                    <Avatar
                        alt="Edit"
                        sx={{ bgcolor: 'background.paper', width: 30, height: 30, boxShadow: 1 }}>
                        <EditIcon sx={{ fontSize: 18, color: 'grey.600' }} />
                    </Avatar>
                }
            >
                <UserAvatar user={user} circleDiameter={70} initialsFontSize="2.5rem" initialsFontWeight={700} />
            </Badge>
        </ButtonBase>
    );