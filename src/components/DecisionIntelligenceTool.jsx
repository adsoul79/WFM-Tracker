import React, { useState, useMemo } from 'react';
import { Paper, Typography, Box, Button, Chip, Divider, TextField, MenuItem, Tooltip, LinearProgress } from '@mui/material';
import { Psychology, TrendingUp, CalendarMonth, Assessment, WarningAmber, Bolt } from '@mui/icons-material';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { useAppContext } from '../context/AppContext';
import { useAIEngine } from '../hooks/useAIEngine';
import dayjs from 'dayjs';

const DecisionIntelligenceTool = () => {
    const { employees, leaveRecords, leaveTypes, getDeductionValue } = useAppContext();
    const { interventions, riskColors } = useAIEngine();
    const [selectedEmployee, setSelectedEmployee] = useState('');
    const [dateRange, setDateRange] = useState({ start: '', end: '' });

    // Real-time impact analysis
    const impactAnalysis = useMemo(() => {
        if (!selectedEmployee || !dateRange.start || !dateRange.end) {
            return null;
        }

        const start = dayjs(dateRange.start);
        const end = dayjs(dateRange.end);
        const duration = end.diff(start, 'day') + 1;

        // Calculate overlap with existing leaves
        let maxDailyImpact = 0;
        let current = start;

        while (current.isSameOrBefore(end, 'day')) {
            const dailyCapacityLost = leaveRecords.reduce((acc, l) => {
                if (String(l.employeeId) === String(selectedEmployee)) return acc;
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                if (current.isSameOrAfter(s, 'day') && current.isSameOrBefore(e, 'day')) {
                    const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                    return acc + getDeductionValue(lType);
                }
                return acc;
            }, 0);

            maxDailyImpact = Math.max(maxDailyImpact, dailyCapacityLost + 1); // +1 for the simulated employee
            current = current.add(1, 'day');
        }

        const totalCapacity = employees.length;
        const impactPercent = Math.round((maxDailyImpact / totalCapacity) * 100);

        return {
            duration,
            impactPercent,
            maxDailyImpact: Number(maxDailyImpact.toFixed(1)),
            status: impactPercent > 30 ? 'High Impact' : impactPercent > 15 ? 'Moderate Impact' : 'Low Impact',
            color: impactPercent > 30 ? '#DC2626' : impactPercent > 15 ? '#F59E0B' : '#16A34A'
        };
    }, [selectedEmployee, dateRange, leaveRecords, employees, leaveTypes, getDeductionValue]);

    // Optimal window recommendation
    const optimalWindow = useMemo(() => {
        const today = dayjs();
        const scan = [...Array(60)].map((_, i) => today.add(i, 'day'));

        let bestStart = today;
        let minImpact = 999;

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
            if (totalLoss < minImpact) {
                minImpact = totalLoss;
                bestStart = scan[i];
            }
        }

        return {
            window: `${bestStart.format('MMM D')} – ${bestStart.add(4, 'day').format('MMM D')}`,
            impact: Number(minImpact.toFixed(1))
        };
    }, [leaveRecords, leaveTypes, getDeductionValue]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '12px', border: '1px solid #F1F5F9', boxShadow: 'none', bgcolor: '#FAFBFC' }}>
            <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', display: 'flex', alignItems: 'center', gap: 1, mb: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                <Psychology sx={{ fontSize: 16, color: '#4F46E5' }} /> Decision Intelligence
            </Typography>

            {/* Optimal Window Recommendation */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CalendarMonth sx={{ fontSize: 16 }} /> Optimal Leave Window
                </Typography>
                <Box sx={{ p: 1.5, borderRadius: '8px', bgcolor: '#EEF2FF', border: '1px dashed #4F46E5' }}>
                    <Typography sx={{ color: '#4F46E5', fontWeight: 900, fontSize: '0.9rem', mb: 0.5 }}>{optimalWindow.window}</Typography>
                    <Typography variant="caption" sx={{ color: '#64748B' }}>
                        Lowest impact: {optimalWindow.impact} capacity units
                    </Typography>
                </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* AI Strategic Optimizer - NEW SECTION */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Bolt sx={{ fontSize: 16, color: '#F59E0B' }} /> AI Strategic Optimizer
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    {interventions.slice(0, 2).map((inv, idx) => (
                        <Box key={idx} sx={{ p: 1.5, borderRadius: '8px', border: '1px solid #F1F5F9', bgcolor: 'white' }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
                                <Typography variant="caption" sx={{ fontWeight: 900, color: '#1E293B' }}>{inv.label}</Typography>
                                <Chip label={`${Math.round(inv.finalUrgency * 100)}% Urgency`} size="small" variant="outlined" sx={{ height: 16, fontSize: '0.6rem', fontWeight: 800 }} />
                            </Box>
                            <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 1, fontSize: '0.7rem', lineHeight: 1.2 }}>
                                {inv.detail}
                            </Typography>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={inv.reductionPotential}
                                    sx={{ flex: 1, height: 4, borderRadius: 2, bgcolor: '#F1F5F9', '& .MuiLinearProgress-bar': { bgcolor: '#16A34A' } }}
                                />
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#16A34A', fontSize: '0.65rem' }}>
                                    -{Math.round(inv.reductionPotential)}% Risk
                                </Typography>
                            </Box>
                        </Box>
                    ))}
                </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Leave Type Distribution (Current Month) */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Assessment sx={{ fontSize: 16 }} /> Leave Type - Count of leaves
                </Typography>
                <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 1, fontWeight: 700 }}>
                    {dayjs().format('MMMM YYYY')}
                </Typography>
                <Box sx={{ height: 180, position: 'relative' }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => ({
                                    name: type.name,
                                    value: leaveRecords.filter(l => {
                                        const lStart = dayjs(l.startDate);
                                        const lEnd = dayjs(l.endDate);
                                        const monthStart = dayjs().startOf('month');
                                        const monthEnd = dayjs().endOf('month');
                                        // Check if leave overlaps with current month
                                        return (lStart.isBefore(monthEnd) || lStart.isSame(monthEnd)) &&
                                            (lEnd.isAfter(monthStart) || lEnd.isSame(monthStart)) &&
                                            l.type === type.code;
                                    }).length,
                                    color: type.color || '#CBD5E1'
                                })).filter(d => d.value > 0)}
                                cx="50%"
                                cy="100%"
                                startAngle={180}
                                endAngle={0}
                                innerRadius={80}
                                outerRadius={110}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {(Array.isArray(leaveTypes) ? leaveTypes : []).map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color || '#CBD5E1'} />
                                ))}
                            </Pie>
                            <RechartsTooltip />
                            <Legend layout="horizontal" verticalAlign="bottom" wrapperStyle={{ bottom: 0 }} />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* Center Label (Total) */}
                    <Box sx={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translate(-50%, -10px)', textAlign: 'center' }}>
                        <Typography variant="h5" sx={{ fontWeight: 900, color: '#1E293B', lineHeight: 1 }}>
                            {leaveRecords.filter(l => {
                                const lStart = dayjs(l.startDate);
                                const lEnd = dayjs(l.endDate);
                                const monthStart = dayjs().startOf('month');
                                const monthEnd = dayjs().endOf('month');
                                return (lStart.isBefore(monthEnd) || lStart.isSame(monthEnd)) &&
                                    (lEnd.isAfter(monthStart) || lEnd.isSame(monthStart));
                            }).length}
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748B' }}>Total</Typography>
                    </Box>
                </Box>
            </Box>

            <Divider sx={{ mb: 2 }} />

            {/* Impact Simulator */}
            <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Assessment sx={{ fontSize: 16 }} /> Impact Simulator
                </Typography>

                <TextField
                    select
                    fullWidth
                    size="small"
                    label="Select Employee"
                    value={selectedEmployee}
                    onChange={(e) => setSelectedEmployee(e.target.value)}
                    sx={{ mb: 1.5 }}
                >
                    {employees.filter(e => e.status !== 'Inactive').map(emp => (
                        <MenuItem key={emp.id} value={emp.id}>{emp.name}</MenuItem>
                    ))}
                </TextField>

                <Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
                    <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="Start Date"
                        InputLabelProps={{ shrink: true }}
                        value={dateRange.start}
                        onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                    />
                    <TextField
                        fullWidth
                        size="small"
                        type="date"
                        label="End Date"
                        InputLabelProps={{ shrink: true }}
                        value={dateRange.end}
                        onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                    />
                </Box>

                {impactAnalysis && (
                    <Box sx={{ p: 1.5, borderRadius: '8px', bgcolor: impactAnalysis.color + '15', border: `1px solid ${impactAnalysis.color}` }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 900, color: impactAnalysis.color }}>
                                {impactAnalysis.status}
                            </Typography>
                            <Chip
                                label={`${impactAnalysis.impactPercent}%`}
                                size="small"
                                sx={{ bgcolor: impactAnalysis.color, color: 'white', fontWeight: 800, fontSize: '0.7rem' }}
                            />
                        </Box>
                        <Typography variant="caption" sx={{ color: '#64748B', display: 'block' }}>
                            {impactAnalysis.duration} days • Peak absence: {impactAnalysis.maxDailyImpact} capacity units
                        </Typography>
                    </Box>
                )}

                {!impactAnalysis && (
                    <Box sx={{ p: 2, textAlign: 'center', bgcolor: '#F9FAFB', borderRadius: '8px', border: '1px dashed #E5E7EB' }}>
                        <Typography variant="caption" sx={{ color: '#94A3B8' }}>
                            Select an employee and date range to analyze impact
                        </Typography>
                    </Box>
                )}
            </Box>
        </Paper>
    );
};

export default DecisionIntelligenceTool;
