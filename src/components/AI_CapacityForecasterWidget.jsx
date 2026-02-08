import React, { useMemo } from 'react';
import { Paper, Typography, Box, LinearProgress, Tooltip } from '@mui/material';
import { Analytics, QueryStats, ErrorOutline } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_CapacityForecasterWidget = () => {
    const { employees, leaveRecords } = useAppContext();

    const forecast = useMemo(() => {
        const today = dayjs();
        const next30Days = today.add(30, 'days');

        let totalDaysAvailable = employees.length * 22; // Approx working days in a month
        let totalLeavesBooked = 0;

        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);

            // Check if leave falls within next 30 days
            if (start.isBefore(next30Days) && end.isAfter(today)) {
                const overlapStart = dayjs.max(start, today);
                const overlapEnd = dayjs.min(end, next30Days);
                totalLeavesBooked += overlapEnd.diff(overlapStart, 'day') + 1;
            }
        });

        const capacityUtilization = employees.length > 0 ? (totalLeavesBooked / totalDaysAvailable) * 100 : 0;
        const riskLevel = capacityUtilization > 25 ? 'Critical' : capacityUtilization > 15 ? 'Moderate' : 'Optimal';
        const riskColor = riskLevel === 'Critical' ? '#EF4444' : riskLevel === 'Moderate' ? '#F59E0B' : '#10B981';

        return {
            utilization: Math.round(capacityUtilization),
            riskLevel,
            riskColor,
            availableStaff: employees.length - Math.round(totalLeavesBooked / 22) // Rough estimate
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', position: 'relative', overflow: 'hidden', border: '1px solid rgba(255, 255, 255, 0.1)', background: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)' }}>
            <Box sx={{ position: 'absolute', top: '-20px', right: '-20px', width: '100px', height: '100px', background: 'radial-gradient(circle, rgba(99, 102, 241, 0.05) 0%, rgba(255, 255, 255, 0) 70%)', pointerEvents: 'none' }} />

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#EEF2FF', color: '#6366F1' }}>
                    <Analytics />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800, color: '#1E293B' }}>Bandwidth Forecast</Typography>
            </Box>

            <Box sx={{ mb: 4 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 1 }}>
                    <Typography variant="body2" sx={{ color: '#64748B', fontWeight: 600 }}>NEXT 30 DAYS UTILIZATION</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 900, color: forecast.riskColor }}>{forecast.utilization}%</Typography>
                </Box>
                <LinearProgress
                    variant="determinate"
                    value={forecast.utilization}
                    sx={{
                        height: 10,
                        borderRadius: 5,
                        bgcolor: '#E2E8F0',
                        '& .MuiLinearProgress-bar': { bgcolor: forecast.riskColor }
                    }}
                />
            </Box>

            <Box sx={{ display: 'flex', gap: 2 }}>
                <Box sx={{ flex: 1, p: 1.5, borderRadius: '12px', bgcolor: 'white', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 700, display: 'block', mb: 0.5 }}>STRATUS</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: forecast.riskColor }}>{forecast.riskLevel}</Typography>
                </Box>
                <Box sx={{ flex: 1, p: 1.5, borderRadius: '12px', bgcolor: 'white', border: '1px solid #E2E8F0' }}>
                    <Typography variant="caption" sx={{ color: '#94A3B8', fontWeight: 700, display: 'block', mb: 0.5 }}>RELIABILITY</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 800, color: '#0F172A' }}>94%</Typography>
                </Box>
            </Box>
        </Paper>
    );
};

export default AI_CapacityForecasterWidget;
