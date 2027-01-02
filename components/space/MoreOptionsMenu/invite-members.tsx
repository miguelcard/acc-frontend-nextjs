'use client';
import { FormikStep, FormikStepper } from '@/components/shared/FormikStepper/formik-stepper';
import Box from '@mui/material/Box';
import { Autocomplete } from 'formik-mui';
import { Field, FormikValues } from 'formik';
import React, { useState } from 'react';
import { object, string } from 'yup';
import { getUsernameEmailSuggestions } from '@/lib/fetch-mutations';
import { useCreateSpaceRole } from '@/lib/hooks/mutations';
import { SPACE_MEMBERS_LIST_LIMIT, useSpaceMembers } from '@/lib/hooks/queries';
import { PaginatedResponse, MemberT, ALREADY_SPACE_MEMBER_MESSAGE } from '@/lib/types-and-constants';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Popover from '@mui/material/Popover';
import HelpOutlineIcon from '@mui/icons-material/HelpOutlineOutlined';
import { FormikAutocompleteInput } from './formik-autocomplete-input';

interface InviteMembersProps {
    spaceId: number;
    handleCloseDialog?: () => void;
    handleToastOpen?: (message?: string) => void;
    children?: React.ReactNode;
}

interface UsernameResult {
    id: number;
    username: string;
}

/** How long the "invited" toast stays visible (one second longer than the default 4s). */
export const INVITE_TOAST_DURATION_MS = 5000;
export const INVITE_EMAIL_SENT_MESSAGE = 'Invitation email sent! They can join from the link in it.';
export const USER_INVITED_MESSAGE = 'User successfully invited!';

/**
 * Component using the FormikStepper to add members/users to the space
 * @param space
 * @returns
 */
