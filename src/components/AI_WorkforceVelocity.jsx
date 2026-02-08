import React, { useMemo } from 'react';
import { Paper, Typography, Box, LinearProgress, Tooltip } from '@mui/material';
import { Speed, SouthEast, InfoOutlined } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_WorkforceVelocity = () => {
    const { leaveRecords } = useAppContext();

    const velocity = useMemo(() => {
        const today = dayjs();
        const recent = leaveRecords.filter(l => dayjs(l.submissionDate).isAfter(today.subtract(7, 'day'))).length;
        const previous = leaveRecords.filter(l =>
            dayjs(l.submissionDate).isAfter(today.subtract(14, 'day')) &&
            dayjs(l.submissionDate).isBefore(today.subtract(7, 'day'))
        ).length;

        const score = previous > 0 ? Math.round((recent / previous) * 100) : recent * 20;
        return {
            score: Math.min(score, 100),
            trend: recent >= previous ? 'Accelerating' : 'Decelerating',
            color: '#4F46E5'
        };
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Speed sx={{ color: velocity.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Workforce Velocity
                    </Typography>
                </Box>
                <Tooltip title="Measures the frequency of leave submissions. High velocity indicates a rapid increase in bookings within the last 7 days." arrow>
                    <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8', cursor: 'help' }} />
                </Tooltip>
            </Box>

            <Box sx={{ mb: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 0.5 }}>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: '#1E293B' }}>{velocity.score}%</Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: velocity.trend === 'Accelerating' ? '#16A34A' : '#64748B' }}>
                        {velocity.trend}
                    </Typography>
                </Box>
                <LinearProgress
                    variant="determinate"
                    value={velocity.score}
                    sx={{
                        height: 4,
                        borderRadius: 2,
                        bgcolor: '#F1F5F9',
                        '& .MuiLinearProgress-bar': { bgcolor: velocity.color }
                    }}
                />
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <SouthEast sx={{ fontSize: 12 }} /> AI detected a {velocity.trend.toLowerCase()} shift in leave submission frequency.
            </Typography>
        </Paper>
    );
};

export default AI_WorkforceVelocity;
