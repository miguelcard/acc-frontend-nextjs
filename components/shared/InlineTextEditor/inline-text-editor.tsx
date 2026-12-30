'use client';
import { KeyboardEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputBase from '@mui/material/InputBase';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import { Form, Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';

interface InlineTextEditorProps {
    /** Accessible name of the field. */
    label: string;
    initialValue: string;
    maxLength: number;
    /** When set, an empty value is rejected with this message. */
    requiredMessage?: string;
    placeholder?: string;
    /** Allow line breaks. Otherwise long text still wraps, but Enter saves. */
    multiline?: boolean;
    /** Typography of the text being edited, so the field looks like it. */
    textSx?: SxProps<Theme>;
    /** Saves the new value. Resolves with a message to show when it could not be saved. */
    onSave: (value: string) => Promise<string | undefined>;
    /** Called after saving, and when editing is cancelled. */
    onClose: () => void;
}

interface Values {
    text: string;
}

/**
 * Edits a piece of text where it is shown, instead of in a dialog.
 * Mount it in place of the text while editing; unmounting it discards the draft.
 */
export default function InlineTextEditor({
    label,
    initialValue,
    maxLength,
    requiredMessage,
    placeholder,
    multiline = false,
    textSx,
    onSave,
    onClose,
}: InlineTextEditorProps) {
    // The value editing started from: a background refetch must not turn an untouched draft into a change.
    const [startValue] = useState(initialValue);
    const containerRef = useRef<HTMLDivElement>(null);
    const fieldRef = useRef<HTMLTextAreaElement>(null);

    // Focus during the tap that started the edit (so the keyboard opens), with the caret after the text.
    useLayoutEffect(() => {
        const field = fieldRef.current;
        field?.focus();
        field?.setSelectionRange(field.value.length, field.value.length);
    }, []);

    // On native the keyboard overlays the page without resizing it, so scroll the editor, buttons included, above it.
    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;

        const revealEditor = () => {
            const container = containerRef.current;
            if (!container || !document.body.classList.contains('keyboard-open')) return;
            if (container.getBoundingClientRect().bottom > viewport.offsetTop + viewport.height) {
                container.scrollIntoView({ block: 'start', behavior: 'smooth' });
            }
        };

        revealEditor();
        viewport.addEventListener('resize', revealEditor);
        return () => viewport.removeEventListener('resize', revealEditor);
    }, []);

    let textSchema = string()
        .trim()
        .max(maxLength, `A maximum of ${maxLength} characters is allowed`);
    if (requiredMessage) textSchema = textSchema.required(requiredMessage);

    async function submit({ text }: Values, { setStatus }: FormikHelpers<Values>) {
        const value = text.trim();
        if (value !== startValue.trim()) {
            setStatus(undefined);
            const errorMessage = await onSave(value);
            if (errorMessage) {
                setStatus(errorMessage);
                return;
            }
        }
        onClose();
    }

    return (
        <Formik<Values> initialValues={{ text: startValue }} validationSchema={object({ text: textSchema })} onSubmit={submit}>
            {({ values, errors, status, isSubmitting, setFieldValue, setStatus, submitForm }) => {
                const errorMessage: string | undefined = errors.text ?? status;

                const handleKeyDown = (event: KeyboardEvent) => {
                    if (event.nativeEvent.isComposing || isSubmitting) return;
                    if (event.key === 'Escape') {
                        onClose();
                    } else if (event.key === 'Enter' && (!multiline || event.ctrlKey || event.metaKey)) {
                        event.preventDefault();
                        submitForm();
                    }
                };

                return (
                    <Form noValidate autoComplete="off">
                        {/* The margin keeps a heading above the field in view after scrolling to it */}
                        <Box ref={containerRef} sx={{ scrollMarginTop: 'calc(var(--safe-area-inset-top) + 40px)' }}>
                            <InputBase
                                fullWidth
                                multiline
                                name="text"
                                inputRef={fieldRef}
                                value={values.text}
                                placeholder={placeholder}
                                readOnly={isSubmitting}
                                error={Boolean(errorMessage)}
                                onChange={(event) => {
                                    const { value } = event.target;
                                    setStatus(undefined);
                                    setFieldValue('text', multiline ? value : value.replace(/[\r\n]+/g, ' '));
                                }}
                                onKeyDown={handleKeyDown}
                                inputProps={{ 'aria-label': label, enterKeyHint: multiline ? 'enter' : 'done' }}
                                sx={[
                                    {
                                        borderBottom: '2px solid',
                                        borderColor: errorMessage ? 'error.main' : 'info.main',
                                    },
                                    ...(Array.isArray(textSx) ? textSx : [textSx]),
                                ]}
                            />

                            {errorMessage && (
                                <Typography variant="caption" role="alert" sx={{ display: 'block', pt: 0.5, color: 'error.main' }}>
                                    {errorMessage}
                                </Typography>
                            )}

                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, pt: 1 }}>
                                <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                    {values.text.trim().length}/{maxLength}
                                </Typography>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                    <Button size="small" color="inherit" onClick={onClose} disabled={isSubmitting} sx={{ textTransform: 'capitalize' }}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" size="small" variant="contained" color="info" loading={isSubmitting}>
                                        Save
                                    </Button>
                                </Box>
                            </Box>
                        </Box>
                    </Form>
                );
            }}
        </Formik>
    );
}
