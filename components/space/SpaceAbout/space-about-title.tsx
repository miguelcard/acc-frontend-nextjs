'use client';
import { useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import Typography from '@mui/material/Typography';
import EditIcon from '@mui/icons-material/Edit';
import InlineTextEditor from '@/components/shared/InlineTextEditor/inline-text-editor';
import { usePatchSpace } from '@/lib/hooks/mutations';
import { SpaceT } from '@/lib/types-and-constants';

/**
 * The space name on the "About space" page. Tapping the text or the pencil renames it in place.
 */
export function SpaceAboutTitle({ space }: { space: SpaceT }) {
    const [isEditing, setIsEditing] = useState(false);
    const patchSpaceMutation = usePatchSpace(space.id, { attemptWhenOffline: true });

    async function saveName(name: string) {
        const result = await patchSpaceMutation.mutateAsync({ formData: { name }, id: space.id });
        return result?.error ? 'Unable to update the space name. Please try again later.' : undefined;
    }

    if (isEditing) {
        return (
            <Box sx={{ px: 2 }}>
                <InlineTextEditor
                    label="Space name"
                    initialValue={space.name}
                    maxLength={32}
                    requiredMessage="Space name is required"
                    textSx={{ typography: 'h5', fontWeight: 600, '& textarea': { textAlign: 'center' } }}
                    onSave={saveName}
                    onClose={() => setIsEditing(false)}
                />
            </Box>
        );
    }

    return (
        <Box
            sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                px: 2
            }}>
            <ButtonBase
                aria-label="Rename space"
                onClick={() => setIsEditing(true)}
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
        </Box>
    );
}
