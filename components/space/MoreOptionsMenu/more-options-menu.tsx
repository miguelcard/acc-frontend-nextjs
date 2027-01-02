'use client';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { useState } from 'react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import InfoIcon from '@mui/icons-material/Info';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import InsertEmoticonIcon from '@mui/icons-material/InsertEmoticon';
import LogoutIcon from '@mui/icons-material/Logout';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import { ReportForm } from '@/components/shared/Report/report-form';
import { grey } from '@mui/material/colors';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import { SpaceT } from '@/lib/types-and-constants';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import { EditSpaceTitle } from './edit-space-title';
import { ChangeAvatar } from './change-avatar';
import { LeaveSpace } from './leave-space';
import { useRouter } from 'next/navigation';

interface MoreOptionsMenuProps {
    space: SpaceT;
}

/**
 * This is a 3 dots menu that when clicked opens a modal where the user can
 * choose between different options to edit the space, this options include:
 * Changing the space title and description, adding members, etc...
 */
export function MoreOptionsMenu({ space }: MoreOptionsMenuProps) {
    const router = useRouter();
    // Anchor element to open menu
    const [anchorElOptions, setAnchorOptions] = useState<null | HTMLElement>(null);

    const handleOpenOptionsMenu = (event: React.MouseEvent<HTMLElement>) => {
        setAnchorOptions(event.currentTarget);
    };

    const handleCloseOptionsMenu = () => {
        setAnchorOptions(null);
    };

    type ClickHandler = (event: React.MouseEvent<HTMLElement>) => void;

    interface MenuOption {
        name: string;
        click: ClickHandler;
        icon: React.ReactElement;
        childrenBody?: React.ReactElement;
        isLink?: boolean;
        // Only set for options whose modal has a text input (opens the keyboard)
        keyboardLift?: number;
    }

    const sxIconStyle = { fontSize: 18, color: grey[500] };

    const menuOptions: MenuOption[] = [
        {
            name: 'About space',
            click: () => {
                handleCloseOptionsMenu();
                router.push(`/spaces/${space.id}/about`);
            },
            icon: <InfoIcon sx={sxIconStyle} />,
            isLink: true,
        },
        {
            name: 'Rename space',
            click: () => {
                handleCloseOptionsMenu();
            },
            icon: <EditIcon sx={sxIconStyle} />,
            childrenBody: <EditSpaceTitle space={space} />,
            keyboardLift: 1,
        },
        {
            name: 'Members',
            click: () => {
                handleCloseOptionsMenu();
                router.push(`/spaces/${space.id}/members`);
            },
            icon: <PersonAddIcon sx={sxIconStyle} />,
            isLink: true,
        },
        {
            name: 'Change avatar',
            click: () => {
                handleCloseOptionsMenu();
            },
            icon: <InsertEmoticonIcon sx={sxIconStyle} />,
            childrenBody: <ChangeAvatar space={space} />,
        },
        {
            name: 'Report space',
            click: () => {
                handleCloseOptionsMenu();
            },
            icon: <FlagOutlinedIcon sx={sxIconStyle} />,
            childrenBody: <ReportForm targetType="space" targetId={space.id} />,
            keyboardLift: 1,
        },
        {
            name: 'Leave space',
            click: () => {
                handleCloseOptionsMenu();
            },
            icon: <LogoutIcon sx={sxIconStyle} />,
            childrenBody: <LeaveSpace space={space} />,
        },
    ];

    return (
        <>
            <Tooltip title="More options">
                <IconButton onClick={handleOpenOptionsMenu} aria-label="More options" sx={{ ml: 'auto' }}>
                    <MoreVertIcon />
                </IconButton>
            </Tooltip>
            <Menu
                sx={{ mt: '45px', maxWidth: '100%' }}
                id="more-options-menu"
                anchorEl={anchorElOptions}
                anchorOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                }}
                keepMounted
                transformOrigin={{
                    vertical: 'top',
                    horizontal: 'right',
                }}
                open={Boolean(anchorElOptions)}
                onClose={handleCloseOptionsMenu}
            >
                {menuOptions.map((option) => (
                    option.isLink ? (
                        <MenuItem key={option.name} onClick={option.click}>
                            <ListItemIcon>{option.icon}</ListItemIcon>
                            <ListItemText sx={{ color: grey[700], pr: 7, py: 1 }}>{option.name}</ListItemText>
                        </MenuItem>
                    ) : (
                        <DialogModal
                            key={option.name}
                            button={
                                <MenuItem onClick={option.click}>
                                    <ListItemIcon>{option.icon}</ListItemIcon>
                                    <ListItemText sx={{ color: grey[700], pr: 7, py: 1 }}>{option.name}</ListItemText>
                                </MenuItem>
                            }
                            childrenTitle={option.name}
                            childrenBody={option.childrenBody}
                            keyboardLift={option.keyboardLift}
                        />
                    )
                ))}
            </Menu>
        </>
    );
}
