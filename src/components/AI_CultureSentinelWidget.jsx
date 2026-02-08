import React, { useMemo } from 'react';
import { Paper, Typography, Box, Avatar, Tooltip } from '@mui/material';
import { Favorite, Psychology, TrendingDown } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_CultureSentinelWidget = () => {
    const { employees, leaveRecords } = useAppContext();

    const cultureStats = useMemo(() => {
        // Mocking culture trends based on real leave patterns
        const totalEmployees = employees.length;
        const burntOutCount = employees.filter(e => (e.used / e.entitlement) > 0.8).length;
        const healthyRatio = totalEmployees > 0 ? Math.round(((totalEmployees - burntOutCount) / totalEmployees) * 100) : 100;

        return {
            wellnessScore: healthyRatio,
            riskCount: burntOutCount,
            trend: healthyRatio > 80 ? 'Improving' : 'Declining',
            statusColor: healthyRatio > 80 ? '#10B981' : healthyRatio > 60 ? '#F59E0B' : '#EF4444'
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', position: 'relative', overflow: 'hidden', bgcolor: '#FFFFFF', border: '1px solid #F1F5F9', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
            <Box sx={{ position: 'absolute', bottom: -10, right: -10, width: '80px', height: '80px', background: 'radial-gradient(circle, rgba(16, 185, 129, 0.05) 0%, rgba(255, 255, 255, 0) 70%)', pointerEvents: 'none' }} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#F0FDF4', color: '#10B981' }}>
                    <Psychology />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#1E293B' }}>Culture Sentinel</Typography>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1.5 }}>
                <Typography variant="h3" sx={{ fontWeight: 900, color: cultureStats.statusColor }}>{cultureStats.wellnessScore}<small style={{ fontSize: '1.2rem', color: '#94A3B8' }}>/100</small></Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B' }}>WELLNESS INDEX</Typography>
            </Box>

            <Typography variant="body2" sx={{ color: '#475569', mb: 3, lineHeight: 1.5 }}>
                {cultureStats.riskCount > 0
                    ? `Detected ${cultureStats.riskCount} employees with limited cooldown. Burnout risk is ${cultureStats.wellnessScore < 70 ? 'High' : 'Moderate'}.`
                    : 'Team resilience is high. Effective leave rotation detected across all departments.'}
            </Typography>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Avatar sx={{ width: 24, height: 24, bgcolor: cultureStats.statusColor, fontSize: '0.75rem' }}>
                    <Favorite sx={{ fontSize: '0.8rem' }} />
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 700, color: cultureStats.statusColor }}>
                    {cultureStats.trend} <span style={{ fontWeight: 400, color: '#94A3B8' }}>Resilience Level</span>
                </Typography>
            </Box>
        </Paper>
    );
};

export default AI_CultureSentinelWidget;
