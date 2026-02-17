import React, { useState } from 'react';
import { Box, Typography, Paper, Grid, Chip, ToggleButton, ToggleButtonGroup } from '@mui/material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

// Weekend: Saturday & Sunday (days 6 & 0)

const MonthMiniGrid = ({ month, leaveRecords, employees, getLeaveColor, isHoliday }) => {
    const startOfMonth = month.startOf('month');
    const daysInMonth = Array.from({ length: month.daysInMonth() }, (_, i) => startOfMonth.add(i, 'day'));
    const startDay = startOfMonth.day();
    const padding = Array.from({ length: startDay }, (_, i) => i);

    return (
        <Box sx={{ mb: 2 }}>
            <Typography variant="subtitle2" sx={{ fontWeight: 700, textAlign: 'center', mb: 1, color: 'primary.main' }}>
                {month.format('MMMM')}
            </Typography>
            <Grid container spacing={0.2}>
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
                    <Grid item xs={1.714} key={day} sx={{ textAlign: 'center' }}>
                        <Typography variant="caption" sx={{ fontSize: '0.6rem', fontWeight: 700, color: 'textSecondary' }}>{day}</Typography>
                    </Grid>
                ))}
                {padding.map(i => (
                    <Grid item xs={1.714} key={`pad-${i}`} />
                ))}
                {daysInMonth.map(day => {
                    const hasLeave = leaveRecords.some(l => {
                        const start = dayjs(l.startDate);
                        const end = dayjs(l.endDate);
                        const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));

                        const inRange = day.isSame(start, 'day') || day.isAfter(start, 'day') && day.isBefore(end.add(1, 'day'), 'day');
                        if (!inRange) return false;

                        // Hide on weekends/holidays for Full-Time staff
                        const isOutsource = emp?.type === 'Outsource';
                        const isWorkingDay = day.day() !== 0 && day.day() !== 6 && !isHoliday(day);
                        return isOutsource || isWorkingDay;
                    });
                    const holiday = typeof isHoliday === 'function' && isHoliday(day);
                    const isWeekend = [0, 6].includes(day.day()); // Sunday = 0, Saturday = 6

                    return (
                        <Grid item xs={1.714} key={day.format('YYYY-MM-DD')} sx={{
                            textAlign: 'center',
                            bgcolor: isWeekend ? 'transparent' : (hasLeave ? 'primary.light' : (holiday ? 'warning.light' : 'transparent')),
                            borderRadius: '2px',
                            minHeight: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: 'none',
                            position: 'relative'
                        }}>
                            {/* Weekend Marker */}
                            {isWeekend && (
                                <Typography sx={{
                                    position: 'absolute',
                                    fontSize: '1.2rem',
                                    fontWeight: 1000,
                                    color: '#D32F2F', // Deep red
                                    opacity: 0.9,
                                    pointerEvents: 'none',
                                    zIndex: 2,
                                    textShadow: '0 0 1px rgba(211, 47, 47, 0.5)'
                                }}>
                                    ×
                                </Typography>
                            )}
                            <Typography variant="caption" sx={{
                                fontSize: '0.7rem',
                                fontWeight: (hasLeave || holiday) ? 700 : 400,
                                color: hasLeave ? 'white' : (holiday ? 'warning.dark' : 'textPrimary'),
                                position: 'relative',
                                zIndex: 1
                            }}>
                                {day.format('D')}
                            </Typography>
                        </Grid>
                    );
                })}
            </Grid>
        </Box>
    );
};

