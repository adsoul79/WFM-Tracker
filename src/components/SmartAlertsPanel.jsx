import React, { useMemo } from 'react';
import { Paper, Typography, Box, Chip, Alert, AlertTitle } from '@mui/material';
import { Warning, Info, Error as ErrorIcon } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const SmartAlertsPanel = () => {
    const { employees, leaveRecords, leaveTypes, isHoliday } = useAppContext();

    const alerts = useMemo(() => {
        const alertList = [];
        const today = dayjs();
        const tomorrow = today.add(1, 'day');
        const nextWeek = today.add(7, 'days');

        // 0. (REMOVED) Away Today headcounts - Already in KPI cards
        // Data needed for 3.c Coverage analysis
        const todayLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            return today.isSameOrAfter(start, 'day') && today.isSameOrBefore(end, 'day');
        });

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
                    severity: 'error', // Elevated to error for shift impact
                    title: `Critical Shift Impact Tomorrow`,
                    description: `${shiftTeamLeaves.length} Shift staff away. Ensure handover procedures are completed.`,
                    icon: <Warning />
                });
            } else {
                alertList.push({
                    type: 'info',
                    severity: 'info',
                    title: `Tomorrow: Workforce Adjustment`,
                    description: `${tomorrowLeaves.length} ${tomorrowLeaves.length === 1 ? 'person' : 'people'} starting/continuing leave. Check mailbox delegations.`,
                    icon: <Info />
                });
            }
        }

        // 1.b Bridge Leave Detection (v3 Smartness)
        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            if (l.status !== 'Approved') return;
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);

            // We only care about future/current bridge detection
            if (start.isBefore(today, 'day')) return;

            const dayBeforeStart = start.subtract(1, 'day');
            const dayAfterEnd = end.add(1, 'day');

            const isBridge = (dayBeforeStart.day() === 0 || dayBeforeStart.day() === 6 || isHoliday(dayBeforeStart)) ||
                (dayAfterEnd.day() === 0 || dayAfterEnd.day() === 6 || isHoliday(dayAfterEnd));

            if (isBridge && start.isBefore(today.add(14, 'days'))) {
                const emp = employees.find(e => String(e.id) === String(l.employeeId));
                alertList.push({
                    type: 'info',
                    severity: 'info',
                    title: `Strategy: Bridge Pattern [${emp?.name}]`,
                    description: `Leave adjacent to holidays/weekends. High fatigue mitigation detected.`,
                    icon: <Info />
                });
            }
        });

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
                    title: `Well-being: Exhaustion Risk`,
                    description: `${emp.name} is at ${Math.round(usagePercent)}% utilization. High impact on mental bandwidth.`,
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
                    title: `Well-being: Persistence Risk`,
                    description: `${emp.name} has low utilization. Risk of delayed burnout. Recommend mandatory break.`,
                    icon: <Info />
                });
            }
        });

        // 3. Governance Audit: SLA & Policy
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
                        title: 'Governance: SLA Violation',
                        description: `Approval pending for ${employees.find(e => String(e.id) === String(l.employeeId))?.name} > 48h. Action required.`,
                        icon: <ErrorIcon />
                    });
                }
            }
        });

        // 3.c (NEW v3) Role Coverage Vulnerability (SLA)
        const roles = [...new Set(employees.map(e => e.role).filter(Boolean))];
        roles.forEach(role => {
            const roleEmployees = employees.filter(e => e.role === role);
            const roleAwayCount = todayLeaves.filter(l => {
                const emp = employees.find(e => String(e.id) === String(l.employeeId));
                return emp?.role === role;
            }).length;

            if (roleAwayCount > 0 && roleAwayCount === roleEmployees.length) {
                alertList.push({
                    type: 'error',
                    severity: 'error',
                    title: `CRITICAL: ${role} Coverage Zero`,
                    description: `All staff in '${role}' role are away. High operational risk for ${role}-specific tasks.`,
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
                title: `Risk: Anticipated Capacity Drop`,
                description: `Ops Capacity will drop by ${Math.round((count / employees.length) * 100)}% on ${dayjs(date).format('DD MMM')}. Plan ahead.`,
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
                    description: `${Math.round(coverageRatio * 100)}% of bandwidth offline. Defer non-critical projects.`,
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
