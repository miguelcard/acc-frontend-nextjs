'use client';

import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import { ReportTargetT } from '@/lib/types-and-constants';
import { ReportForm } from './report-form';

interface Props {
    targetType: ReportTargetT;
    targetId: number;
    /** A flag without text, for tight places such as a table cell. */
    iconOnly?: boolean;
}

/** Opens the report form for one user, space or habit. */
export function ReportButton({ targetType, targetId, iconOnly }: Props) {
    const label = `Report ${targetType}`;

    return (
        <DialogModal
            button={
                iconOnly ? (
                    <IconButton size="small" aria-label={label} title={label} sx={{ color: 'text.disabled' }}>
                        <FlagOutlinedIcon fontSize="small" />
                    </IconButton>
                ) : (
                    <Button size="small" startIcon={<FlagOutlinedIcon />} sx={{ textTransform: 'none', color: 'text.secondary' }}>
                        {label}
                    </Button>
                )
            }
            childrenTitle={label}
            childrenBody={<ReportForm targetType={targetType} targetId={targetId} />}
            keyboardLift={1}
        />
    );
}
