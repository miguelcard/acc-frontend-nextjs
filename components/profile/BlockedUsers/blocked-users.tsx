'use client';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import BlockIcon from '@mui/icons-material/Block';
import toast from 'react-hot-toast';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import UserAvatar from '@/components/shared/UserAvatar/user-avatar';
import { useUnblockUser } from '@/lib/hooks/mutations';
import { useBlockedUsers } from '@/lib/hooks/queries';
import { BlockedUserT } from '@/lib/types-and-constants';

/** Profile entry that opens the list of blocked users, where blocks can be lifted. */
export function BlockedUsers() {
    return (
        <DialogModal
            button={
                <Button size="small" startIcon={<BlockIcon />} sx={{ mt: 3, textTransform: 'none', color: 'text.secondary' }}>
                    Blocked users
                </Button>
            }
            childrenTitle="Blocked users"
            childrenBody={<BlockedUsersList />}
        />
    );
}

function BlockedUsersList() {
    const { data: blockedUsers, isError } = useBlockedUsers();
    const unblockUser = useUnblockUser();

    async function unblock({ id, username }: BlockedUserT) {
        const result = await unblockUser.mutateAsync(id);
        if (result?.error) toast.error(result.error);
        else toast.success(`${username} unblocked.`);
    }

    if (!blockedUsers) {
        return (
            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center' }}>
                {isError ? (
                    <Typography variant="body2">Couldn&apos;t load the list. Please try again later.</Typography>
                ) : (
                    <CircularProgress size={24} />
                )}
            </Box>
        );
    }

    if (!blockedUsers.length) {
        return (
            <Typography variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
                You haven&apos;t blocked anyone.
            </Typography>
        );
    }

    return (
        <List>
            {blockedUsers.map((blocked) => (
                <ListItem
                    key={blocked.id}
                    sx={{ px: 0 }}
                    secondaryAction={
                        <Button size="small" color="secondary" onClick={() => unblock(blocked)} disabled={unblockUser.isPending}>
                            Unblock
                        </Button>
                    }
                >
                    <ListItemAvatar>
                        <UserAvatar user={blocked} circleDiameter={40} />
                    </ListItemAvatar>
                    <ListItemText primary={blocked.username} />
                </ListItem>
            ))}
        </List>
    );
}
