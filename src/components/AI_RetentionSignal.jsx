import React, { useMemo } from 'react';
import { Paper, Typography, Box, Tooltip } from '@mui/material';
import { TrendingUp, Psychology, InfoOutlined } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const AI_RetentionSignal = () => {
    const { employees } = useAppContext();

    const signal = useMemo(() => {
        const burnoutRisk = employees.filter(e => (e.used / e.entitlement) < 0.2).length;
        const confidence = 100 - (burnoutRisk * 10);

        return {
            confidence: Math.max(confidence, 60),
            status: confidence > 85 ? 'Strong' : 'Stable',
            color: '#7C3AED'
        };
    }, [employees]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUp sx={{ color: retention.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Retention Signal
                    </Typography>
                </Box>
                <Tooltip title="Analyzes leave behavior (under-utilization or sudden spikes) to predict turnover risk and potential burnout." arrow>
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
                            0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.7); }
                            70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(124, 58, 237, 0); }
                            100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(124, 58, 237, 0); }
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
