import React, { useMemo } from 'react';
import { Box, Paper, Typography, Chip, Tooltip } from '@mui/material';
import { TrendingUp, WarningAmber, CalendarMonth, Shield } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const ExecutiveKPIStrip = () => {
    const { employees, leaveRecords, utilizationGovernance, anomalies } = useAppContext();

    const stats = useMemo(() => {
        // 1. Avg Utilization
        const totalUsed = employees.reduce((sum, e) => sum + (e.used || 0), 0);
        const totalEnt = employees.reduce((sum, e) => sum + (e.entitlement || 30), 0);
        const avgUtil = totalEnt > 0 ? Math.round((totalUsed / totalEnt) * 100) : 0;

        // 2. Risk Count
        const riskCount = employees.filter(e => {
            const gov = utilizationGovernance.find(g => String(g.employeeId) === String(e.id));
            return gov?.status === 'risk' || gov?.status === 'high';
        }).length + anomalies.length;

        // 3. Longest Inactivity
        let maxInactivity = 0;
        const today = dayjs();
        employees.forEach(emp => {
            const empLeaves = leaveRecords.filter(l => String(l.employeeId) === String(emp.id));
            if (empLeaves.length === 0) {
                const joinDays = today.diff(dayjs(emp.joinDate || '2026-01-01'), 'day');
                maxInactivity = Math.max(maxInactivity, joinDays);
            } else {
                const latestEnd = dayjs.max(empLeaves.map(l => dayjs(l.endDate)));
                const gap = today.diff(latestEnd, 'day');
                maxInactivity = Math.max(maxInactivity, Math.max(0, gap));
            }
        });

        // 4. 30-Day Outlook
        const next30Days = [...Array(30)].map((_, i) => today.add(i, 'day'));
        let maxDailyAway = 0;
        next30Days.forEach(date => {
            const away = leaveRecords.filter(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return date.isSameOrAfter(start, 'day') && date.isSameOrBefore(end, 'day');
            }).length;
            maxDailyAway = Math.max(maxDailyAway, away);
        });

        const awayPercent = (maxDailyAway / (employees.length || 1)) * 100;
        let outlook = { label: 'Safe', color: '#16A34A' };
        if (awayPercent > 30) outlook = { label: 'Risk', color: '#DC2626' };
        else if (awayPercent > 15) outlook = { label: 'Watch', color: '#F59E0B' };

        return { avgUtil, riskCount, maxInactivity, outlook };
    }, [employees, leaveRecords, utilizationGovernance, anomalies]);

    return (
        <Box sx={{ display: 'flex', gap: 2, mb: 4, mt: 1, flexWrap: 'wrap' }}>
            <Paper sx={{ flex: 1, p: 2, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#EEF2FF', color: '#4F46E5' }}><TrendingUp /></Box>
                <Box>
                    <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 700 }}>Avg Utilization</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900 }}>{stats.avgUtil}%</Typography>
                </Box>
            </Paper>

            <Paper sx={{ flex: 1, p: 2, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#FEF2F2', color: '#DC2626' }}><WarningAmber /></Box>
                <Box>
                    <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 700 }}>Risk Exposure</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900, color: stats.riskCount > 0 ? '#DC2626' : 'inherit' }}>{stats.riskCount} Factors</Typography>
                </Box>
            </Paper>

            <Paper sx={{ flex: 1, p: 2, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#FFFBEB', color: '#F59E0B' }}><CalendarMonth /></Box>
                <Box>
                    <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 700 }}>Max Inactivity</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 900 }}>{stats.maxInactivity} Days</Typography>
                </Box>
            </Paper>

            <Paper sx={{ flex: 1.2, p: 2, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#ECFDF5', color: '#16A34A' }}><Shield /></Box>
                    <Box>
                        <Typography variant="caption" sx={{ color: '#64748B', display: 'block', fontWeight: 700 }}>30-Day Outlook</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 900 }}>Continuity Plan</Typography>
                    </Box>
                </Box>
                <Chip label={stats.outlook.label} sx={{ bgcolor: stats.outlook.color, color: 'white', fontWeight: 900, fontSize: '0.7rem', height: 24 }} />
            </Paper>
        </Box>
    );
};

export default ExecutiveKPIStrip;
