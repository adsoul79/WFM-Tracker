import React, { useMemo } from 'react';
import { Paper, Typography, Box, Chip, Alert, AlertTitle } from '@mui/material';
import { Warning, Info, Error as ErrorIcon } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const SmartAlertsPanel = () => {
    const { employees, leaveRecords, leaveTypes } = useAppContext();

    const alerts = useMemo(() => {
        const alertList = [];
        const today = dayjs();
        const tomorrow = today.add(1, 'day');
        const nextWeek = today.add(7, 'days');

        // 0. Away Today (NEW)
        const todayLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            return today.isSameOrAfter(start, 'day') && today.isSameOrBefore(end, 'day');
        });

        if (todayLeaves.length > 0) {
            alertList.push({
                type: 'info',
                severity: 'info',
                title: `${todayLeaves.length} ${todayLeaves.length === 1 ? 'person' : 'people'} away today`,
                description: todayLeaves.map(l => {
                    const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));
                    return emp?.name;
                }).filter(Boolean).join(', '),
                icon: <Info />
            });
        }

        // 1. Upcoming leaves (tomorrow) - Updated with RANGE logic
        const tomorrowLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            return tomorrow.isSameOrAfter(start, 'day') && tomorrow.isSameOrBefore(end, 'day');
        });

        if (tomorrowLeaves.length > 0) {
            const shiftTeamLeaves = tomorrowLeaves.filter(l => {
                const emp = employees.find(e => String(e.id) === String(l.employeeId));
                return emp?.workPattern === 'Shift';
            });

            if (shiftTeamLeaves.length > 0) {
                alertList.push({
                    type: 'warning',
                    severity: 'warning',
                    title: `Tomorrow: ${shiftTeamLeaves.length} Critical Staff on leave`,
                    description: shiftTeamLeaves.map(l => {
                        const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));
                        return emp?.name;
                    }).filter(Boolean).join(', '),
                    icon: <Warning />
                });
            } else {
                alertList.push({
                    type: 'info',
                    severity: 'info',
                    title: `Tomorrow: ${tomorrowLeaves.length} ${tomorrowLeaves.length === 1 ? 'person' : 'people'} on leave`,
                    description: tomorrowLeaves.map(l => {
                        const emp = (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId));
                        return emp?.name;
                    }).filter(Boolean).join(', '),
                    icon: <Info />
                });
            }
        }

        // 2. Annual leave exhaustion warnings
        (Array.isArray(employees) ? employees : []).forEach(emp => {
            const remaining = emp.entitlement - emp.used;
            if (remaining > 0 && remaining <= 5) {
                alertList.push({
                    type: 'warning',
                    severity: 'warning',
                    title: `${emp.name} will exhaust annual leave in ${remaining} ${remaining === 1 ? 'day' : 'days'}`,
                    description: `Only ${remaining} day${remaining === 1 ? '' : 's'} remaining of ${emp.entitlement} total`,
                    icon: <Warning />
                });
            }
        });

        // 3. Outsource staff monthly limit check
        const currentMonth = today.format('YYYY-MM');
        const outsourceEmployees = (Array.isArray(employees) ? employees : []).filter(e => e.type === 'Outsource');

        outsourceEmployees.forEach(emp => {
            const monthlyLeaves = leaveRecords.filter(l => {
                if (String(l.employeeId) !== String(emp.id)) return false;
                const leaveMonth = dayjs(l.startDate).format('YYYY-MM');
                return leaveMonth === currentMonth;
            });

            // Assuming max 5 days per month for outsource (adjustable)
            const monthlyLimit = 5;
            if (monthlyLeaves.length >= monthlyLimit) {
                alertList.push({
                    type: 'error',
                    severity: 'error',
                    title: `${emp.name} exceeding monthly limit`,
                    description: `${monthlyLeaves.length} leave records this month (limit: ${monthlyLimit} days)`,
                    icon: <ErrorIcon />
                });
            }
        });

        // 4. High usage warnings (90%+)
        employees.forEach(emp => {
            const usagePercent = (emp.used / emp.entitlement) * 100;
            if (usagePercent >= 90 && usagePercent < 100) {
                alertList.push({
                    type: 'warning',
                    severity: 'warning',
                    title: `${emp.name} at ${Math.round(usagePercent)}% leave usage`,
                    description: `${emp.used}/${emp.entitlement} days used`,
                    icon: <Warning />
                });
            }
        });

        // 5. Upcoming peak absence days
        const dateCounts = {};
        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            let start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            if (!start.isValid() || !end.isValid()) return;
            while (start.isBefore(end) || start.isSame(end)) {
                if (start.isAfter(today) && start.isBefore(nextWeek)) {
                    const d = start.format('YYYY-MM-DD');
                    dateCounts[d] = (dateCounts[d] || 0) + 1;
                }
                start = start.add(1, 'day');
            }
        });

        const peakDays = Object.entries(dateCounts)
            .filter(([_, count]) => count >= 3)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 2);

        peakDays.forEach(([date, count]) => {
            alertList.push({
                type: 'info',
                severity: 'info',
                title: `Peak absence: ${count} people away on ${dayjs(date).format('DD MMM')}`,
                description: 'Consider coverage planning',
                icon: <Info />
            });
        });

        // 6. Critical Coverage Alert (NEW)
        if (employees.length > 0) {
            const coverageRatio = todayLeaves.length / employees.length;
            if (coverageRatio >= 0.3) {
                alertList.push({
                    type: 'error',
                    severity: 'error',
                    title: 'Critical Coverage Alert',
                    description: `${Math.round(coverageRatio * 100)}% of the team is away today. High impact on operations.`,
                    icon: <ErrorIcon />
                });
            }
        }

        console.log("[SmartAlerts] Today's date:", today.format('YYYY-MM-DD'));
        console.log("[SmartAlerts] Active alerts:", alertList);

        return alertList.sort((a, b) => {
            const severityOrder = { error: 0, warning: 1, info: 2 };
            return severityOrder[a.severity] - severityOrder[b.severity];
        }).slice(0, 5);
    }, [employees, leaveRecords, leaveTypes]);

    if (alerts.length === 0) {
        return (
            <Paper sx={{ p: 3, borderRadius: '12px', bgcolor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Info sx={{ color: '#10B981' }} />
                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#059669' }}>
                        Smart Alerts
                    </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                    All systems normal. No alerts at this time.
                </Typography>
            </Paper>
        );
    }

    return (
        <Paper sx={{ p: 3, borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Warning sx={{ color: '#F59E0B' }} />
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Smart Alerts (v2)
                </Typography>
                <Chip
                    label={alerts.length}
                    size="small"
                    sx={{
                        bgcolor: '#FEF3C7',
                        color: '#D97706',
                        fontWeight: 700,
                        ml: 'auto'
                    }}
                />
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {alerts.map((alert, index) => (
                    <Alert
                        key={index}
                        severity={alert.severity}
                        icon={alert.icon}
                        sx={{
                            borderRadius: '8px',
                            '& .MuiAlert-message': { width: '100%' }
                        }}
                    >
                        <AlertTitle sx={{ fontWeight: 700, mb: 0.5 }}>
                            {alert.title}
                        </AlertTitle>
                        {alert.description && (
                            <Typography variant="body2" sx={{ fontSize: '0.85rem' }}>
                                {alert.description}
                            </Typography>
                        )}
                    </Alert>
                ))}
            </Box>
        </Paper>
    );
};

export default SmartAlertsPanel;
