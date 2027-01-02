import { isWithinLast7Days, setMaxStringLength } from '@/lib/client-utils';
import { CheckedDatesT, HabitT, UserT } from '@/lib/types-and-constants';
import { Box, Checkbox, Typography } from '@mui/material';
import { computeHabitProgress, configForDate, habitProgressGreen } from '@/lib/utils/compute-habit-progress';
import styles from './habit-score-card.module.css';
import { HabitOptionsMenu } from './HabitOptionsMenu/habit-options-menu';
import { toggleCheckmark } from './checkmark-toggle';
import DialogModal from '@/components/shared/DialogModal/dialog-modal';
import { ReportButton } from '@/components/shared/Report/report-button';
import { ubuntu } from '@/styles/fonts/fonts';
import checkedImage from '@/public/images/spaces/checkbox-tick.svg';
import { grey } from '@mui/material/colors';
import { useAddCheckmark, useDeleteCheckmark } from '@/lib/hooks/mutations';

type SmallScreenHabitScoreCardsPropsT = {
    ownerHabits: HabitT[];
    user?: UserT;
    checkedDates: CheckedDatesT;
    dates: Date[];
    setCheckedDates: React.Dispatch<React.SetStateAction<CheckedDatesT>>;
    spaceId: number;
};

// small function to return "week" for "W" and "month" for "M"
const timeLetterToWord = (letter : string) => letter.toLowerCase() === "m" ? "month" : letter.toLowerCase() === "w" ? "week" : letter;

export const SmallScreenHabitScoreCard = (props: SmallScreenHabitScoreCardsPropsT) => {

    const { ownerHabits, user, checkedDates, dates, setCheckedDates, spaceId } = props;
    // if user is undefined or if habit owner is equal to user. user undefined means that all the habits are from the logged in user.
    const isCurrentUser = (habit : HabitT): boolean => (!user || habit.owner === user.id);
    const addCheckmarkMutation = useAddCheckmark(spaceId);
    const deleteCheckmarkMutation = useDeleteCheckmark(spaceId);

    return (
        <Box
            sx={{
                display: { xs: 'grid', sm: 'grid', overflow:'hidden' },
                gridTemplateColumns: '1fr ',
            }}
        >
            {ownerHabits
                .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
                .map((habit, index) => {
                    const viewDate = dates.length > 0 ? dates[0] : undefined;
                    // Resolve historical config at the anchor date first (same order as
                    // computeHabitProgress) so the label matches the progress bar even
                    // after a W↔M time_frame change.
                    const { times: viewTimes, time_frame: viewTimeFrame } = configForDate(habit, viewDate ?? new Date());
                    return (
                        <Box
                            key={index}
                            sx={{
                                position: 'relative',
                                padding: `clamp(6px, 3vw, 10px)`,
                                paddingLeft: `calc(clamp(6px, 3vw, 10px) + 6px)`,
                                width: '100%',
                                borderRadius: '8px',
                                overflow: 'hidden',
                            }}
                        >
                            {/* ============================= Left-edge fill bar ========= */}
                            {(() => {
                                const ratio = computeHabitProgress(habit, checkedDates, viewDate);
                                const fillColor = habitProgressGreen(ratio);
                                return (
                                    <Box sx={{
                                        position: 'absolute',
                                        left: 0,
                                        top: 0,
                                        width: '4px',
                                        height: '100%',
                                        zIndex: 1, // the checkboxes slide underneath it when the week changes
                                        bgcolor: 'rgba(150,150,150,0.15)',
                                        borderRadius: '8px 0 0 8px',
                                    }}>
                                        <Box sx={{
                                            position: 'absolute',
                                            left: 0,
                                            bottom: 0,
                                            width: '100%',
                                            height: `${Math.min(ratio * 100, 100)}%`,
                                            bgcolor: fillColor,
                                            borderRadius: ratio >= 1 ? '8px 0 0 8px' : '0 0 0 8px',
                                            transition: 'height 0.4s ease, background-color 0.4s ease',
                                        }} />
                                    </Box>
                                );
                            })()}
                            {/* ============================= Habit's Title With Modal to show details ======================== */}

                            <Box component={'div'} className={styles['habit_title_container']}>
                                <DialogModal
                                    key={habit.id}
                                    button={
                                        <Box  sx={{ display: 'flex', alignItems: 'center' }} >
                                            <Typography title={habit.title} className={styles['habit_title']} sx={{
                                                fontWeight: 700
                                            }} >
                                                {setMaxStringLength(habit.title, 30)}
                                            </Typography>
                                            <Typography
                                                sx={{
                                                    fontWeight: 100,
                                                    fontSize: '0.7em',
                                                    marginLeft: '8px'
                                                }}>
                                                {`(${viewTimes}x/${timeLetterToWord(viewTimeFrame)})`}
                                            </Typography>
                                            {/* ======= Streak badge (from backend) ======= */}
                                            {habit.streak && habit.streak.count > 0 && (
                                                <Typography
                                                    title={`${habit.streak.count} ${habit.streak.unit === 'M' ? 'month' : 'week'} streak`}
                                                    sx={{
                                                        fontSize: '0.7em',
                                                        marginLeft: '6px',
                                                        whiteSpace: 'nowrap'
                                                    }}>
                                                    {`🔥 ${habit.streak.count}${habit.streak.unit === 'M' ? 'm' : 'w'}`}
                                                </Typography>
                                            )}
                                        </Box>
                                    }
                                    childrenTitle={habit.title}
                                    childrenBody={<HabitsInformationModalBody
                                        description={habit.description}
                                        times={viewTimes}
                                        time_frame={viewTimeFrame}
                                        reportHabitId={isCurrentUser(habit) ? undefined : habit.id}
                                    />}
                                />
                                {isCurrentUser(habit) && <HabitOptionsMenu habit={habit} />}
                            </Box>

                            {/* Checkboxes */}
                            <Box
                                data-week-slide="days"
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    // Today's circle is bigger; without this, rows change height between weeks.
                                    minHeight: `clamp(40px, 10vw, 42px)`,
                                    paddingInline: `clamp(5px, 2.5vw, 20px)`,
                                    gap: `clamp(4px, 8vw, 8px)`,
                                    justifyContent: 'space-between',
                                }}
                            >
                                {dates.map((date, i) => {
                                    const checkmark = checkedDates[date.toDateString()] && checkedDates[date.toDateString()][habit.id];
                                    const toggle = () => toggleCheckmark(date, habit, checkmark, setCheckedDates, addCheckmarkMutation.mutateAsync, deleteCheckmarkMutation.mutateAsync);
                                    const isToday: boolean = date.toDateString() === new Date().toDateString();
                                    const isDisabled: boolean = !isWithinLast7Days(date) || !isCurrentUser(habit);

                                    return (
                                        <Box
                                            sx={{
                                                display: 'grid',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                            key={i}
                                        >
                                            <Checkbox
                                                title={`"${habit.title}": ${date.toDateString()}`}
                                                disabled={isDisabled}
                                                checked={Boolean(checkmark)}
                                                onChange={toggle}
                                                // sets styles also of the checkmark when its disabled
                                                sx={{
                                                    padding: 0,
                                                    margin: 0,
                                                    color: 'black',
                                                    '&.Mui-disabled': {
                                                        '&.Mui-checked': { opacity: 0.6 },
                                                        opacity: 0.6,
                                                        backgroundColor: 'grey.200',
                                                    },
                                                }}
                                                icon={<CheckBoxWithDay date={date} isToday={isToday} isDisabled={isDisabled} />}
                                                // Checked icon
                                                checkedIcon={
                                                    <Box
                                                        sx={{
                                                            display: "flex",
                                                            alignItems: "center"
                                                        }}>
                                                        <img
                                                            src={checkedImage.src ?? checkedImage}
                                                            width={isToday? 40 : 30}
                                                            alt="checked"
                                                            style={{ height: 'auto' }}
                                                        />
                                                    </Box>
                                                }
                                            />
                                        </Box>
                                    );
                                })}
                            </Box>
                        </Box>
                    );
                })}
        </Box>
    );
};

