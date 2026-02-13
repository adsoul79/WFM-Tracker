import React, { useMemo } from 'react';
import { Paper, Typography, Box, CircularProgress, Tooltip } from '@mui/material';
import { Balance, DoneAll, InfoOutlined } from '@mui/icons-material';
import { useAIEngine } from '../hooks/useAIEngine';
import { useAppContext } from '../context/AppContext';

const AI_CoverageEquilibrium = () => {
    const { employees, leaveRecords, leaveTypes, getDeductionValue } = useAppContext();
    const { features, riskColors } = useAIEngine();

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

        const currentAvailability = Math.round(((total - awayMagnitude) / total) * 100);

        // ML Adjustment based on Structural Sensitivity (SPOF exposure)
        const spofRisk = features.featB.spofExposure || 0;
        const adjustedValue = Math.max(0, currentAvailability - (spofRisk * 20));

        return {
            value: adjustedValue,
            status: adjustedValue >= 85 ? 'Optimal' : (adjustedValue >= 70 ? 'Stable' : 'Unbalanced'),
            color: adjustedValue >= 85 ? '#16A34A' : (adjustedValue >= 70 ? '#F59E0B' : riskColors.critical)
        };
    }, [employees, leaveRecords, features, riskColors, leaveTypes, getDeductionValue]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Balance sx={{ color: equilibrium.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Coverage Equilibrium
                    </Typography>
                </Box>
                <Tooltip title="ML-adjusted balance between staff availability and structural risk (SPOF exposure). Unbalanced status indicates high resource sensitivity." arrow>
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
                    <Box sx={{ top: 0, left: 0, bottom: 0, right: 0, position: 'absolute', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Typography variant="caption" component="div" color="textSecondary" sx={{ width: '100%', textAlign: 'center', fontWeight: 700, fontSize: '0.65rem' }}>
                            {Math.round(equilibrium.value)}%
                        </Typography>
                    </Box>
                </Box>
                <Box>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: '#1E293B', lineHeight: 1.2 }}>{equilibrium.status}</Typography>
                    <Typography variant="caption" sx={{ color: '#94A3B8' }}>Structural Resilience</Typography>
                </Box>
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <DoneAll sx={{ fontSize: 12, color: equilibrium.color }} /> System balance weighted by role sensitivity.
            </Typography>
        </Paper>
    );
};

export default AI_CoverageEquilibrium;
