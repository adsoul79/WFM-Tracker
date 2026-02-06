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

        // 2. Advanced Leave Usage & Burnout Detection
        (Array.isArray(employees) ? employees : []).forEach(emp => {
            const usagePercent = (emp.used / emp.entitlement) * 100;
            const remaining = emp.entitlement - emp.used;
            const joinDate = dayjs(emp.joinDate);
            const daysEmployed = today.diff(joinDate, 'day');

            // 2.a Exhaustion Risk (>75%)
            if (usagePercent >= 75) {
                alertList.push({
                    type: 'warning',
                    severity: usagePercent >= 90 ? 'error' : 'warning',
                    title: `Exhaustion Risk: ${emp.name}`,
                    description: `${Math.round(usagePercent)}% entitlement used (${emp.used}/${emp.entitlement} days). Burnout monitoring recommended.`,
                    icon: usagePercent >= 90 ? <ErrorIcon /> : <Warning />
                });
            }
            // 2.b Leave Neglect (<25% after 90 days)
            else if (daysEmployed > 90 && usagePercent < 25) {
                // Sanity Guard: Ensure employment period calculation is logged correctly
                // Anomalous legacy dates are handled by the AppContext Data Repair layer
                alertList.push({
                    type: 'info',
                    severity: 'info',
                    title: `Leave Neglect: ${emp.name}`,
                    description: `Low utilization (${Math.round(usagePercent)}%) after ${daysEmployed} days. Encourage wellness break.`,
                    icon: <Info />
                });
            }
            // 2.c Low Balance Caution (Standard)
            else if (remaining > 0 && remaining <= 5) {
                alertList.push({
                    type: 'warning',
                    severity: 'warning',
                    title: `Low Balance: ${emp.name}`,
                    description: `Only ${remaining} days remaining for this cycle.`,
                    icon: <Warning />
                });
            }
        });

        // 3. Governance Audit: SLA & Policy (NEW)
        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            const submissionDate = l.submissionDate ? dayjs(l.submissionDate) : null;
            const startDate = dayjs(l.startDate);

            // 3.a SLA Violation: Pending > 48h
            if (l.status === 'Pending' && submissionDate) {
                const hoursPending = today.diff(submissionDate, 'hour');
                if (hoursPending > 48) {
                    alertList.push({
                        type: 'error',
                        severity: 'error',
                        title: 'SLA Violation detected',
                        description: `Leave for ${employees.find(e => String(e.id) === String(l.employeeId))?.name} pending for ${hoursPending}h (Limit: 48h).`,
                        icon: <ErrorIcon />
                    });
                }
            }

            // 3.b Policy Exception: Late Submission (<7 days notice)
            if (submissionDate && l.status === 'Approved') {
                const noticeDays = startDate.diff(submissionDate, 'day');
                if (noticeDays < 7 && startDate.isAfter(today)) {
                    alertList.push({
                        type: 'warning',
                        severity: 'warning',
                        title: 'Notice Period Exception',
                        description: `Leave for ${employees.find(e => String(e.id) === String(l.employeeId))?.name} approved with only ${noticeDays} days notice.`,
                        icon: <Warning />
                    });
                }
            }
        });

        // 4. Outsource staff monthly limit check
        const currentMonth = today.format('YYYY-MM');
        const outsourceEmployees = (Array.isArray(employees) ? employees : []).filter(e => e.type === 'Outsource');

        outsourceEmployees.forEach(emp => {
            const monthlyLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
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
                    title: `Quota Alert: ${emp.name}`,
                    description: `Exceeded monthly outsource limit: ${monthlyLeaves.length}/${monthlyLimit} occurrences.`,
                    icon: <ErrorIcon />
                });
            }
        });

        // 5. Peak Absence Forecast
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
            .slice(0, 1);

        peakDays.forEach(([date, count]) => {
            alertList.push({
                type: 'info',
                severity: 'info',
                title: `Capacity Alert: Peak Absence`,
                description: `${count} staff members away on ${dayjs(date).format('DD MMM')}. Coverage monitoring active.`,
                icon: <Info />
            });
        });

        // 6. Critical Coverage Alert
        if (employees.length > 0) {
            const coverageRatio = todayLeaves.length / employees.length;
            if (coverageRatio >= 0.3) {
                alertList.push({
                    type: 'error',
                    severity: 'error',
                    title: 'CRITICAL: Capacity Breach',
                    description: `${Math.round(coverageRatio * 100)}% of total team capacity is offline today. Ops impact high.`,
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