const Calendar = () => {
    const { leaveRecords, employees, leaveTypes, isHoliday, publicHolidays } = useAppContext();
    const [viewMode, setViewMode] = useState('month');
    const [selectedTeam, setSelectedTeam] = useState('all');
    const [selectedYear, setSelectedYear] = useState(dayjs().year());
    const [selectedMonth, setSelectedMonth] = useState(dayjs().month()); // 0-11

    const currentMonth = dayjs().year(selectedYear).month(selectedMonth); // Use selected year and month
    const startOfMonth = currentMonth.isValid() ? currentMonth.startOf('month') : dayjs().startOf('month');
    const daysInMonth = Array.from({ length: currentMonth.isValid() ? currentMonth.daysInMonth() : 30 }, (_, i) => startOfMonth.add(i, 'day'));
    const startDay = startOfMonth.day(); // 0 for Sunday, 6 for Saturday

    // Week view logic
    const startOfWeek = dayjs().startOf('week').add(1, 'day'); // Force Monday start
    const daysInWeek = Array.from({ length: 7 }, (_, i) => startOfWeek.add(i, 'day'));
    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    // Year view logic
    const monthsInYear = Array.from({ length: 12 }, (_, i) => dayjs().year(selectedYear).month(i));

    const getLeaveColor = (leaveType) => {
        const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveType);
        return type ? type.color : '#F59E0B';
    };

    const getLeaveTypeName = (leaveType) => {
        const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveType);
        if (type?.name) return type.name;
        // Format fallback: convert PERSONAL_HOURS to Personal Hours
        if (leaveType === 'PERSONAL_HOURS') return 'Personal Hours';
        return leaveType;
    };

    // Padding for the start of the week (Monday = 1)
    const paddingCount = (startDay + 6) % 7;
    const padding = Array.from({ length: paddingCount }, (_, i) => i);

    return (
        <Box>
            <Box sx={{ pb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                    <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>
                        Calendar - {viewMode === 'year' ? selectedYear : currentMonth.format('MMMM YYYY')}
                    </Typography>
                    <Typography variant="body2" color="textSecondary">Schedule Overview</Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    {viewMode === 'month' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ToggleButtonGroup
                                size="small"
                                value={selectedYear}
                                exclusive
                                onChange={(e, nextYear) => {
                                    if (nextYear) {
                                        setSelectedYear(nextYear);
                                    }
                                }}
                            >
                                <ToggleButton value={dayjs().year() - 1}>{dayjs().year() - 1}</ToggleButton>
                                <ToggleButton value={dayjs().year()}>{dayjs().year()}</ToggleButton>
                                <ToggleButton value={dayjs().year() + 1}>{dayjs().year() + 1}</ToggleButton>
                            </ToggleButtonGroup>
                            <ToggleButtonGroup
                                size="small"
                                value={selectedMonth}
                                exclusive
                                onChange={(e, nextMonth) => {
                                    if (nextMonth !== null) {
                                        setSelectedMonth(nextMonth);
                                    }
                                }}
                            >
                                <ToggleButton value={selectedMonth - 1} disabled={selectedMonth === 0}>‹</ToggleButton>
                                <ToggleButton value={selectedMonth}>{currentMonth.format('MMM')}</ToggleButton>
                                <ToggleButton value={selectedMonth + 1} disabled={selectedMonth === 11}>›</ToggleButton>
                            </ToggleButtonGroup>
                        </Box>
                    )}
                    {viewMode === 'year' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <ToggleButtonGroup
                                size="small"
                                value={selectedYear}
                                exclusive
                                onChange={(e, nextYear) => nextYear && setSelectedYear(nextYear)}
                            >
                                <ToggleButton value={dayjs().year() - 1}>{dayjs().year() - 1}</ToggleButton>
                                <ToggleButton value={dayjs().year()}>{dayjs().year()}</ToggleButton>
                                <ToggleButton value={dayjs().year() + 1}>{dayjs().year() + 1}</ToggleButton>
                            </ToggleButtonGroup>
                        </Box>
                    )}
                    <ToggleButtonGroup
                        value={viewMode}
                        exclusive
                        onChange={(e, newMode) => newMode && setViewMode(newMode)}
                        size="small"
                    >
                        <ToggleButton value="year">Year</ToggleButton>
                        <ToggleButton value="month">Month</ToggleButton>
                        <ToggleButton value="week">Week</ToggleButton>
                    </ToggleButtonGroup>
                </Box>
            </Box>

            <Paper variant="outlined" sx={{ p: 4, borderRadius: '16px', bgcolor: 'white' }}>
                {viewMode === 'year' ? (
                    <Grid container spacing={4}>
                        {monthsInYear.map(month => (
                            <Grid item xs={12} sm={6} md={4} lg={3} key={month.format('MM')}>
                                <MonthMiniGrid
                                    month={month}
                                    leaveRecords={leaveRecords}
                                    employees={employees}
                                    getLeaveColor={getLeaveColor}
                                    isHoliday={isHoliday}
                                />
                            </Grid>
                        ))}
                    </Grid>
                ) : viewMode === 'month' ? (
                    <>
                        <Grid container sx={{ borderBottom: '1px solid #E5E7EB', pb: 1, mb: 1 }}>
                            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                                <Grid item xs={1.714} key={day} sx={{ textAlign: 'center' }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'textSecondary' }}>{day}</Typography>
                                </Grid>
                            ))}
                        </Grid>

                        <Grid container spacing={0.5}>
                            {padding.map(i => (
                                <Grid item xs={1.714} key={`pad-${i}`} sx={{ minHeight: 120 }} />
                            ))}
                            {daysInMonth.map(day => {
                                const dateStr = day.isValid() ? day.format('YYYY-MM-DD') : Math.random();
                                const dayLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
                                    const start = dayjs(l.startDate);
                                    const end = dayjs(l.endDate);
                                    const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));

                                    const inRange = (day.isValid() && start.isValid() && end.isValid()) &&
                                        (day.isSame(start, 'day') || day.isAfter(start, 'day')) &&
                                        (day.isSame(end, 'day') || day.isBefore(end, 'day'));

                                    if (!inRange) return false;

                                    // Hide on weekends/holidays for Full-Time staff
                                    const isOutsource = emp?.type === 'Outsource';
                                    const isWorkingDay = day.day() !== 0 && day.day() !== 6 && !isHoliday(day);
                                    return isOutsource || isWorkingDay;
                                });

                                return (
                                    <Grid item xs={1.714} key={dateStr} sx={{
                                        minHeight: 120,
                                        border: '1px solid #F3F4F6',
                                        p: 0.5,
                                        borderRadius: '4px',
                                        bgcolor: (typeof isHoliday === 'function' && isHoliday(day)) ? 'rgba(245, 158, 11, 0.05)' : ([0, 6].includes(day.day()) ? '#F9FAFB' : 'white'),
                                        position: 'relative'
                                    }}>
                                        {(typeof isHoliday === 'function' && isHoliday(day)) && (
                                            <Box sx={{
                                                position: 'absolute',
                                                top: 2,
                                                right: 2,
                                                width: 8,
                                                height: 8,
                                                borderRadius: '50%',
                                                bgcolor: '#F59E0B'
                                            }} />
                                        )}
                                        <Typography variant="caption" sx={{
                                            fontWeight: 600,
                                            color: day.isSame(dayjs(), 'day') ? 'primary.main' : 'textSecondary'
                                        }}>
                                            {day.format('D')}
                                        </Typography>
                                        {/* Weekend Marker */}
                                        {[0, 6].includes(day.day()) && (
                                            <Typography sx={{
                                                position: 'absolute',
                                                top: '50%',
                                                left: '50%',
                                                transform: 'translate(-50%, -50%)',
                                                fontSize: '1.8rem',
                                                fontWeight: 900,
                                                color: '#D32F2F', // Strong bold red
                                                opacity: 0.8,
                                                pointerEvents: 'none',
                                                zIndex: 2
                                            }}>
                                                ×
                                            </Typography>
                                        )}

                                        <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                            {(typeof isHoliday === 'function' && isHoliday(day)) && (
                                                <Typography variant="caption" sx={{
                                                    fontWeight: 800,
                                                    color: '#F59E0B',
                                                    fontSize: '0.6rem',
                                                    textTransform: 'uppercase',
                                                    mb: 0.5
                                                }}>
                                                    Public Holiday
                                                </Typography>
                                            )}
                                            {dayLeaves.map(leave => {
                                                const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(leave.employeeId));
                                                return (
                                                    <Chip
                                                        key={leave.id}
                                                        label={`${emp?.name || 'User'}: ${getLeaveTypeName(leave.type)}`}
                                                        size="small"
                                                        sx={{
                                                            fontSize: '0.65rem',
                                                            height: 'auto',
                                                            py: 0.2,
                                                            bgcolor: getLeaveColor(leave.type),
                                                            color: 'white',
                                                            fontWeight: 600,
                                                            '& .MuiChip-label': { px: 0.5 }
                                                        }}
                                                    />
                                                );
                                            })}
                                        </Box>
                                    </Grid>
                                );
                            })}
                        </Grid>
                    </>
                ) : (
                    <>
                        <Grid container sx={{ borderBottom: '1px solid #E5E7EB', pb: 1, mb: 1 }}>
                            {weekDays.map(day => (
                                <Grid item xs={1.714} key={day} sx={{ textAlign: 'center' }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'textSecondary' }}>{day}</Typography>
                                </Grid>
                            ))}
                        </Grid>

                        <Grid container spacing={0.5}>
                            {daysInWeek.map(day => {
                                const dateStr = day.isValid() ? day.format('YYYY-MM-DD') : Math.random();
                                const dayLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
                                    const start = dayjs(l.startDate);
                                    const end = dayjs(l.endDate);
                                    const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));

                                    const inRange = (day.isValid() && start.isValid() && end.isValid()) &&
                                        (day.isSame(start, 'day') || day.isAfter(start, 'day')) &&
                                        (day.isSame(end, 'day') || day.isBefore(end, 'day'));

                                    if (!inRange) return false;

                                    // Hide on weekends/holidays for Full-Time staff
                                    const isOutsource = emp?.type === 'Outsource';
                                    const isWorkingDay = day.day() !== 0 && day.day() !== 6 && !isHoliday(day);
                                    return isOutsource || isWorkingDay;
                                });

                                return (
                                    <Grid item xs={1.714} key={dateStr} sx={{
                                        minHeight: 120,
                                        border: '1px solid #F3F4F6',
                                        p: 0.5,
                                        borderRadius: '4px',
                                        bgcolor: (typeof isHoliday === 'function' && isHoliday(day)) ? 'rgba(245, 158, 11, 0.05)' : (day.isSame(dayjs(), 'day') ? '#F9FAFB' : 'white'),
                                        position: 'relative'
                                    }}>
                                        {(typeof isHoliday === 'function' && isHoliday(day)) && (
                                            <Box sx={{
                                                position: 'absolute',
                                                top: 2,
                                                right: 2,
                                                width: 8,
                                                height: 8,
                                                borderRadius: '50%',
                                                bgcolor: '#F59E0B'
                                            }} />
                                        )}
                                        <Typography variant="caption" sx={{
                                            fontWeight: 600,
                                            color: day.isSame(dayjs(), 'day') ? 'primary.main' : 'textSecondary'
                                        }}>
                                            {day.format('D')}
                                        </Typography>
                                        {/* Weekend Marker */}
                                        {[0, 6].includes(day.day()) && (
                                            <Typography sx={{
                                                position: 'absolute',
                                                top: '50%',
                                                left: '50%',
                                                transform: 'translate(-50%, -50%)',
                                                fontSize: '1.8rem',
                                                fontWeight: 900,
                                                color: '#D32F2F', // Strong bold red
                                                opacity: 0.8,
                                                pointerEvents: 'none',
                                                zIndex: 2
                                            }}>
                                                ×
                                            </Typography>
                                        )}

                                        <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                            {(typeof isHoliday === 'function' && isHoliday(day)) && (
                                                <Typography variant="caption" sx={{
                                                    fontWeight: 800,
                                                    color: '#F59E0B',
                                                    fontSize: '0.6rem',
                                                    textTransform: 'uppercase',
                                                    mb: 0.5
                                                }}>
                                                    Public Holiday
                                                </Typography>
                                            )}
                                            {dayLeaves.map(leave => {
                                                const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(leave.employeeId));
                                                return (
                                                    <Chip
                                                        key={leave.id}
                                                        label={`${emp?.name || 'User'}: ${getLeaveTypeName(leave.type)}`}
                                                        size="small"
                                                        sx={{
                                                            fontSize: '0.65rem',
                                                            height: 'auto',
                                                            py: 0.2,
                                                            bgcolor: getLeaveColor(leave.type),
                                                            color: 'white',
                                                            fontWeight: 600,
                                                            '& .MuiChip-label': { px: 0.5 }
                                                        }}
                                                    />
                                                );
                                            })}
                                        </Box>
                                    </Grid>
                                );
                            })}
                        </Grid>
                    </>
                )}
            </Paper>
        </Box>
    );
};

export default Calendar;
