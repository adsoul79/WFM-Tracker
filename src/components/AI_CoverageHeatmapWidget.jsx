import React, { useMemo } from 'react';
import { Paper, Typography, Box, Grid, Tooltip } from '@mui/material';
import { TouchedApp, GridView, InfoOutlined } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_CoverageHeatmapWidget = () => {
    const { leaveRecords, employees, isHoliday } = useAppContext();

    const heatmap = useMemo(() => {
        const days = [];
        const today = dayjs();
        const totalStaff = employees.length;

        for (let i = 0; i < 14; i++) {
            const date = today.add(i, 'day');
            const dStr = date.format('YYYY-MM-DD');
            const isWeekend = date.day() === 0 || date.day() === 6;

            const awayCount = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return date.isSameOrAfter(start, 'day') && date.isSameOrBefore(end, 'day');
            }).length;

            const coverageRatio = totalStaff > 0 ? (awayCount / totalStaff) : 0;
            let intensity = 'low';
            if (coverageRatio >= 0.3) intensity = 'high';
            else if (coverageRatio >= 0.15) intensity = 'medium';

            days.push({
                date: dStr,
                label: date.format('D'),
                dayName: date.format('ddd'),
                coverageRatio,
                awayCount,
                intensity,
                isSpecial: isWeekend || isHoliday(date)
            });
        }
        return days;
    }, [leaveRecords, employees, isHoliday]);

    const getIntensityColor = (day) => {
        if (day.isSpecial) return '#F1F5F9';
        if (day.intensity === 'high') return '#EF4444';
        if (day.intensity === 'medium') return '#F59E0B';
        return '#10B981';
    };

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', border: '1px solid rgba(0, 0, 0, 0.05)', background: '#FFFFFF' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#F0F9FF', color: '#0EA5E9' }}>
                    <GridView />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>Coverage Heatmap</Typography>
            </Box>

            <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 700, mb: 1, display: 'block' }}>14-DAY FORECAST DENSITY</Typography>

            <Grid container spacing={1} sx={{ mb: 2 }}>
                {heatmap.map((day, idx) => (
                    <Grid item xs={1.7} key={idx}>
                        <Tooltip title={`${day.date}: ${day.awayCount} away (${Math.round(day.coverageRatio * 100)}%)`}>
                            <Box sx={{
                                height: 32,
                                borderRadius: '6px',
                                bgcolor: getIntensityColor(day),
                                border: day.intensity === 'high' ? '2px solid #B91C1C' : 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'help'
                            }}>
                                <Typography sx={{ fontSize: '0.65rem', fontWeight: 800, color: day.isSpecial ? '#94A3B8' : 'white' }}>
                                    {day.label}
                                </Typography>
                            </Box>
                        </Tooltip>
                    </Grid>
                ))}
            </Grid>

            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: '#EF4444' }} />
                        <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748B' }}>CRITICAL</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: '#10B981' }} />
                        <Typography sx={{ fontSize: '0.6rem', fontWeight: 700, color: '#64748B' }}>STABLE</Typography>
                    </Box>
                </Box>
                <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8' }} />
            </Box>
        </Paper>
    );
};

export default AI_CoverageHeatmapWidget;
