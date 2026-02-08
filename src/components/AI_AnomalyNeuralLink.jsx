import React, { useMemo } from 'react';
import { Paper, Typography, Box } from '@mui/material';
import { Hub, Insights } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_AnomalyNeuralLink = () => {
    const { leaveRecords } = useAppContext();

    const linkStatus = useMemo(() => {
        const today = dayjs();
        const suspicious = leaveRecords.filter(l =>
            dayjs(l.startDate).diff(dayjs(l.submissionDate), 'day') < 1
        ).length;

        return {
            anomalies: suspicious,
            status: suspicious > 0 ? 'Review Required' : 'Synchronized',
            color: suspicious > 0 ? '#DC2626' : '#64748B'
        };
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none', bgcolor: linkStatus.anomalies > 0 ? '#FEF2F2' : 'white' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <Hub sx={{ color: linkStatus.color, fontSize: 18 }} />
                <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Anomaly Neural Link
                </Typography>
            </Box>

            <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: linkStatus.color }}>{linkStatus.status}</Typography>
                <Typography variant="h5" sx={{ fontWeight: 900, color: '#1E293B', mb: 0.5 }}>{linkStatus.anomalies}</Typography>
                <Typography variant="caption" sx={{ color: '#94A3B8' }}>Cross-module triggers detected</Typography>
            </Box>

            <Box sx={{ mt: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Insights sx={{ fontSize: 12, color: linkStatus.color }} />
                <Typography variant="caption" sx={{ fontWeight: 600, color: linkStatus.color }}>Continuous integrity scan active.</Typography>
            </Box>
        </Paper>
    );
};

export default AI_AnomalyNeuralLink;
