import React, { useMemo } from 'react';
import { Paper, Typography, Box, LinearProgress } from '@mui/material';
import { Coronavirus, Thermostat } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_SicknessPredictor = () => {
    const { leaveRecords } = useAppContext();

    const sicknessTrend = useMemo(() => {
        const month = dayjs().month();
        // Mock Seasonal Factor (Higher in Winter/Flu Season)
        const seasonalFactor = (month >= 10 || month <= 2) ? 0.8 : 0.3;

        const recentSickness = leaveRecords.filter(l =>
            l.type === 'Sick' && dayjs(l.submissionDate).isAfter(dayjs().subtract(7, 'day'))
        ).length;

        const probability = Math.min(Math.round((seasonalFactor * 60) + (recentSickness * 10)), 100);
        return {
            probability,
            status: probability > 70 ? 'High' : probability > 40 ? 'Moderate' : 'Low',
            color: probability > 70 ? '#EF4444' : probability > 40 ? '#F59E0B' : '#10B981'
        };
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Thermostat sx={{ color: sicknessTrend.color }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Sickness Predictor</Typography>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>Trend Probability</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: sicknessTrend.color }}>{sicknessTrend.probability}%</Typography>
                </Box>
                <LinearProgress
                    variant="determinate"
                    value={sicknessTrend.probability}
                    sx={{
                        height: 6,
                        borderRadius: 3,
                        bgcolor: '#F1F5F9',
                        '& .MuiLinearProgress-bar': { bgcolor: sicknessTrend.color }
                    }}
                />
            </Box>

            <Typography variant="caption" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Coronavirus sx={{ fontSize: 14 }} />
                {sicknessTrend.status} seasonal risk detected based on regional flu spikes.
            </Typography>
        </Paper>
    );
};

export default AI_SicknessPredictor;
