'use client';

import Button from '@mui/material/Button';
import BlockIcon from '@mui/icons-material/Block';
import toast from 'react-hot-toast';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import { WarningConfirmationForm } from '@/components/shared/WarningConfirmationForm/warning-confirmation-form';
import { useBlockUser, useUnblockUser } from '@/lib/hooks/mutations';
import { useBlockedUsers } from '@/lib/hooks/queries';

interface Props {
    userId: number;
    username: string;
}

const buttonSx = { textTransform: 'none', color: 'text.secondary' };

/** Blocks another user, or lifts the block if there already is one. */
export function BlockButton({ userId, username }: Props) {
    const { data: blockedUsers } = useBlockedUsers();
    const blockUser = useBlockUser();
    const unblockUser = useUnblockUser();

    // Until the list is there it is unknown which of the two actions applies
    if (!blockedUsers) return null;

    async function unblock() {
        const result = await unblockUser.mutateAsync(userId);
        if (result?.error) toast.error(result.error);
        else toast.success(`${username} unblocked.`);
    }

    if (blockedUsers.some((blocked) => blocked.id === userId)) {
        return (
            <Button size="small" startIcon={<BlockIcon />} onClick={unblock} disabled={unblockUser.isPending} sx={buttonSx}>
                Unblock user
            </Button>
        );
    }

    return (
        <DialogModal
            button={
                <Button size="small" startIcon={<BlockIcon />} sx={buttonSx}>
                    Block user
                </Button>
            }
            childrenTitle={`Block ${username}?`}
            childrenBody={
                <WarningConfirmationForm
                    warningMessage="Neither of you will be able to add the other to a space, or find them by username. You will still see each other in spaces you already share, so leave those if you don't want that. They are not told."
                    submitButtonText="Block"
                    errorFallbackMessage="Unable to block this user, please try again later."
                    onConfirm={async () => {
                        const result = await blockUser.mutateAsync(userId);
                        if (result?.error) return { error: result.error };
                        toast.success(`${username} blocked.`);
                    }}
                />
            }
        />
    );
}