// Gets each checkbox design with the initials of the day of the week plus the color
export const CheckBoxWithDay = ({ date, isToday, isDisabled, sx = [] }: { date: Date; isToday: boolean; isDisabled: boolean, sx?: any }) => {
    const days = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const day = days[date.getDay()];

    return (
        <Box
            sx={{
                fontSize: `clamp(13px, 4vw, 16px)`,
                fontWeight: 500,
                border: `solid ${isToday && !isDisabled ? 'none' : grey[400]} 0.1em`,
                boxShadow: isToday && !isDisabled ? `0 0 0 2px rgba(0, 242, 157, 0.61)` : 'none',
                borderRadius: '100px',
                width: isToday? `clamp(40px, 10vw, 42px)` : `clamp(31px, 8vw, 38px)`,
                height: isToday ? `clamp(40px, 10vw, 42px)` :  `clamp(31px, 8vw, 38px)`,
                display: 'grid',
                alignItems: 'center',
                justifyContent: 'center',
                ...(sx || {})
            }}>
            <Typography
                sx={{
                    fontWeight: "700",
                    fontSize: isToday ? "1.2em" : "1em",
                    color: isToday && !isDisabled ? 'rgba(0, 242, 157, 0.61)' : 'grey.400'
                }}>   
                {day}
            </Typography>
        </Box>
    );
};



type HabitInformationProps = {
    description: string;
    times: number;
    time_frame: string;
    /** Set for somebody else's habit, which can be reported. */
    reportHabitId?: number;
}

// Just the habits information shown in the modal when the habit title is clicked
const HabitsInformationModalBody = ({description, times, time_frame, reportHabitId}: HabitInformationProps) => {

    return (
        <Box>
            {description ?
                <Typography className={ubuntu.className} >
                    <Typography
                        component="span"
                        className={ubuntu.className}
                        sx={{
                            fontWeight: "700",
                            color: "#2385e7"
                        }}>
                        Description:
                    </Typography>
                    {" " + description}
                </Typography>
                :
                <Typography className={ubuntu.className}>No description to show</Typography>
            }
            <Typography className={ubuntu.className}
                sx={{ py: 2 }}
            >
                <Typography
                    component="span"
                    className={ubuntu.className}
                    sx={{
                        fontWeight: "700",
                        color: "#2385e7"
                    }}>
                    Frequency:
                </Typography>
                {" " + times}
                {" times per " + timeLetterToWord(time_frame)}
            </Typography>
            {reportHabitId !== undefined && <ReportButton targetType="habit" targetId={reportHabitId} />}
        </Box>
    );
}
