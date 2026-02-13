import React, { useMemo, useState } from 'react';
import { Paper, Typography, Box, Tooltip, Drawer, List, ListItem, ListItemText, ListItemIcon, Button, Chip, Divider, IconButton } from '@mui/material';
import { Hub, Insights, InfoOutlined, Warning, CheckCircle, Send, Close } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import { useAIEngine } from '../hooks/useAIEngine';
import dayjs from 'dayjs';

const AI_AnomalyNeuralLink = () => {
    const { leaveRecords, anomalies, markAnomalyReviewed, employees } = useAppContext();
    const { monteCarlo, riskColors } = useAIEngine();
    const [drawerOpen, setDrawerOpen] = useState(false);

    const linkStatus = useMemo(() => {
        const count = anomalies.length;
        const level = monteCarlo.riskLevel;
        return {
            anomalies: count,
            status: count > 0 ? 'Review Required' : (level === 'LOW' ? 'Synchronized' : 'Risk Detected'),
            color: count > 0 ? '#DC2626' : (level === 'LOW' ? '#64748B' : riskColors[level.toLowerCase()])
        };
    }, [anomalies, monteCarlo, riskColors]);

    const getEmployeeName = (id) => employees.find(e => String(e.id) === String(id))?.name || 'Unknown';

    return (
        <>
            <Paper
                onClick={() => setDrawerOpen(true)}
                sx={{
                    p: 2,
                    borderRadius: '12px',
                    height: '100%',
                    border: '1px solid #F1F5F9',
                    boxShadow: 'none',
                    bgcolor: linkStatus.anomalies > 0 ? '#FEF2F2' : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    '&:hover': {
                        borderColor: linkStatus.color,
                        transform: 'translateY(-2px)'
                    }
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Hub sx={{ color: linkStatus.color, fontSize: 18 }} />
                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                            Anomaly Neural Link
                        </Typography>
                    </Box>
                    <Tooltip title="Monitors for behavioral anomalies like zero utilization, high accumulation, or suspicious sick leave patterns." arrow>
                        <InfoOutlined sx={{ fontSize: 16, color: '#94A3B8', cursor: 'help' }} />
                    </Tooltip>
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

            <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
                <Box sx={{ width: 400, p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                        <Typography variant="h6" sx={{ fontWeight: 900 }}>Anomaly Center</Typography>
                        <IconButton onClick={() => setDrawerOpen(false)}><Close /></IconButton>
                    </Box>

                    {anomalies.length === 0 ? (
                        <Box sx={{ textAlign: 'center', mt: 10 }}>
                            <CheckCircle sx={{ fontSize: 48, color: '#16A34A', mb: 2 }} />
                            <Typography variant="subtitle1">All systems synchronized.</Typography>
                        </Box>
                    ) : (
                        <List sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                            {anomalies.map(anomaly => (
                                <Box key={anomaly.id} sx={{ p: 2, border: '1px solid #F1F5F9', borderRadius: '12px', bgcolor: '#F8FAFC' }}>
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                                        <Chip label={anomaly.severity} size="small" color={anomaly.severity === 'High' ? 'error' : 'warning'} sx={{ fontWeight: 800, fontSize: '0.65rem' }} />
                                        <Typography variant="caption" sx={{ color: '#64748B' }}>{anomaly.type}</Typography>
                                    </Box>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>
                                        {getEmployeeName(anomaly.employeeId)}
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: '#64748B', fontSize: '0.8rem', mb: 1.5 }}>
                                        {anomaly.explanation}
                                    </Typography>
                                    <Divider sx={{ mb: 1.5 }} />
                                    <Box sx={{ display: 'flex', gap: 1 }}>
                                        <Button
                                            size="small"
                                            startIcon={<CheckCircle />}
                                            fullWidth
                                            onClick={() => markAnomalyReviewed(anomaly.id)}
                                            sx={{ textTransform: 'none', color: '#16A34A' }}
                                        >
                                            Review
                                        </Button>
                                        <Button
                                            size="small"
                                            startIcon={<Send />}
                                            fullWidth
                                            variant="outlined"
                                            sx={{ textTransform: 'none' }}
                                            onClick={() => alert(`Escalating ${getEmployeeName(anomaly.employeeId)} to manager.`)}
                                        >
                                            Escalate
                                        </Button>
                                    </Box>
                                </Box>
                            ))}
                        </List>
                    )}
                </Box>
            </Drawer>
        </>
    );
};

export default AI_AnomalyNeuralLink;
