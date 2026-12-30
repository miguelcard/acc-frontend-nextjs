'use client';

import { HabitT, MemberT, UserT } from '@/lib/types-and-constants';
import { Box, ButtonBase, Divider, Typography } from '@mui/material';
import React, { useMemo, useState } from 'react';
import DatesRangeSelector from './dates-range-selector';
import { SmallScreenHabitScoreCard } from './score-card-sizes/small-screen-habit-score-card';
import { getAllHabitsAndCheckmarksFromSpace } from '@/lib/fetch-mutations';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { ubuntu } from '@/styles/fonts/fonts';
import UserAvatar from '@/components/shared/UserAvatar/user-avatar';
import ContentCard from '@/components/shared/ContentCard/content-card';
import { useHabitScorecard } from '@/lib/hooks/useHabitScorecard';
import { useWeekSwipe, weekSwipeAreaSx } from '@/lib/hooks/useWeekSwipe';
import { MemberLeaderboard } from './MemberLeaderboard/member-leaderboard';
import { MemberProfileModal } from '@/components/shared/SpaceMembers/member-profile-modal';

type ScoreCardPropsT = {
    currentUser: UserT;
    spaceHabits: HabitT[];
    members: MemberT[];
    spaceId: number;
};

export function ScoreCard({ currentUser, spaceHabits, members, spaceId }: ScoreCardPropsT) {

    // Use shared hook for scorecard logic on dates and checkmarks
    const { dates, isPastWeek, goToPreviousWeek, goToNextWeek, goToCurrentWeek, checkedDates, setCheckedDates } =
        useHabitScorecard(spaceHabits, async (dateRangeCode) => {
            const res = await getAllHabitsAndCheckmarksFromSpace(spaceId, dateRangeCode);
            return res.results;
        });
    const { setSwipeArea, showPreviousWeek, showNextWeek, showCurrentWeek } = useWeekSwipe({
        isPastWeek,
        onPreviousWeek: goToPreviousWeek,
        onNextWeek: goToNextWeek,
        onCurrentWeek: goToCurrentWeek,
    });

    // ============================= Collapse state (specific to this view)
    // Members without habits start collapsed so empty scorecards don't take up the screen.
    // Once the user toggles a member's chevron, that explicit choice wins.
    const [collapseOverrides, setCollapseOverrides] = useState<Record<number, boolean>>({});
    const [selectedMember, setSelectedMember] = useState<MemberT | null>(null);

    const isMemberCollapsed = (memberId: number) => {
        if (memberId in collapseOverrides) return collapseOverrides[memberId];
        return !spaceHabits?.some((habit) => habit.owner === memberId);
    };

    const handleCollapseMemberScoreCard = (memberId: number) => {
        setCollapseOverrides((prev) => ({ ...prev, [memberId]: !isMemberCollapsed(memberId) }));
    };

    // ================= Getting members and shifting order for current user

    const orderedMembers = useMemo(() => {
        const membersCopy = [...members];
        const currentUserIndex = membersCopy.findIndex((user) => user.id === currentUser.id);

        if (currentUserIndex > 0) {
            // Remove the current user from their current position
            const [currentUser] = membersCopy.splice(currentUserIndex, 1);
            // Add the current user to the beginning of the list
            membersCopy.unshift(currentUser);
        }

        return membersCopy;
    }, [members, currentUser.id]);


    return (
        <Box sx={{
            mb: 9
        }}>
            <Box sx={{
                mt: 2
            }}>
                <MemberLeaderboard
                    members={members}
                    spaceHabits={spaceHabits}
                    checkedDates={checkedDates}
                    currentUserId={currentUser.id}
                />
            </Box>
            {/* Swiping anywhere in here changes the week */}
            <Box ref={setSwipeArea} sx={weekSwipeAreaSx}>
                <DatesRangeSelector
                    dates={dates}
                    isNextWeekDisabled={!isPastWeek}
                    onPreviousWeek={showPreviousWeek}
                    onNextWeek={showNextWeek}
                    onCurrentWeek={showCurrentWeek}
                />
                {orderedMembers.map((member) => {
                    const ownerHabits = spaceHabits?.filter((habit) => habit.owner === member.id);
                    return (
                        <Box key={member.id}>
                            {/* =========================================== Owner name */}
                            <Box
                                component={'div'}
                                sx={{
                                    display: 'flex',
                                    width: '100%',
                                    gap: '5px',
                                    alignItems: 'center',
                                    height: '100%',
                                    marginBottom: 0.5,
                                    color: member.id === currentUser.id ? 'black' : 'gray',
                                    marginX: 1
                                }}
                            >
                                {/* avatar picture or initials of the user in his scorecard */}
                                <ButtonBase onClick={() => setSelectedMember(member)} sx={{ mx: 1, borderRadius: '50%' }}>
                                    <UserAvatar user={member} circleDiameter={28} initialsFontSize="0.9rem" initialsFontWeight={500} />
                                </ButtonBase>
                                {/* username on top of the scorecard */}
                                <ButtonBase
                                    onClick={() => setSelectedMember(member)}
                                    sx={{ borderRadius: 1 }}
                                >
                                    <Typography
                                        className={ubuntu.className}
                                        sx={{
                                            fontSize: `clamp(1rem, 2.5vw, 1.6rem)`,
                                            fontWeight: 500,
                                            letterSpacing: -0.4,
                                        }}
                                    >
                                        {member.username}
                                        {member.id === currentUser.id && ' (you)'}
                                    </Typography>
                                </ButtonBase>
                                {/* ======== Collapse arrow button ====== */}
                                <ButtonBase
                                    onClick={() => handleCollapseMemberScoreCard(member.id)}
                                    sx={{ borderRadius: '5px', padding: '3px', marginRight: '5px', ml: 'auto' }}
                                >
                                    <ChevronLeftIcon
                                        sx={{
                                            rotate: isMemberCollapsed(member.id) ? '-90deg' : '90deg',
                                            transition: 'all 0.2s ease-in-out',
                                            scale: '1.1',
                                            // color: member.id === currentUser.id ? 'secondary.main' : 'grey.600'
                                        }}
                                    />
                                </ButtonBase>
                            </Box>
                            {/* ============== Habits and checkmaks =========== */}
                            <ContentCard
                                hidden={isMemberCollapsed(member.id)}
                                sx={ownerHabits.length > 0 ? { mb: 3 } : { mb: 3, width: 'auto', maxWidth: 220, mx: 'auto' }}
                            >
                                {ownerHabits.length > 0 ? (
                                    <>
                                        {/* disabled for now KISS, priority would be mobile view for now */}
                                        {/* <FullScreenHabitScoreCard
                                            dates={dates}
                                            ownerHabits={ownerHabits}
                                            checkedDates={checkedDates}
                                            user={currentUser}
                                            setCheckedDates={setCheckedDates}
                                        /> */}
                                        <SmallScreenHabitScoreCard
                                            ownerHabits={ownerHabits}
                                            user={currentUser}
                                            checkedDates={checkedDates}
                                            dates={dates}
                                            setCheckedDates={setCheckedDates}
                                            spaceId={spaceId}
                                        />
                                    </>
                                ) : (
                                    <Box sx={{ px: 1.5, py: 0.75, textAlign: 'center' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            No habits created yet
                                        </Typography>
                                    </Box>
                                )}
                            </ContentCard>
                        
                            {/* Divider below the scorecard */}
                            {isMemberCollapsed(member.id) && (
                                <Divider sx={{ my: 1, mx: 2 }} />
                            )}
                        </Box>
                    );
                })}
            </Box>
            <MemberProfileModal
                member={selectedMember}
                open={!!selectedMember}
                onClose={() => setSelectedMember(null)}
            />
        </Box>
    );
}
