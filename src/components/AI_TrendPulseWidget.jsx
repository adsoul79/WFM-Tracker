import React, { useMemo } from 'react';
import { Paper, Typography, Box, Chip } from '@mui/material';
import { Whatshot, TrendingUp, Speed } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_TrendPulseWidget = () => {
    const { leaveRecords } = useAppContext();

    const trends = useMemo(() => {
        const today = dayjs();
        const last7Days = today.subtract(7, 'days');
        const previous7Days = last7Days.subtract(7, 'days');

        const recentLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => dayjs(l.submissionDate).isAfter(last7Days));
        const previousLeaves = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => dayjs(l.submissionDate).isAfter(previous7Days) && dayjs(l.submissionDate).isBefore(last7Days));

        const submissionVelocity = previousLeaves.length > 0 
            ? Math.round(((recentLeaves.length - previousLeaves.length) / previousLeaves.length) * 100) 
            : recentLeaves.length * 100;

        const sicknessSpike = recentLeaves.filter(l => l.type === 'Sick').length > 3;

        return {
            velocity: submissionVelocity,
            isVelocityPositive: submissionVelocity >= 0,
            hasSpike: sicknessSpike,
            count: recentLeaves.length
        };
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', position: 'relative', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)', background: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(10px)' }}>
            <Box sx={{ position: 'absolute', top: 0, right: 0, width: '120px', height: '120px', background: 'radial-gradient(circle, rgba(239, 68, 68, 0.1) 0%, rgba(255, 255, 255, 0) 70%)', pointerEvents: 'none' }} />
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#FEF2F2', color: '#EF4444' }}>
                    <Whatshot />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#1E293B' }}>Trend Pulse</Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 0.5, color: '#0F172A' }}>
                    {trends.count} <small style={{ fontSize: '1rem', fontWeight: 600, color: '#64748B' }}>new requests</small>
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUp sx={{ fontSize: 18, color: trends.isVelocityPositive ? '#10B981' : '#F59E0B' }} />
                    <Typography variant="body2" sx={{ fontWeight: 700, color: trends.isVelocityPositive ? '#059669' : '#D97706' }}>
                        {trends.velocity}% velocity <span style={{ fontWeight: 400, color: '#94A3B8' }}>vs last week</span>
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {trends.hasSpike && (
                    <Chip 
                        icon={<Speed sx={{ fontSize: '1rem !important' }} />} 
                        label="Sickness Spike Detected" 
                        size="small" 
                        sx={{ bgcolor: '#FEF2F2', color: '#B91C1C', fontWeight: 700, border: '1px solid #FECACA' }} 
                    />
                )}
                {!trends.hasSpike && (
                    <Chip 
                        label="Submission flow stable" 
                        size="small" 
                        sx={{ bgcolor: '#F0FDF4', color: '#166534', fontWeight: 600, width: 'fit-content' }} 
                    />
                )}
            </Box>
        </Paper>
    );
};

export default AI_TrendPulseWidget;
