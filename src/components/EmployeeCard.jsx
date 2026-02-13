import React, { useMemo } from 'react';
import { Card, CardContent, Typography, Box, Button, Divider, Chip } from '@mui/material';
import { Insights } from '@mui/icons-material';
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { LinearProgress } from '@mui/material';
import { useAIEngine } from '../hooks/useAIEngine';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';

const EmployeeCard = ({ employee, leaveRecords, isAdminMode, onAddLeave, onEdit, onDelete, onHistory }) => {
    const { leaveTypes, getDeductionValue, utilizationGovernance } = useAppContext();
    const { getEmployeeIRS } = useAIEngine();
    const irs = useMemo(() => getEmployeeIRS(employee), [employee, leaveRecords]);

    const gov = useMemo(() => {
        return utilizationGovernance.find(g => String(g.employeeId) === String(employee.id)) || { label: 'Unknown', color: '#64748B', bg: '#F1F5F9' };
    }, [utilizationGovernance, employee.id]);

    const status = {
        label: gov.label,
        color: gov.color,
        bg: `${gov.color}15`
    };

    const data = [
        { name: 'Used', value: employee.used },
        { name: 'Remaining', value: Math.max(0, employee.entitlement - employee.used) },
    ];

    const COLORS = ['#E5E7EB', '#4F46E5'];
    const usagePercent = (employee.used / employee.entitlement) * 100;

    // Generate sparkline data (last 6 months)
    const sparklineData = useMemo(() => {
        const months = [];
        const today = dayjs();

        for (let i = 5; i >= 0; i--) {
            const month = today.subtract(i, 'month');
            const monthStart = month.startOf('month');
            const monthEnd = month.endOf('month');

            const monthLeaves = leaveRecords.filter(l => {
                if (String(l.employeeId) !== String(employee.id)) return false;
                const leaveStart = dayjs(l.startDate);
                const leaveEnd = dayjs(l.endDate);
                return (leaveStart.isBefore(monthEnd) || leaveStart.isSame(monthEnd)) &&
                    (leaveEnd.isAfter(monthStart) || leaveEnd.isSame(monthStart));
            });

            let daysUsed = 0;
            monthLeaves.forEach(leave => {
                const start = dayjs.max(dayjs(leave.startDate), monthStart);
                const end = dayjs.min(dayjs(leave.endDate), monthEnd);
                const duration = end.diff(start, 'day') + 1;

                const leaveType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leave.type);
                if (leaveType?.isDeductible) {
                    const val = getDeductionValue(leaveType);
                    daysUsed += duration * val;
                }
            });

            months.push({
                month: month.format('MMM'),
                days: Number(daysUsed.toFixed(2))
            });
        }

        return months;
    }, [leaveRecords, employee.id, leaveTypes, getDeductionValue]);

    return (
        <Card
            variant="outlined"
            sx={{
                height: '100%',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                transition: 'all 0.2s ease',
                '&:hover': {
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    transform: 'translateY(-2px)'
                }
            }}
        >
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="h6" sx={{ fontSize: '1.1rem', fontWeight: 700 }}>{employee.name}</Typography>
                    </Box>
                    <Chip
                        label={status.label}
                        size="small"
                        sx={{
                            bgcolor: status.bg,
                            color: status.color,
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            height: 24
                        }}
                    />
                </Box>

                <Box sx={{ height: 160, position: 'relative', mb: 2 }}>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                innerRadius={50}
                                outerRadius={70}
                                paddingAngle={0}
                                dataKey="value"
                                startAngle={90}
                                endAngle={-270}
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                    <Box sx={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        transform: 'translate(-50%, -50%)',
                        textAlign: 'center'
                    }}>
                        <Typography variant="h5" sx={{ fontWeight: 700 }}>
                            {Number((employee.entitlement - employee.used).toFixed(2))}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.7rem' }}>Days Left</Typography>
                    </Box>
                </Box>

                {/* Sparkline */}
                <Box sx={{ height: 40, mb: 2, bgcolor: '#F9FAFB', borderRadius: '8px', p: 1 }}>
                    <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem', mb: 0.5, display: 'block' }}>
                        Last 6 months trend
                    </Typography>
                    <ResponsiveContainer width="100%" height={20}>
                        <LineChart data={sparklineData}>
                            <Line
                                type="monotone"
                                dataKey="days"
                                stroke="#4F46E5"
                                strokeWidth={2}
                                dot={false}
                            />
                            <Tooltip contentStyle={{ padding: '4px 8px', fontSize: '0.7rem' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </Box>

                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Box>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.7rem' }}>USED</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{Number(employee.used.toFixed(2))} Days</Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.7rem' }}>TOTAL</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{Number(employee.entitlement.toFixed(2))} Days</Typography>
                    </Box>
                </Box>

                {/* AI Individual Risk Score (IRS) */}
                <Box sx={{ mb: 2, p: 1.5, borderRadius: '8px', bgcolor: '#F8FAFC', border: '1px solid #F1F5F9' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Insights sx={{ fontSize: 12, color: irs < 0.4 ? '#16A34A' : (irs < 0.7 ? '#F59E0B' : '#DC2626') }} /> AI RISK SCORE
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 900, color: irs < 0.4 ? '#16A34A' : (irs < 0.7 ? '#F59E0B' : '#DC2626') }}>
                            {Math.round(irs * 100)}%
                        </Typography>
                    </Box>
                    <LinearProgress
                        variant="determinate"
                        value={irs * 100}
                        sx={{
                            height: 4,
                            borderRadius: 2,
                            bgcolor: '#E5E7EB',
                            '& .MuiLinearProgress-bar': {
                                bgcolor: irs < 0.4 ? '#10B981' : (irs < 0.7 ? '#F59E0B' : '#EF4444')
                            }
                        }}
                    />
                </Box>

                <Divider sx={{ my: 2 }} />

                <Box sx={{ display: 'flex', gap: 1, mb: isAdminMode ? 1 : 0 }}>
                    {isAdminMode && (
                        <Button
                            fullWidth
                            variant="contained"
                            size="small"
                            onClick={() => onAddLeave(employee)}
                            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                        >
                            Add Leave
                        </Button>
                    )}
                    <Button
                        fullWidth
                        variant="outlined"
                        size="small"
                        onClick={() => onHistory(employee)}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        History
                    </Button>
                </Box>

                {isAdminMode && (
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                            fullWidth
                            variant="outlined"
                            size="small"
                            color="primary"
                            onClick={() => onEdit(employee)}
                            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                        >
                            Edit
                        </Button>
                        <Button
                            fullWidth
                            variant="outlined"
                            size="small"
                            color="error"
                            onClick={() => onDelete(employee)}
                            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                        >
                            Delete
                        </Button>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default EmployeeCard;


