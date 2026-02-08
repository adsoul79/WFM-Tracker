import React, { useMemo } from 'react';
import { Paper, Typography, Box, Badge } from '@mui/material';
import { NotificationsActive, PriorityHigh } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_SmartAlertsModule = () => {
    const { leaveRecords } = useAppContext();

    const alerts = useMemo(() => {
        const today = dayjs();
        const detectedAlerts = [];

        // 1. SLA Breach: Pending > 48h
        const slaBreaches = leaveRecords.filter(l =>
            l.status === 'Pending' && l.submissionDate && today.diff(dayjs(l.submissionDate), 'hour') > 48
        ).length;
        if (slaBreaches > 0) detectedAlerts.push({ type: 'SLA', message: `${slaBreaches} Approval Delays`, severity: 'error' });

        // 2. Bridge Risk: Mon/Fri Sick Leave
        const bridges = leaveRecords.filter(l => {
            if (l.type !== 'Sick') return false;
            const startDay = dayjs(l.startDate).day(); // 1=Mon, 5=Fri
            return startDay === 1 || startDay === 5;
        }).length;
        if (bridges > 2) detectedAlerts.push({ type: 'Bridge', message: `Sick Leave Clustering`, severity: 'warning' });

        // 3. Velocity: Mass Booking (>5 in 24h)
        const recentSubmissions = leaveRecords.filter(l =>
            dayjs(l.submissionDate).isAfter(today.subtract(24, 'hour'))
        ).length;
        if (recentSubmissions >= 5) detectedAlerts.push({ type: 'Velocity', message: `Mass Booking Event`, severity: 'warning' });

        return detectedAlerts;
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', position: 'relative', overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Badge badgeContent={alerts.length} color="error" overlap="circular">
                    <NotificationsActive sx={{ color: alerts.length > 0 ? '#EF4444' : '#64748B' }} />
                </Badge>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Smart Alerts AI</Typography>
            </Box>

            {alerts.length > 0 ? (
                <Box>
                    {alerts.map((alert, idx) => (
                        <Box key={idx} sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            mb: 1,
                            p: 1,
                            borderRadius: '8px',
                            bgcolor: alert.severity === 'error' ? '#FEF2F2' : '#FFFBEB',
                            color: alert.severity === 'error' ? '#991B1B' : '#92400E'
                        }}>
                            <PriorityHigh sx={{ fontSize: 16 }} />
                            <Typography variant="caption" sx={{ fontWeight: 700 }}>{alert.message}</Typography>
                        </Box>
                    ))}
                </Box>
            ) : (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ color: '#64748B', fontStyle: 'italic' }}>System monitoring: All clear.</Typography>
                </Box>
            )}
        </Paper>
    );
};

export default AI_SmartAlertsModule;
