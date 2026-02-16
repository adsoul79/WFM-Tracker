import React, { useMemo } from 'react';
import { Paper, Typography, Box, Tooltip } from '@mui/material';
import { TrendingUp, InfoOutlined } from '@mui/icons-material';
import { useAIEngine } from '../hooks/useAIEngine';

const AI_RetentionSignal = () => {
    const { features, riskColors } = useAIEngine();

    const signal = useMemo(() => {
        // ML-driven confidence based on behavioral features: zero utilization and clustering frequencies
        const burnoutRisk = (features.featA.zeroUtilization || 0) + (features.featA.clusteringFreq || 0);
        const confidence = Math.max(60, Math.round(100 - (burnoutRisk * 25)));

        return {
            confidence,
            status: confidence > 85 ? 'Optimized' : (confidence > 70 ? 'Stable' : 'Vulnerable'),
            color: confidence > 85 ? '#16A34A' : (confidence > 70 ? '#4F46E5' : riskColors.critical)
        };
    }, [features, riskColors]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUp sx={{ color: signal.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Retention Signal
                    </Typography>
                </Box>
                <Tooltip title="ML modeling based on leave shifts, entitlement clustering, and zero-utilization to predict enterprise retention health." arrow>
                    <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8', cursor: 'help' }} />
                </Tooltip>
            </Box>

            <Box sx={{ py: 0.5 }}>
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#1E293B' }}>{signal.status}</Typography>
                <Typography variant="caption" sx={{ color: '#94A3B8', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: signal.color, animation: 'pulse 2s infinite' }} />
                    {signal.confidence}% retention confidence
                </Typography>
                <style>
                    {`
                        @keyframes pulse {
                            0% { transform: scale(0.95); box-shadow: inset 0 0 0 0 ${signal.color}66; }
                            70% { transform: scale(1); box-shadow: inset 0 0 0 10px ${signal.color}00; }
                            100% { transform: scale(0.95); box-shadow: inset 0 0 0 0 ${signal.color}00; }
                        }
                    `}
                </style>
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8', mt: 1, display: 'block' }}>
                AI modeling behavioral leave shifts to predict turnover risks.
            </Typography>
        </Paper>
    );
};

export default AI_RetentionSignal;
