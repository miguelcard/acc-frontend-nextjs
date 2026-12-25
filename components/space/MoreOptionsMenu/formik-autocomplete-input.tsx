'use client';
import React from 'react';
import TextField from '@mui/material/TextField';
import { FormikContextType, FormikValues, useFormikContext } from 'formik';

/**
 * Extracted component so that useFormikContext is called at the top level
 * of a React component (not inside a callback like renderInput).
 */
export function FormikAutocompleteInput({ params }: { params: any }) {
    const { errors, setFieldValue }: FormikContextType<FormikValues> = useFormikContext();

    // MUI 9 passes the Autocomplete wiring through `params.slotProps` (input, htmlInput, inputLabel)
    const { id, slotProps: autocompleteSlotProps, ...rest } = params;
    const keyProp = `${autocompleteSlotProps.inputLabel.htmlFor}-${id}`;

    return (
        <TextField
            name="input"
            key={keyProp}
            {...rest}
            label="Username or Email"
            error={Boolean(errors.username_email)}
            helperText={errors.username_email || ''}
            onBlur={() => setFieldValue('username_email', autocompleteSlotProps.htmlInput.value)}
            autoFocus
            slotProps={{
                input: autocompleteSlotProps.input,
                htmlInput: { ...autocompleteSlotProps.htmlInput, autoCapitalize: 'none', autoCorrect: 'off' },
            }}
        />
    );
}
