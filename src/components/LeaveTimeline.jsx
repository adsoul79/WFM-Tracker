import React, { useState, useMemo } from 'react';
import { Box, Typography, Paper, Grid, ToggleButton, ToggleButtonGroup, Tooltip, Divider } from '@mui/material';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';

const LeaveTimeline = ({ employees, leaveRecords }) => {
    const { leaveTypes, isHoliday, getDeductionValue } = useAppContext();
    const [viewMode, setViewMode] = useState('month');

    const coverageStats = useMemo(() => {
        const total = employees.length || 1;
        const today = dayjs();
        const monthEnd = today.add(30, 'day');

        let totalCapacityLost = 0;
        let dayCount = 0;

        let current = today;
        while (current.isBefore(monthEnd)) {
            const dailyLoss = leaveRecords.reduce((acc, l) => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                if (current.isSameOrAfter(s, 'day') && current.isSameOrBefore(e, 'day')) {
                    const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                    return acc + getDeductionValue(lType);
                }
                return acc;
            }, 0);

            totalCapacityLost += dailyLoss;
            dayCount++;
            current = current.add(1, 'day');
        }

        const avgAwayPercent = (totalCapacityLost / (total * dayCount)) * 100;
        return {
            avgAway: Math.round(avgAwayPercent),
            status: avgAwayPercent > 30 ? 'Risk' : avgAwayPercent > 15 ? 'Watch' : 'Safe',
            color: avgAwayPercent > 30 ? '#DC2626' : avgAwayPercent > 15 ? '#F59E0B' : '#16A34A'
        };
    }, [employees, leaveRecords]);

    const getLeaveColor = (leaveType) => {
        const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveType);
        return type?.color || '#F59E0B';
    };

    const getDaysRange = useMemo(() => {
        const today = dayjs();
        if (viewMode === 'day') {
            return [today];
        } else if (viewMode === 'week') {
            return Array.from({ length: 7 }, (_, i) => today.add(i, 'day'));
        } else if (viewMode === '90days') {
            // 90 days timeline
            return Array.from({ length: 90 }, (_, i) => today.add(i, 'day'));
        } else {
            // month - show next 30 days
            return Array.from({ length: 30 }, (_, i) => today.add(i, 'day'));
        }
    }, [viewMode]);

    // Calculate month groups for header
    const monthGroups = useMemo(() => {
        if (!getDaysRange || getDaysRange.length === 0) return [];

        const groups = [];
        let currentMonth = null;
        let currentGroup = null;

        getDaysRange.forEach((day, index) => {
            const monthKey = day.format('YYYY-MM');

            if (monthKey !== currentMonth) {
                if (currentGroup) {
                    groups.push(currentGroup);
                }
                currentGroup = {
                    month: day.format('MMMM YYYY'),
                    monthKey: monthKey,
                    startIndex: index,
                    days: 1
                };
                currentMonth = monthKey;
            } else {
                currentGroup.days++;
            }
        });

        if (currentGroup) {
            groups.push(currentGroup);
        }

        return groups;
    }, [getDaysRange]);

    if (!leaveRecords || leaveRecords.length === 0) {
        return (
            <Paper sx={{ p: 4, textAlign: 'center', bgcolor: '#F9FAFB', borderRadius: '12px' }}>
                <Typography color="textSecondary">No leave records available</Typography>
            </Paper>
        );
    }

    const getLeaveInfo = (emp, day) => {
        return (Array.isArray(leaveRecords) ? leaveRecords : [])
            .filter(l => String(l.employeeId) === String(emp.id))
            .find(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return (day.isValid() && start.isValid() && end.isValid()) &&
                    (day.isSame(start, 'day') || day.isAfter(start, 'day')) &&
                    (day.isSame(end, 'day') || day.isBefore(end, 'day'));
            });
    };

    return (
        <Paper variant="outlined" sx={{ overflow: 'hidden', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Box sx={{ p: 2, borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>Team Leave Timeline</Typography>
                <Box sx={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', bgcolor: '#F8FAFC', px: 2, py: 0.5, borderRadius: '8px', border: '1px solid #F1F5F9' }}>
                        <Box>
                            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 800 }}>Mtd Absence</Typography>
                            <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>{coverageStats.avgAway}%</Typography>
                        </Box>
                        <Divider orientation="vertical" flexItem />
                        <Box>
                            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 800 }}>Status</Typography>
                            <Typography variant="subtitle2" sx={{ fontWeight: 900, color: coverageStats.color }}>{coverageStats.status}</Typography>
                        </Box>
                    </Box>
                    <ToggleButtonGroup
                        value={viewMode}
                        exclusive
                        onChange={(e, newMode) => newMode && setViewMode(newMode)}
                        size="small"
                    >
                        <ToggleButton value="day">Day</ToggleButton>
                        <ToggleButton value="week">Week</ToggleButton>
                        <ToggleButton value="month">30 Days</ToggleButton>
                        <ToggleButton value="90days">90 Days</ToggleButton>
                    </ToggleButtonGroup>
                </Box>
            </Box>
            <Box sx={{ overflowX: 'auto' }}>
                <Box sx={{ minWidth: Math.max(800, getDaysRange.length * 30) }}>
                    {/* Month Header Row */}
                    <Box sx={{ display: 'flex' }}>
                        <Box sx={{
                            position: 'sticky',
                            left: 0,
                            zIndex: 20,
                            flex: '0 0 180px',
                            borderBottom: '2px solid #E5E7EB',
                            borderRight: '1px solid #E5E7EB',
                            bgcolor: '#F9FAFB',
                            boxSizing: 'border-box'
                        }} />
                        <Box sx={{ flex: 1, display: 'flex', borderBottom: '2px solid #E5E7EB' }}>
                            {monthGroups.map((group, idx) => (
                                <Box
                                    key={group.monthKey}
                                    sx={{
                                        flex: group.days,
                                        textAlign: 'center',
                                        py: 1.5,
                                        px: 1,
                                        bgcolor: idx % 2 === 0 ? '#FAFBFC' : '#F3F4F6',
                                        borderLeft: idx > 0 ? '2px solid #4F46E5' : 'none',
                                        minWidth: group.days * (viewMode === 'day' ? 120 : viewMode === 'week' ? 60 : 30),
                                        boxSizing: 'border-box'
                                    }}
                                >
                                    <Typography variant="caption" sx={{
                                        fontWeight: 700,
                                        fontSize: '0.8rem',
                                        color: '#4F46E5',
                                        letterSpacing: '0.5px'
                                    }}>
                                        {group.month}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Box>

                    {/* Day Header Row */}
                    <Box sx={{ display: 'flex' }}>
                        <Box sx={{
                            position: 'sticky',
                            left: 0,
                            zIndex: 20,
                            flex: '0 0 180px',
                            p: 1.5,
                            borderBottom: '1px solid #E5E7EB',
                            borderRight: '1px solid #E5E7EB',
                            bgcolor: '#F9FAFB',
                            boxSizing: 'border-box'
                        }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Employee</Typography>
                        </Box>
                        <Box sx={{ flex: 1, display: 'flex', borderBottom: '1px solid #E5E7EB' }}>
                            {(Array.isArray(getDaysRange) ? getDaysRange : []).map((day, index) => {
                                const isMonthStart = index === 0 || day.format('YYYY-MM') !== getDaysRange[index - 1].format('YYYY-MM');

                                return (
                                    <Box
                                        key={day.isValid() ? day.format('YYYY-MM-DD') : Math.random()}
                                        sx={{
                                            flex: '0 0 auto',
                                            width: viewMode === 'day' ? 120 : viewMode === 'week' ? 60 : 30,
                                            textAlign: 'center',
                                            p: 1,
                                            borderRight: '1px solid #F3F4F6',
                                            borderLeft: isMonthStart && index > 0 ? '2px solid #4F46E5' : 'none',
                                            bgcolor: isHoliday(day) ? '#FEF3C7' : [0, 6].includes(day.day()) ? '#F3F4F6' : day.isSame(dayjs(), 'day') ? '#EFF6FF' : 'transparent',
                                            position: 'relative',
                                            boxSizing: 'border-box'
                                        }}
                                    >
                                        {/* Coverage Risk Indicator */}
                                        <Box sx={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            height: 3,
                                            bgcolor: (() => {
                                                const dailyLoss = leaveRecords.reduce((acc, l) => {
                                                    const s = dayjs(l.startDate);
                                                    const e = dayjs(l.endDate);
                                                    if (day.isSameOrAfter(s, 'day') && day.isSameOrBefore(e, 'day')) {
                                                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                                                        return acc + getDeductionValue(lType);
                                                    }
                                                    return acc;
                                                }, 0);
                                                const pct = (dailyLoss / (employees.length || 1)) * 100;
                                                return pct > 30 ? '#DC2626' : pct > 15 ? '#F59E0B' : '#16A34A';
                                            })()
                                        }} />

                                        <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.75rem', display: 'block', color: isHoliday(day) ? '#92400E' : 'inherit' }}>
                                            {day.format('D')}
                                        </Typography>
                                        {viewMode !== 'day' && (
                                            <Typography variant="caption" sx={{ fontSize: '0.65rem', color: isHoliday(day) ? '#92400E' : 'textSecondary', display: 'block', fontWeight: isHoliday(day) ? 700 : 400 }}>
                                                {isHoliday(day) ? 'HOL' : day.format('ddd')}
                                            </Typography>
                                        )}
                                    </Box>
                                );
                            })}
                        </Box>
                    </Box>

                    {/* Employee Rows */}
                    {employees
                        .filter(e => e.status !== 'Inactive') // Always show active employees only
                        .filter(emp => {
                            // Only show employees who have leave in the current range
                            return leaveRecords.some(l => {
                                if (String(l.employeeId) !== String(emp.id)) return false;
                                const start = dayjs(l.startDate);
                                const end = dayjs(l.endDate);
                                return getDaysRange.some(day =>
                                    (day.isSame(start, 'day') || day.isAfter(start, 'day')) &&
                                    (day.isSame(end, 'day') || day.isBefore(end, 'day'))
                                );
                            });
                        })
                        .map((emp) => {
                            const empLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => String(l.employeeId) === String(emp.id));

                            return (
                                <Box sx={{ display: 'flex' }} key={emp.id}>
                                    <Box sx={{
                                        position: 'sticky',
                                        left: 0,
                                        zIndex: 10,
                                        flex: '0 0 180px',
                                        p: 1.5,
                                        borderBottom: '1px solid #F3F4F6',
                                        borderRight: '1px solid #E5E7EB',
                                        bgcolor: '#FAFAFA',
                                        boxSizing: 'border-box',
                                        overflow: 'hidden'
                                    }}>
                                        <Typography variant="body2" sx={{ fontWeight: 500, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {emp.name}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ flex: 1, display: 'flex', borderBottom: '1px solid #F3F4F6', position: 'relative' }}>
                                        {(Array.isArray(getDaysRange) ? getDaysRange : []).map((day, index) => {
                                            const leaveInfo = getLeaveInfo(emp, day);
                                            const isLeave = !!leaveInfo;
                                            const leaveColor = leaveInfo ? getLeaveColor(leaveInfo.type) : 'transparent';
                                            const leaveType = leaveInfo ? (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveInfo.type) : null;
                                            const isMonthStart = index === 0 || day.format('YYYY-MM') !== getDaysRange[index - 1].format('YYYY-MM');

                                            // Detect if this is the start of a leave block
                                            const prevDay = index > 0 ? getDaysRange[index - 1] : null;
                                            const prevLeaveInfo = prevDay ? getLeaveInfo(emp, prevDay) : null;
                                            const isLeaveStart = isLeave && (!prevLeaveInfo || prevLeaveInfo.id !== leaveInfo.id);

                                            // Detect if this is the end of a leave block
                                            const nextDay = index < getDaysRange.length - 1 ? getDaysRange[index + 1] : null;
                                            const nextLeaveInfo = nextDay ? getLeaveInfo(emp, nextDay) : null;
                                            const isLeaveEnd = isLeave && (!nextLeaveInfo || nextLeaveInfo.id !== leaveInfo.id);

                                            // Calculate leave block span for this leave
                                            let leaveSpan = 0;
                                            let middleIndex = index;
                                            if (isLeave) {
                                                // Count total days in this leave block
                                                for (let i = 0; i < getDaysRange.length; i++) {
                                                    const checkDay = getDaysRange[i];
                                                    const checkLeaveInfo = getLeaveInfo(emp, checkDay);
                                                    if (checkLeaveInfo && checkLeaveInfo.id === leaveInfo.id) {
                                                        if (leaveSpan === 0) middleIndex = i; // First occurrence
                                                        leaveSpan++;
                                                    }
                                                }
                                                // Calculate middle position
                                                middleIndex = middleIndex + Math.floor(leaveSpan / 2);
                                            }

                                            const isMiddleOfLeave = isLeave && index === middleIndex;

                                            return (
                                                <Tooltip
                                                    key={day.isValid() ? day.format('YYYY-MM-DD') : Math.random()}
                                                    title={isLeave ? (
                                                        <Box>
                                                            <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                                                                {emp.name}
                                                            </Typography>
                                                            <Typography variant="caption" sx={{ display: 'block' }}>
                                                                {leaveType?.name || leaveInfo.type}
                                                            </Typography>
                                                            {(leaveInfo.type === 'PERSONAL' || leaveInfo.type === 'Personal Permission' || leaveInfo.type === 'PERSONAL_HOURS') ? (
                                                                <Typography variant="caption" sx={{ display: 'block' }}>
                                                                    {dayjs(leaveInfo.startDate).format('DD MMM')} - {leaveInfo.duration || 0} hours
                                                                </Typography>
                                                            ) : (
                                                                <Typography variant="caption" sx={{ display: 'block' }}>
                                                                    {dayjs(leaveInfo.startDate).format('DD MMM')} - {dayjs(leaveInfo.endDate).format('DD MMM')}
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                    ) : ''}
                                                    arrow
                                                >
                                                    <Box
                                                        sx={{
                                                            flex: '0 0 auto',
                                                            width: viewMode === 'day' ? 120 : viewMode === 'week' ? 60 : 30,
                                                            boxSizing: 'border-box',
                                                            borderRight: '1px solid #F3F4F6',
                                                            borderLeft: isMonthStart && index > 0 ? '2px solid #4F46E5' : 'none',
                                                            height: 40,
                                                            bgcolor: isHoliday(day) ? '#FEF3C7' : (isLeave ? leaveColor : 'transparent'),
                                                            borderBottom: isHoliday(day) ? '1px dashed #FDE68A' : 'none',
                                                            opacity: isLeave ? 0.8 : 1,
                                                            cursor: isLeave ? 'pointer' : 'default',
                                                            transition: 'all 0.2s',
                                                            position: 'relative',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            '&:hover': isLeave ? {
                                                                opacity: 1,
                                                                transform: 'scale(1.05)',
                                                                zIndex: 1
                                                            } : {}
                                                        }}
                                                    >
                                                        {/* Duration label for Personal Hours */}
                                                        {isLeave && (leaveInfo.type === 'PERSONAL_HOURS' || leaveInfo.type === 'PERSONAL') && (
                                                            <Typography sx={{
                                                                fontSize: '0.65rem',
                                                                fontWeight: 800,
                                                                color: 'white',
                                                                textAlign: 'center',
                                                                lineHeight: 1,
                                                                textShadow: '0 1px 2px rgba(0,0,0,0.3)'
                                                            }}>
                                                                {leaveInfo.duration ? `${Number(leaveInfo.duration)}h` : ''}
                                                            </Typography>
                                                        )}

                                                        {/* Leave type label spanning the entire leave block */}
                                                        {isMiddleOfLeave && leaveInfo.type !== 'PERSONAL_HOURS' && leaveInfo.type !== 'PERSONAL' && (
                                                            <Box sx={{
                                                                position: 'absolute',
                                                                left: '50%',
                                                                top: '50%',
                                                                transform: 'translate(-50%, -50%)',
                                                                pointerEvents: 'none',
                                                                zIndex: 10
                                                            }}>
                                                                <Typography sx={{
                                                                    fontSize: '0.75rem',
                                                                    fontWeight: 700,
                                                                    color: 'white',
                                                                    textAlign: 'center',
                                                                    lineHeight: 1,
                                                                    textShadow: '0 1px 3px rgba(0,0,0,0.5)',
                                                                    whiteSpace: 'nowrap'
                                                                }}>
                                                                    {leaveType?.name || leaveInfo.type}
                                                                </Typography>
                                                            </Box>
                                                        )}
                                                    </Box>
                                                </Tooltip>
                                            );
                                        })}
                                    </Box>
                                </Box>
                            );
                        })}
                </Box>
            </Box>
        </Paper >
    );
};

export default LeaveTimeline;

