import React, { useMemo } from 'react';
import { Paper, Typography, Box, Tooltip } from '@mui/material';
import { Insights, InfoOutlined } from '@mui/icons-material';
import { useAIEngine } from '../hooks/useAIEngine';

const AI_EfficiencyFrontier = () => {
    const { features, riskColors } = useAIEngine();

    const efficiency = useMemo(() => {
        // Use Operational Indicators (Feature Set C) to model density
        const operationalRisk = features.featC.peakAbsence || 0;
        const burnRate = features.featC.burnRateAccel || 0;

        // Efficiency score: balance between throughput and risk
        const score = Math.round(100 - (operationalRisk * 40) - (burnRate * 30));

        return {
            score: Math.max(0, Math.min(score, 100)),
            color: score < 40 ? riskColors.critical : (score < 70 ? riskColors.high : '#1E293B')
        };
    }, [features, riskColors]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Insights sx={{ color: '#7C3AED', fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Efficiency Frontier
                    </Typography>
                </Box>
                <Tooltip title="Identifies operational density and workforce throughput. ML analysis balances leave burnout against organizational velocity." arrow>
                    <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8', cursor: 'help' }} />
                </Tooltip>
            </Box>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mb: 1.5 }}>
                {[...Array(24)].map((_, i) => (
                    <Box
                        key={i}
                        sx={{
                            width: 8,
                            height: 8,
                            borderRadius: '2px',
                            bgcolor: i < (efficiency.score / 4) ? (i > 18 ? '#16A34A' : efficiency.color) : '#F1F5F9'
                        }}
                    />
                ))}
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                Operational Density: <span style={{ fontWeight: 700, color: '#1E293B' }}>{efficiency.score}%</span>
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block' }}>
                Throughput optimization active.
            </Typography>
        </Paper>
    );
};

export default AI_EfficiencyFrontier;
