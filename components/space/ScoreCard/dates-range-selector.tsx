'use client';

import { Box, Button, IconButton } from '@mui/material';
import React from 'react';
import ExpandCircleDownOutlinedIcon from '@mui/icons-material/ExpandCircleDownOutlined';
import { format } from 'date-fns';

type DatesRangePropsT = {
    dates: Date[];
    isNextWeekDisabled: boolean;
    onPreviousWeek: () => void;
    onNextWeek: () => void;
    onCurrentWeek: () => void;
};

/**
 * DatesRange is a component for navigating week-based calendars.
 * It lets users move back, forward, or to the current week.
 * Includes formatted dates and navigation buttons.
 * @param dates is an array of dates representing the current week
 * @param isNextWeekDisabled is true on the current week, as there is nothing after it
 * @return React.JSX.Element
 */
function DatesRangeSelector(props: DatesRangePropsT) {

    const { dates, isNextWeekDisabled, onPreviousWeek, onNextWeek, onCurrentWeek } = props;

    return (
        <>
            <Box
                sx={{
                    display: 'flex',
                    // marginBottom: { xs: '10px', sm: '20px' },
                    width: '100%',
                    alignItems: 'center',
                    justifyContent: 'center',
                    px: 4,
                    py: 1
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-evenly',
                        height: '100%',
                        width: '100vw'
                    }}
                >
                    {/* Jump to previous week */}
                    <ArrowButton moveDates={onPreviousWeek} title='Previous Week' isDisabled={false} sx={{ marginRight: '1px', rotate: '90deg' }} />
                    {/* Current range */}
                    <Button
                        variant="text"
                        sx={{
                            fontWeight: 600,
                            color: '#000',
                            width: '140px',
                            textTransform: 'capitalize',
                        }}
                        onClick={onCurrentWeek}
                    >
                        <Box component="span" data-week-slide="label" sx={{ display: 'inline-block' }}>
                            {format(dates[0], 'dd MMM')} {' \u2014 '}
                            {format(dates[6], 'dd MMM')}
                        </Box>
                    </Button>
                    {/* jump to next week */}
                    <ArrowButton moveDates={onNextWeek} title={'Next Week'} isDisabled={isNextWeekDisabled} sx={{ marginLeft: '1px', rotate: '-90deg' }} />
                </Box>
            </Box>
        </>
    );
}

export default DatesRangeSelector;

const ArrowButton = ({ moveDates, title, isDisabled, sx }: { moveDates: () => void; title: string, isDisabled: boolean, sx: any }) => {
    return (
        <IconButton   //replace with IconButton and disable when needed
            title={title}
            onClick={moveDates}
            disabled={isDisabled}
            size='medium'
            sx={{
                borderRadius: '5px',
                ...(sx || {}),
            }}
        >
            <ExpandCircleDownOutlinedIcon fontSize='inherit' sx={{ scale: '0.9', height: '100%' }} />
        </IconButton >
    );
};
