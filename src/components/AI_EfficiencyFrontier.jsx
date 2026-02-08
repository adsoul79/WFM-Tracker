import React, { useMemo } from 'react';
import { Paper, Typography, Box, Tooltip } from '@mui/material';
import { DataExploration, BlurOn, InfoOutlined } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const AI_EfficiencyFrontier = () => {
    const { employees, leaveRecords } = useAppContext();

    const efficiency = useMemo(() => {
        const totalLeaves = leaveRecords.length;
        const workforceHealth = employees.filter(e => e.status === 'Active').length / (employees.length || 1);
        const score = Math.round((workforceHealth * 80) + (Math.min(totalLeaves, 20)));

        return {
            score: Math.min(score, 100),
            color: '#1E293B'
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 2, borderRadius: '12px', height: '100%', border: '1px solid #F1F5F9', boxShadow: 'none' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <BlurOn sx={{ color: efficiency.color, fontSize: 18 }} />
                    <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        Efficiency Frontier
                    </Typography>
                </Box>
                <Tooltip title="Identifies the operational density of the workforce. Higher density suggests higher productivity but increased pressure." arrow>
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
                            bgcolor: i < (efficiency.score / 4) ? efficiency.color : '#F1F5F9'
                        }}
                    />
                ))}
            </Box>

            <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                Operational Density: <span style={{ fontWeight: 700, color: '#1E293B' }}>{efficiency.score}%</span>
            </Typography>
            <Typography variant="caption" sx={{ color: '#94A3B8', display: 'block' }}>
                Optimizing leave throughput vs output.
            </Typography>
        </Paper>
    );
};

export default AI_EfficiencyFrontier;
