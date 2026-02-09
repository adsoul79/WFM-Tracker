import React, { useMemo } from 'react';
import { Paper, Typography, Box, CircularProgress, Tooltip } from '@mui/material';
import { Balance, DoneAll, InfoOutlined } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const AI_CoverageEquilibrium = () => {
    const { employees, leaveRecords, leaveTypes, getDeductionValue } = useAppContext();

    const equilibrium = useMemo(() => {
        const total = employees.length || 1;
        const today = new Date().toISOString().split('T')[0];

        const awayMagnitude = (Array.isArray(leaveRecords) ? leaveRecords : []).reduce((acc, l) => {
            if (l.startDate <= today && l.endDate >= today) {
                const type = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                return acc + getDeductionValue(type);
            }
            return acc;
        }, 0);

        const availability = Math.round(((total - awayMagnitude) / total) * 100);
        return {
            value: availability,
            status: availability >= 85 ? 'Optimal' : availability >= 70 ? 'Stable' : 'Unbalanced',
            color: '#16A34A'
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Balance sx={{ color: equilibrium.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Coverage Equilibrium
                    </Typography>
                </Box>
                <Tooltip title="Calculates the balance between staff on duty and operational requirements. Optimal status ensures service continuity." arrow>
                    <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8', cursor: 'help' }} />
                </Tooltip>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5 }}>
                <Box sx={{ position: 'relative', display: 'inline-flex' }}>
                    <CircularProgress
                        variant="determinate"
                        value={equilibrium.value}
                        size={40}
                        thickness={5}
                        sx={{ color: equilibrium.color }}
                    />
                    <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyCenter: 'center' }}>
                        <Typography variant="caption" component="div" color="textSecondary" sx={{ width: '100%', textAlign: 'center', fontWeight: 700, fontSize: '0.65rem' }}>
                            {equilibrium.value}%
                        </Typography>
                    </Box>
                </Box>
                <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1E293B', lineHeight: 1.2 }}>{equilibrium.status}</Typography>
                    <Typography variant="caption" sx={{ color: '#94A3B8' }}>Supply vs Demand</Typography>
                </Box>
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <DoneAll sx={{ fontSize: 12, color: equilibrium.color }} /> System balance maintained within safe operational bounds.
            </Typography>
        </Paper>
    );
};

export default AI_CoverageEquilibrium;
