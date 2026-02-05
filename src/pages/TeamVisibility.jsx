import React, { useState, useMemo } from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, Chip, Avatar, List, ListItem, ListItemText, ListItemAvatar, Divider, ToggleButton, ToggleButtonGroup, AppBar, Toolbar, Tabs, Tab } from '@mui/material';
import { CalendarToday, People, Warning, CheckCircle, TrendingUp } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import isBetween from 'dayjs/plugin/isBetween';

dayjs.extend(relativeTime);
dayjs.extend(isBetween);

const TeamVisibility = () => {
    const { employees, leaveRecords, leaveTypes } = useAppContext();
    const [viewMode, setViewMode] = useState('today');

    const getLeaveColor = (leaveType) => {
        const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveType);
        return type ? type.color : '#4F46E5';
    };

    const getLeaveTypeName = (leaveType) => {
        const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leaveType);
        return type ? type.name : leaveType;
    };

    const analytics = useMemo(() => {
        const today = dayjs().format('YYYY-MM-DD');
        const weekStart = dayjs().startOf('week').format('YYYY-MM-DD');
        const weekEnd = dayjs().endOf('week').format('YYYY-MM-DD');
        const monthStart = dayjs().startOf('month').format('YYYY-MM-DD');
        const monthEnd = dayjs().endOf('month').format('YYYY-MM-DD');

        const awayToday = leaveRecords.filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            return dayjs(today).isBetween(start, end, 'day', '[]');
        });

        const leaveToday = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            if (!dayjs(today).isAfter(start.subtract(1, 'day')) || !dayjs(today).isBefore(end.add(1, 'day'))) return false;

            // Check if this leave belongs to one of our active employees
            return employees.some(emp => String(emp.id) === String(l.employeeId));
        });

        const awayThisWeek = leaveRecords.filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            const nextWeek = dayjs().add(7, 'days');
            return (start.isBefore(nextWeek) || start.isSame(nextWeek)) &&
                (end.isAfter(dayjs()) || end.isSame(dayjs()));
        });

        const awayThisMonth = leaveRecords.filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            const nextMonth = dayjs().add(30, 'days');
            return (start.isBefore(nextMonth) || start.isSame(nextMonth)) &&
                (end.isAfter(dayjs()) || end.isSame(dayjs()));
        });

        const upcomingLeaves = leaveRecords.filter(l => {
            const start = dayjs(l.startDate);
            return start.isAfter(dayjs()) && start.isBefore(dayjs().add(30, 'days'));
        }).sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));

        const activeEmployees = employees.filter(e => e.status !== 'Inactive');

        return {
            awayToday,
            awayThisWeek,
            awayThisMonth,
            upcomingLeaves,
            totalEmployees: activeEmployees.length,
            availableToday: activeEmployees.length - awayToday.filter(l =>
                activeEmployees.some(emp => String(emp.id) === String(l.employeeId))
            ).length
        };
    }, [leaveRecords, employees]);

    const StatusCard = ({ title, value, subtitle, icon: Icon, color, trend }) => (
        <Card>
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="h4" sx={{ fontWeight: 700, color }}>
                            {value}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                            {title}
                        </Typography>
                        {subtitle && (
                            <Typography variant="caption" color="textSecondary">
                                {subtitle}
                            </Typography>
                        )}
                    </Box>
                    <Avatar sx={{ bgcolor: color, width: 48, height: 48 }}>
                        <Icon />
                    </Avatar>
                </Box>
            </CardContent>
        </Card>
    );

    const TeamCapacityCard = ({ team, data }) => {
        const getStatusColor = (coverage) => {
            if (coverage >= 80) return 'success';
            if (coverage >= 60) return 'warning';
            return 'error';
        };

        const statusColor = getStatusColor(data.coverage);

        return (
            <Card>
                <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                            {team}
                        </Typography>
                        <Chip
                            label={`${Math.round(data.coverage)}% Coverage`}
                            color={statusColor}
                            size="small"
                        />
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" color="textSecondary">
                            Total Team
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {data.total}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" color="textSecondary">
                            Available Today
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'success.main' }}>
                            {data.available}
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="textSecondary">
                            Away Today
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'warning.main' }}>
                            {data.away}
                        </Typography>
                    </Box>
                </CardContent>
            </Card>
        );
    };

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>Team Visibility</Typography>
                <Typography variant="body2" color="textSecondary">Real-time presence and availability</Typography>
            </Box>

            {/* Status Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatusCard
                        title="Available Today"
                        value={analytics.availableToday}
                        subtitle={`of ${analytics.totalEmployees} employees`}
                        icon={People}
                        color="#10B981"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatusCard
                        title="Away Today"
                        value={analytics.awayToday.length}
                        subtitle="Currently on leave"
                        icon={CalendarToday}
                        color="#F59E0B"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatusCard
                        title="Away This Week"
                        value={analytics.awayThisWeek.length}
                        subtitle="Next 7 days"
                        icon={TrendingUp}
                        color="#8B5CF6"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatusCard
                        title="Overall Coverage"
                        value={`${Math.round((analytics.availableToday / analytics.totalEmployees) * 100)}%`}
                        subtitle="Operational capacity"
                        icon={CheckCircle}
                        color={analytics.availableToday / analytics.totalEmployees > 0.8 ? '#10B981' : '#EF4444'}
                    />
                </Grid>

                {/* Upcoming Leaves */}
                <Grid item xs={12}>
                    <Paper sx={{ p: 3 }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 600 }}>
                            Upcoming Leaves (Next 30 Days)
                        </Typography>
                        <Grid container spacing={2}>
                            {analytics.upcomingLeaves.length === 0 ? (
                                <Grid item xs={12}>
                                    <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 2 }}>
                                        No upcoming leaves in the next 30 days
                                    </Typography>
                                </Grid>
                            ) : (
                                (Array.isArray(analytics.upcomingLeaves) ? analytics.upcomingLeaves : []).map(leave => {
                                    const employee = (Array.isArray(employees) ? employees : []).find(emp => String(emp.id) === String(leave.employeeId));
                                    return (
                                        <Grid item xs={12} sm={6} md={4} key={leave.id}>
                                            <Card variant="outlined">
                                                <CardContent sx={{ py: 2 }}>
                                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                            {employee?.name || 'Unknown'}
                                                        </Typography>
                                                        <Chip
                                                            label={getLeaveTypeName(leave.type)}
                                                            size="small"
                                                            sx={{
                                                                bgcolor: getLeaveColor(leave.type),
                                                                color: 'white'
                                                            }}
                                                        />
                                                    </Box>
                                                    <Typography variant="body2" color="textSecondary">
                                                        {dayjs(leave.startDate).format('DD MMM YYYY')} - {dayjs(leave.endDate).format('DD MMM YYYY')}
                                                    </Typography>
                                                    <Typography variant="caption" color="textSecondary">
                                                        {dayjs(leave.startDate).fromNow()}
                                                    </Typography>
                                                </CardContent>
                                            </Card>
                                        </Grid>
                                    );
                                })
                            )}
                        </Grid>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default TeamVisibility;
