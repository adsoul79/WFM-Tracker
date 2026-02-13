import React, { useState, useMemo } from 'react';
import { Paper, Typography, Box, Button, Dialog, DialogTitle, DialogContent, MenuItem, Select, FormControl, InputLabel, Divider, Alert, Chip } from '@mui/material';
import { AutoFixHigh, PictureAsPdf, Biotech, PlayArrow } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';
import PDFReportGenerator from '../services/pdfReportGenerator';

const SmartActionsPanel = () => {
    const { employees, leaveRecords, leaveTypes, getDeductionValue } = useAppContext();
    const [simOpen, setSimOpen] = useState(false);
    const [simEmp, setSimEmp] = useState('');
    const [simRange, setSimRange] = useState({ start: '', end: '' });

    const recommendations = useMemo(() => {
        // Logic: Find 5 consecutive days in the next 60 with minimum overlaps
        const today = dayjs();
        const scan = [...Array(60)].map((_, i) => today.add(i, 'day'));

        let bestStart = today;
        let minAway = 999;

        for (let i = 0; i < 55; i++) {
            let totalLoss = 0;
            for (let j = 0; j < 5; j++) {
                const date = scan[i + j];
                if (date.day() === 0 || date.day() === 6) continue;
                const dailyLoss = leaveRecords.reduce((acc, l) => {
                    const s = dayjs(l.startDate);
                    const e = dayjs(l.endDate);
                    if (date.isSameOrAfter(s, 'day') && date.isSameOrBefore(e, 'day')) {
                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                        return acc + getDeductionValue(lType);
                    }
                    return acc;
                }, 0);
                totalLoss += dailyLoss;
            }
            if (totalLoss < minAway) {
                minAway = totalLoss;
                bestStart = scan[i];
            }
        }

        return {
            window: `${bestStart.format('MMM D')} – ${bestStart.add(4, 'day').format('MMM D')}`,
            score: minAway
        };
    }, [leaveRecords]);

    const simImpact = useMemo(() => {
        if (!simEmp || !simRange.start || !simRange.end) return null;
        const start = dayjs(simRange.start);
        const end = dayjs(simRange.end);
        const dur = end.diff(start, 'day') + 1;

        // Count others away during this period
        let maxImpact = 0;
        let current = start;
        while (current.isSameOrBefore(end, 'day')) {
            const othersAway = leaveRecords.reduce((acc, l) => {
                if (String(l.employeeId) === String(simEmp)) return false;
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                if (current.isSameOrAfter(s, 'day') && current.isSameOrBefore(e, 'day')) {
                    const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                    return acc + getDeductionValue(lType);
                }
                return acc;
            }, 0);

            // For simplicity, we assume the simulated leave is 1 day since we don't have a type selector in the sim dialog yet
            // but we can at least make the "others" count accurate.
            maxImpact = Math.max(maxImpact, othersAway + 1);
            current = current.add(1, 'day');
        }

        const totalCapacity = employees.length;
        const util = Math.round((maxImpact / totalCapacity) * 100);

        return {
            util,
            status: util > 30 ? 'High Impact' : 'Low Impact',
            color: util > 30 ? '#DC2626' : '#16A34A'
        };
    }, [simEmp, simRange, leaveRecords, employees]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', height: '100%', bgcolor: '#F8FAFC' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', display: 'flex', alignItems: 'center', gap: 1, mb: 2, textTransform: 'uppercase' }}>
                <AutoFixHigh sx={{ fontSize: 16, color: '#7C3AED' }} /> Decision Intelligence
            </Typography>

            <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 0.5 }}>Recommended Window</Typography>
                <Typography variant="body2" sx={{ color: '#64748B', fontSize: '0.85rem', mb: 1 }}>
                    Lowest coverage impact detected for a 5-day block:
                </Typography>
                <Box sx={{ p: 1.5, borderRadius: '8px', bgcolor: '#EEF2FF', border: '1px dashed #4F46E5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography sx={{ color: '#4F46E5', fontWeight: 900, fontSize: '0.9rem' }}>{recommendations.window}</Typography>
                    <Chip label="Optimal" size="small" sx={{ bgcolor: '#4F46E5', color: 'white', fontWeight: 800, fontSize: '0.65rem' }} />
                </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            <Box sx={{ display: 'flex', gap: 1, flexDirection: 'column' }}>
                <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<Biotech />}
                    onClick={() => setSimOpen(true)}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 800, justifyContent: 'flex-start' }}
                >
                    Simulate Coverage Impact
                </Button>
                <Button
                    variant="contained"
                    fullWidth
                    disableElevation
                    startIcon={<PictureAsPdf />}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 800, bgcolor: '#1E293B', justifyContent: 'flex-start' }}
                    onClick={() => {
                        const generator = new PDFReportGenerator({
                            employees,
                            leaveRecords,
                            leaveTypes,
                            publicHolidays: [] // Add public holidays if needed, or pass from context if available
                        });
                        generator.generate();
                    }}
                >
                    Export Executive Report
                </Button>
            </Box>

            <Dialog open={simOpen} onClose={() => setSimOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ fontWeight: 900 }}>Coverage Simulator</DialogTitle>
                <DialogContent>
                    <Box sx={{ mt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <FormControl fullWidth size="small">
                            <InputLabel>Select Employee</InputLabel>
                            <Select value={simEmp} onChange={(e) => setSimEmp(e.target.value)} label="Select Employee">
                                {employees.map(e => <MenuItem key={e.id} value={e.id}>{e.name}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                            <Box sx={{ flex: 1 }}>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>Start Date</Typography>
                                <input type="date" value={simRange.start} onChange={(e) => setSimRange({ ...simRange, start: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                            </Box>
                            <Box sx={{ flex: 1 }}>
                                <Typography variant="caption" sx={{ fontWeight: 700 }}>End Date</Typography>
                                <input type="date" value={simRange.end} onChange={(e) => setSimRange({ ...simRange, end: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }} />
                            </Box>
                        </Box>

                        {simImpact && (
                            <Alert severity={simImpact.util > 30 ? 'error' : 'success'} icon={<Biotech />} sx={{ mt: 1 }}>
                                <Typography variant="subtitle2" sx={{ fontWeight: 900 }}>{simImpact.status}</Typography>
                                <Typography variant="caption">{simImpact.util}% total absence during this Window.</Typography>
                            </Alert>
                        )}
                    </Box>
                </DialogContent>
                <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-end', gap: 1 }}>
                    <Button onClick={() => setSimOpen(false)} sx={{ fontWeight: 700 }}>Cancel</Button>
                    <Button variant="contained" onClick={() => setSimOpen(false)} color="primary" sx={{ fontWeight: 900 }}>Run Analysis</Button>
                </Box>
            </Dialog>
        </Paper>
    );
};

export default SmartActionsPanel;
