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
 * The space description on the "About space" page. Tapping the text or the pencil edits it in place.
 */
export function SpaceAboutDescription({ space }: { space: SpaceT }) {
    const [isEditing, setIsEditing] = useState(false);
    const patchSpaceMutation = usePatchSpace(space.id, { attemptWhenOffline: true });
    const hasDescription = Boolean(space.description?.trim());

    async function saveDescription(description: string) {
        const result = await patchSpaceMutation.mutateAsync({ formData: { description }, id: space.id });
        return result?.error ? 'Unable to update the space description. Please try again later.' : undefined;
    }

    const heading = (
        <Typography
            component="span"
            variant="subtitle2"
            sx={{
                fontWeight: 600,
                color: "text.secondary"
            }}>
            About
        </Typography>
    );

    if (isEditing) {
        return (
            <Box>
                {heading}
                <InlineTextEditor
                    label="Space description"
                    initialValue={space.description ?? ''}
                    maxLength={220}
                    placeholder="What is this space about?"
                    multiline
                    textSx={{ typography: 'body1' }}
                    onSave={saveDescription}
                    onClose={() => setIsEditing(false)}
                />
            </Box>
        );
    }

    return (
        <Box>
            <ButtonBase
                aria-label="Edit description"
                onClick={() => setIsEditing(true)}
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
                    {heading}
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
        </Box>
    );
}
