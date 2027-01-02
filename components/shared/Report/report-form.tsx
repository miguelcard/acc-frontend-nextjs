'use client';

import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import toast from 'react-hot-toast';
import { useCreateReport } from '@/lib/hooks/mutations';
import { REPORT_REASONS, ReportTargetT } from '@/lib/types-and-constants';

interface Props {
    targetType: ReportTargetT;
    targetId: number;
    /** Provided by DialogModal. */
    handleCloseDialog?: () => void;
}

export function ReportForm({ targetType, targetId, handleCloseDialog }: Props) {
    const [reason, setReason] = useState('');
    const [details, setDetails] = useState('');
    const [error, setError] = useState('');
    const createReport = useCreateReport();

    async function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError('');

        const result = await createReport.mutateAsync({ target_type: targetType, target_id: targetId, reason, details: details.trim() });
        if (result?.error) {
            setError(result.error);
            return;
        }

        toast.success('Report sent. Thank you, we will review it.');
        handleCloseDialog?.();
    }

    return (
        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2, pb: 1 }}>
            <FormControl>
                <FormLabel id="report-reason">What is wrong?</FormLabel>
                <RadioGroup aria-labelledby="report-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                    {REPORT_REASONS.map(({ value, label }) => (
                        <FormControlLabel key={value} value={value} control={<Radio color="secondary" size="small" />} label={label} />
                    ))}
                </RadioGroup>
            </FormControl>
            <TextField
                label="Details (optional)"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                multiline
                minRows={2}
                fullWidth
                slotProps={{ htmlInput: { maxLength: 500 } }}
            />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" variant="contained" color="secondary" disabled={!reason || createReport.isPending}>
                Send report
            </Button>
        </Box>
    );
}
