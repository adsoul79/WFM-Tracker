import React, { useMemo } from 'react';
import { Paper, Typography, Box, AvatarGroup, Avatar, Tooltip } from '@mui/material';
import { Security, WarningAmber } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_KnowledgeRiskModule = () => {
    const { employees, leaveRecords } = useAppContext();

    const riskLevel = useMemo(() => {
        const today = dayjs();
        const awayNow = leaveRecords.filter(l =>
            today.isSameOrAfter(dayjs(l.startDate), 'day') &&
            today.isSameOrBefore(dayjs(l.endDate), 'day')
        );

        // Mock Logic: Flag if "Seniors" or specific IDs are away
        const highRiskEmps = awayNow.filter(l => {
            const emp = employees.find(e => String(e.id) === String(l.employeeId));
            return emp?.entitlement > 30 || emp?.id % 5 === 0; // Mock condition for "Seniors/Key Staff"
        });

        return {
            count: highRiskEmps.length,
            emps: highRiskEmps.map(l => employees.find(e => String(e.id) === String(l.employeeId))),
            level: highRiskEmps.length > 2 ? 'High' : highRiskEmps.length > 0 ? 'Medium' : 'Low'
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Security sx={{ color: riskLevel.level === 'High' ? '#EF4444' : '#64748B' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Knowledge Risk AI</Typography>
            </Box>

            {riskLevel.count > 0 ? (
                <Box>
                    <Typography variant="caption" sx={{ color: '#EF4444', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                        <WarningAmber sx={{ fontSize: 14 }} /> {riskLevel.level} Continuity Risk
                    </Typography>
                    <AvatarGroup max={4} sx={{ justifyContent: 'center' }}>
                        {riskLevel.emps.map((emp, i) => (
                            <Tooltip key={i} title={`${emp?.name} (Key Staff)`}>
                                <Avatar sx={{ width: 32, height: 32, bgcolor: '#334155', fontSize: '0.75rem' }}>{emp?.name?.charAt(0)}</Avatar>
                            </Tooltip>
                        ))}
                    </AvatarGroup>
                </Box>
            ) : (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                    <Typography variant="body2" sx={{ color: '#64748B', fontStyle: 'italic' }}>All key knowledge areas covered.</Typography>
                </Box>
            )}
        </Paper>
    );
};

export default AI_KnowledgeRiskModule;
