import React, { useMemo } from 'react';
import { Paper, Typography, Box, List, ListItem, ListItemIcon, ListItemText, Chip } from '@mui/material';
import { Gavel, ErrorOutline, Timer, EventRepeat } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_PolicyComplianceWidget = () => {
    const { leaveRecords, employees } = useAppContext();

    const complianceIssues = useMemo(() => {
        const issues = [];
        const today = dayjs();

        // 1. SLA Violation: Pending > 48h (copied from v2 alerts logic but refined)
        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            if (l.status === 'Pending' && l.submissionDate) {
                const hoursPending = today.diff(dayjs(l.submissionDate), 'hour');
                if (hoursPending > 48) {
                    issues.push({
                        id: `sla-${l.id}`,
                        type: 'SLA',
                        text: `Approval pending for ${employees.find(e => String(e.id) === String(l.employeeId))?.name || 'Employee'} > 48h`,
                        severity: 'error'
                    });
                }
            }
        });

        // 2. Late Submissions: Leave starting in < 3 days but submitted recently
        (Array.isArray(leaveRecords) ? leaveRecords : []).forEach(l => {
            const start = dayjs(l.startDate);
            const sub = dayjs(l.submissionDate);
            if (start.diff(sub, 'day') < 3 && l.type === 'Annual' && start.isAfter(today)) {
                issues.push({
                    id: `late-${l.id}`,
                    type: 'Policy',
                    text: `Short-notice annual leave request detected (${start.format('DD MMM')})`,
                    severity: 'warning'
                });
            }
        });

        return issues.slice(0, 3); // Show top 3
    }, [leaveRecords, employees]);

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', border: '1px solid rgba(0, 0, 0, 0.05)', bgcolor: '#F8FAFC' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#F1F5F9', color: '#475569' }}>
                    <Gavel />
                </Box>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>Policy Sentinel</Typography>
            </Box>

            {complianceIssues.length === 0 ? (
                <Box sx={{ py: 2, textAlign: 'center' }}>
                    <Typography variant="body2" color="textSecondary">All leave operations compliant with company policy.</Typography>
                </Box>
            ) : (
                <List dense disablePadding>
                    {complianceIssues.map((issue) => (
                        <ListItem key={issue.id} disableGutters sx={{ mb: 1.5, alignItems: 'flex-start' }}>
                            <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                                {issue.severity === 'error' ? <ErrorOutline color="error" fontSize="small" /> : <Timer color="warning" fontSize="small" />}
                            </ListItemIcon>
                            <ListItemText
                                primary={issue.text}
                                primaryTypographyProps={{ variant: 'body2', fontWeight: 600, color: issue.severity === 'error' ? '#991B1B' : '#92400E' }}
                            />
                        </ListItem>
                    ))}
                </List>
            )}

            <Box sx={{ mt: 'auto', pt: 1 }}>
                <Chip
                    label={complianceIssues.length > 0 ? "Drift Detected" : "Fully Compliant"}
                    size="small"
                    sx={{
                        fontWeight: 700,
                        bgcolor: complianceIssues.length > 0 ? '#FEF2F2' : '#F0FDF4',
                        color: complianceIssues.length > 0 ? '#991B1B' : '#166534'
                    }}
                />
            </Box>
        </Paper>
    );
};

export default AI_PolicyComplianceWidget;