export function InviteMembers({ spaceId, handleCloseDialog, handleToastOpen, children }: InviteMembersProps) {
    
    const [autocompleteOptions, setAutocompleteOptions] = useState<string[]>([]);
    const [errorMessage, setErrorMessage] = useState<string>();
    const [helpAnchorEl, setHelpAnchorEl] = useState<HTMLElement | null>(null);
    const createSpaceRoleMutation = useCreateSpaceRole(spaceId);
    const { data: membersResponse } = useSpaceMembers(spaceId, SPACE_MEMBERS_LIST_LIMIT);
    const existingMembers: MemberT[] = membersResponse?.results ?? [];

    /**
     * Fetches the usernames and emails that match with what the user is typing in the field
     * Then the matched strings are put on a state -> autocompleteOptions
     */
    const fetchOptions = async (event: React.ChangeEvent<any>, value: string | null) => {
        if (!value) {
            setAutocompleteOptions([]);
            return;
        }

        // Make a request to the backend to fetch the possible values based on value
        const pageLength: number = 5;
        const paginatedUsersList: PaginatedResponse<UsernameResult> = await getUsernameEmailSuggestions(value.trim(), pageLength);

        if (paginatedUsersList?.error) {
            console.log('error getting user suggestions: ', paginatedUsersList.error);
            setErrorMessage('Error getting user suggestions, please try again later.');
            setAutocompleteOptions([]);
        }

        const suggestedUsersResult: UsernameResult[] = paginatedUsersList.results;
        const existingMemberIds = new Set(existingMembers.map((member) => member.id));

        // Loop of the results and add the usernames or emails that match the value to a list
        // (usernames are case-insensitive, so the match must be too). Users that already belong
        // to the space (including the current user) are not suggested again.
        const autocompleteOptionsList: string[] = [];
        const lowercasedValue: string = value.trim().toLowerCase();

        suggestedUsersResult?.forEach((result) => {
            if (
                !existingMemberIds.has(result.id) &&
                result.username.toLowerCase().includes(lowercasedValue)
            ) {
                autocompleteOptionsList.push(result.username);
            }
        });

        setAutocompleteOptions(autocompleteOptionsList);
    };

    /**
     * Submits the request to the server action which adds the user to a space / creates a SpaceRole
     */
    async function submitAddUserToSpace(values: FormikValues, spaceId: number) {
        // a new attempt starts: drop the error of the previous one
        setErrorMessage(undefined);

        // The backend also rejects existing members (by username or email); this gives immediate feedback
        // for usernames typed manually instead of picked from the suggestions. Members' emails are not sent here.
        const submittedValue = String(values.username_email ?? '').trim().toLowerCase();
        const isExistingMember = existingMembers.some((member) => member.username?.toLowerCase() === submittedValue);
        if (isExistingMember) {
            setErrorMessage(ALREADY_SPACE_MEMBER_MESSAGE);
            return;
        }

        // add extra values that are required in the request
        values.space = spaceId;
        values.role = 'member';

        const createdSpaceRole = await createSpaceRoleMutation.mutateAsync({ formData: values });

        if (createdSpaceRole?.error) {
            setErrorMessage(createdSpaceRole.error);
            console.log('error while creating spacerole / adding user to space: ', createdSpaceRole.error);
            return;
        }

        // Backend distinguishes between adding an existing user immediately (SpaceRole object,
        // no `invited` flag, no email is sent) and creating a pending invite for an email that is
        // unregistered or was never confirmed (`invited: true`, an invitation email is sent).
        const toastMessage = createdSpaceRole?.invited ? INVITE_EMAIL_SENT_MESSAGE : USER_INVITED_MESSAGE;
        handleToastOpen?.(toastMessage);
        handleCloseDialog?.();
    }

    return (
        <>
            {children && (
                <Box sx={{
                    mb: 2
                }}>
                    {children}
                </Box>
            )}
            <Box
                sx={{
                    display: "flex",
                    alignItems: "center",
                    pb: 1
                }}>
                <Typography variant="subtitle2" sx={{
                    fontWeight: 600
                }}>
                    Invite New Member
                </Typography>
                <IconButton
                    size="small"
                    aria-label="What does this do?"
                    onClick={(event) => setHelpAnchorEl(event.currentTarget)}
                    sx={{ ml: 0.5 }}
                >
                    <HelpOutlineIcon fontSize="small" />
                </IconButton>
                <Popover
                    open={Boolean(helpAnchorEl)}
                    anchorEl={helpAnchorEl}
                    onClose={() => setHelpAnchorEl(null)}
                    anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                >
                    <Typography variant="body2" sx={{ p: 2, maxWidth: 280 }}>
                        Add someone by username or email. If they don&apos;t have an account yet, or haven&apos;t
                        confirmed their email, we&apos;ll email them an invitation.
                    </Typography>
                </Popover>
            </Box>
            <FormikStepper
                initialValues={{
                    username_email: '',
                }}
                onSubmit={async (values) => submitAddUserToSpace(values, spaceId)}
                step={0}
                setStep={() => {}} // empty function, not needed
                submitButtonText="Invite"
                validateOnBlur={false}
                validateOnChange={false}
            >
                {/* or just an error shown if a non existent one is tried to be inputed */}
                <FormikStep
                    validationSchema={object({
                        username_email: string().required('Value is required'),
                    })}
                >
                    <Box sx={{
                        paddingBottom: 2
                    }}>
                        <Field
                            fullWidth
                            name="username_email"
                            component={Autocomplete}
                            onInputChange={fetchOptions}
                            label="Username or Email"
                            freeSolo
                            options={autocompleteOptions}
                            // ther renderOption is just added to prevent some warnings in the console, see https://stackoverflow.com/questions/75818761/material-ui-autocomplete-warning-a-props-object-containing-a-key-prop-is-be
                            renderOption={(props: any, option: any) => {
                                return (
                                    <li {...props} key={option}>
                                        {option}
                                    </li>
                                );
                            }}
                            renderInput={(params: any) => (
                                <FormikAutocompleteInput params={params} />
                            )}
                        />
                    </Box>
                </FormikStep>
            </FormikStepper>
            {errorMessage ? (
                <Typography
                    sx={{
                        width: "100%",
                        display: "inline-flex",
                        justifyContent: "center",
                        color: "error.light"
                    }}>
                    {errorMessage}
                </Typography>
            ) : null}
        </>
    );
}
