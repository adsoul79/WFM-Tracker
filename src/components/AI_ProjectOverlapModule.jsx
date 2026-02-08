import React, { useMemo } from 'react';
import { Paper, Typography, Box, Chip } from '@mui/material';
import { AssignmentLate, Timeline } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_ProjectOverlapModule = () => {
    const { leaveRecords } = useAppContext();

    // Mock Project Milestones
    const milestones = [
        { name: 'Q1 Review', date: dayjs().add(5, 'day'), critical: true },
        { name: 'Core Engine Update', date: dayjs().add(12, 'day'), critical: true },
        { name: 'Client Demo', date: dayjs().add(18, 'day'), critical: false }
    ];

    const risks = useMemo(() => {
        return milestones.filter(m => {
            const date = m.date;
            const overlaps = leaveRecords.filter(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return date.isSameOrAfter(start, 'day') && date.isSameOrBefore(end, 'day');
            });
            return overlaps.length > 2; // Flag if more than 2 people are away during milestone
        });
    }, [leaveRecords]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <AssignmentLate sx={{ color: '#6366F1' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Project Overlap AI</Typography>
            </Box>

            {risks.length > 0 ? (
                <Box>
                    <Typography variant="body2" color="textSecondary" sx={{ mb: 1.5 }}>
                        Detected {risks.length} milestone risks:
                    </Typography>
                    {risks.map((risk, idx) => (
                        <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1, p: 1, bgcolor: '#FEF2F2', borderRadius: '8px' }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: '#991B1B' }}>{risk.name}</Typography>
                            <Chip label="Critical" size="small" sx={{ height: 20, fontSize: '0.65rem', bgcolor: '#EF4444', color: 'white' }} />
                        </Box>
                    ))}
                </Box>
            ) : (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ color: '#10B981', fontWeight: 600 }}>No milestone conflicts detected.</Typography>
                </Box>
            )}
        </Paper>
    );
};

export default AI_ProjectOverlapModule;
