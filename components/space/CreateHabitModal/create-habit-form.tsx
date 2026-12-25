'use client';
import Box from '@mui/material/Box';
import { Field } from 'formik';
import { FormikStep, FormikStepper } from '@/components/shared/FormikStepper/formik-stepper';
import { number, object, string } from 'yup';
import { TextField as TextFieldFormikMui } from 'formik-mui';
import TextField from '@mui/material/TextField';
import { CreateHabitT, timeFrames } from '@/lib/types-and-constants';
import toast from 'react-hot-toast';
import { MenuItem, Typography } from '@mui/material';
import { useState } from 'react';
import { useCreateHabit } from '@/lib/hooks/mutations';

type CreateHabitFormProps = {
    step?: number;
    setStep?: React.Dispatch<React.SetStateAction<number>>;
    spaceId: number;
    handleCloseDialog?: () => void;
};

export default function CreateHabitForm({ step, setStep, spaceId, handleCloseDialog }: CreateHabitFormProps) {
    const createHabitMutation = useCreateHabit(spaceId);
    
    const [istimeFrameWeekly, setIstimeFrameWeekly] = useState<boolean>(true);
    const [errorMessage, setErrorMessage] = useState<string>();

    return (
        <Box
            sx={{
                width: '100%',
            }}
        >
            <FormikStepper
                initialValues={{
                    title: '',
                    description: '',
                    times: '',
                    time_frame: 'W',
                }}
                onSubmit={async (values, action) => {
                    action.setSubmitting(true);
                    const habit = { ...values, spaces: [spaceId] } as CreateHabitT;
                    const res = await createHabitMutation.mutateAsync(habit);
                    if (res?.error) {
                        setErrorMessage(res.error);
                        console.log('error message: ', res);
                    } else {
                        action.setSubmitting(false);
                        toast.success('Habit created successfully');
                        handleCloseDialog?.();
                    }
                }}
                step={step === undefined ? 0 : step}
                setStep={setStep === undefined ? () => console.warn('setStep is undefined!') : setStep}
            >
                {/* =================== Title */}
                <FormikStep
                    validationSchema={object({
                        title: string().max(35).required('Habit title is required'),
                    })}
                >
                    <Box sx={{
                        paddingBottom: 2
                    }}>
                        <Field fullWidth name="title" label="Title" variant="standard" component={TextFieldFormikMui} autoComplete="off" autoFocus />
                    </Box>
                </FormikStep>
                {/* ==== Time frame */}
                <FormikStep
                    validationSchema={object({
                        time_frame: string().required('Time Frame is required'),
                    })}
                >
                    <Box sx={{
                        paddingBottom: 2
                    }}>
                        <Field
                            fullWidth
                            select
                            name="time_frame"
                            label="Time Frame"
                            defaultValue="W"
                            helperText={`Set the desired number of times per ${istimeFrameWeekly ? 'week' : 'month'}`}
                            variant="standard"
                            component={TextFieldFormikMui}
                            autoFocus
                        >
                            {timeFrames.map((option, index) => (
                                <MenuItem key={index} value={option.value} onClick={() => setIstimeFrameWeekly(option.value === 'W')}>
                                    {option.label}
                                </MenuItem>
                            ))}
                        </Field>
                    </Box>
                </FormikStep>
                {/* =================== habits recurrence in time frame */}
                <FormikStep
                    validationSchema={object({
                        times: number()
                            .typeError('Times is required')
                            .integer()
                            .min(1)
                            .max(istimeFrameWeekly ? 7 : 31)
                            .required('Times is required'),
                    })}
                >
                    <Box sx={{
                        paddingBottom: 2
                    }}>
                        <Field
                            fullWidth
                            name="times"
                            label={`Times per ${istimeFrameWeekly ? 'week' : 'month'}`}
                            type="number"
                            variant="standard"
                            min={1}
                            max={istimeFrameWeekly ? 7 : 31}
                            component={TextFieldFormikMui}
                            autoFocus
                        />
                    </Box>
                </FormikStep>
                {/* === Description ==== */}
                <FormikStep
                    validationSchema={object({
                        description: string().max(220, 'A maximum of 220 characters is allowed'),
                    })}
                >
                    <Box sx={{
                        paddingBottom: 2
                    }}>
                        {/* for this field the normal MUI TextField is used in order to allow validation on change, which was not supported out of the box from the formik-mui library */}
                        <Field name="description">
                            {({ field, form, meta }: any) => (
                                <TextField
                                    {...field}
                                    fullWidth
                                    type="text"
                                    name="description"
                                    label="Description (Optional)"
                                    placeholder="A description for your Habit"
                                    autoComplete="null"
                                    spellCheck="false"
                                    autoFocus
                                    onFocus={() => form.setFieldTouched(field.name, true)}
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    error={meta.touched && Boolean(meta.error)}
                                    helperText={meta.touched && meta.error}
                                    multiline
                                    maxRows={6}
                                />
                            )}
                        </Field>
                    </Box>
                </FormikStep>
            </FormikStepper>
            {errorMessage &&
                <Typography
                    sx={{
                        width: "100%",
                        display: "inline-flex",
                        justifyContent: "center",
                        color: "error.light",
                        whiteSpace: 'pre-line'
                    }}>
                    {errorMessage}
                </Typography>
            }
        </Box>
    );
}
