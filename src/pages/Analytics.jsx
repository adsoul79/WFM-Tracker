import React, { useState, useMemo } from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, Select, MenuItem, FormControl, InputLabel, Chip, Button } from '@mui/material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Area, AreaChart, ComposedChart, Legend } from 'recharts';
import { PictureAsPdf, TrendingUp, TrendingDown, People, CalendarToday } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';
import PDFReportGenerator from '../services/pdfReportGenerator';

const Analytics = () => {
    const { employees, leaveRecords, leaveTypes, publicHolidays } = useAppContext();
    const [timeRange, setTimeRange] = useState('6months');
    const [selectedDepartment, setSelectedDepartment] = useState('all');

    const filteredData = useMemo(() => {
        const now = dayjs();
        let startDate;

        switch (timeRange) {
            case '1month':
                startDate = now.subtract(1, 'month');
                break;
            case '3months':
                startDate = now.subtract(3, 'month');
                break;
            case '6months':
                startDate = now.subtract(6, 'month');
                break;
            case '1year':
                startDate = now.subtract(1, 'year');
                break;
            default:
                startDate = now.subtract(6, 'month');
        }

        const filteredRecords = (Array.isArray(leaveRecords) ? leaveRecords : []).filter(l =>
            l.startDate && (dayjs(l.startDate).isAfter(startDate) || dayjs(l.endDate).isAfter(startDate))
        );

        let filteredEmployees = Array.isArray(employees) ? employees : [];
        if (selectedDepartment !== 'all') {
            filteredEmployees = filteredEmployees.filter(emp => emp.workPattern === selectedDepartment);
        }

        return { filteredRecords, filteredEmployees };
    }, [leaveRecords, employees, timeRange, selectedDepartment]);

    // Summary KPIs
    const summaryKPIs = useMemo(() => {
        const totalLeaves = filteredData.filteredRecords.length;
        const totalEmployees = filteredData.filteredEmployees.length;
        const totalDays = filteredData.filteredRecords.reduce((sum, l) => {
            return sum + dayjs(l.endDate).diff(dayjs(l.startDate), 'day') + 1;
        }, 0);
        const avgDaysPerEmployee = totalEmployees > 0 ? (totalDays / totalEmployees).toFixed(1) : 0;
        const utilizationRate = (Array.isArray(employees) ? employees : []).reduce((sum, emp) => {
            return sum + (emp.entitlement > 0 ? (emp.used / emp.entitlement) * 100 : 0);
        }, 0) / ((Array.isArray(employees) ? employees : []).length || 1);

        return {
            totalLeaves,
            totalDays,
            avgDaysPerEmployee,
            utilizationRate: utilizationRate.toFixed(1),
            totalEmployees
        };
    }, [filteredData, employees]);

    const leaveDistributionByType = useMemo(() => {
        const distribution = {};

        (Array.isArray(leaveTypes) ? leaveTypes : []).forEach(type => {
            const typeLeaves = (Array.isArray(filteredData.filteredRecords) ? filteredData.filteredRecords : []).filter(l => l.type === type.code);
            const totalDays = typeLeaves.reduce((sum, l) => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                return (s.isValid() && e.isValid()) ? sum + e.diff(s, 'day') + 1 : sum;
            }, 0);
            distribution[type.name] = {
                name: type.name,
                count: typeLeaves.length,
                days: totalDays,
                color: type.color
            };
        });

        return Object.values(distribution).sort((a, b) => b.days - a.days);
    }, [filteredData.filteredRecords, leaveTypes]);

    const monthlyTrends = useMemo(() => {
        const now = dayjs();
        const months = [];

        for (let i = 11; i >= 0; i--) {
            const month = now.subtract(i, 'month');
            months.push({
                month: month.format('MMM YYYY'),
                shortMonth: month.format('MMM'),
                leaves: 0,
                days: 0,
                uniqueEmployees: new Set()
            });
        }

        (Array.isArray(filteredData.filteredRecords) ? filteredData.filteredRecords : []).forEach(leave => {
            const startMonth = dayjs(leave.startDate);
            const endMonth = dayjs(leave.endDate);
            if (!startMonth.isValid() || !endMonth.isValid()) return;
            const leaveDays = endMonth.diff(startMonth, 'day') + 1;

            let current = startMonth;
            while (current.isBefore(endMonth) || current.isSame(endMonth, 'month')) {
                const monthKey = current.format('MMM YYYY');
                const monthData = months.find(m => m.month === monthKey);
                if (monthData) {
                    monthData.leaves++;
                    monthData.days += leaveDays;
                    monthData.uniqueEmployees.add(leave.employeeId);
                }
                current = current.add(1, 'month');
            }
        });

        return months.map(m => ({
            ...m,
            uniqueEmployees: m.uniqueEmployees.size,
            avgDays: m.uniqueEmployees.size > 0 ? (m.days / m.uniqueEmployees.size).toFixed(1) : 0
        }));
    }, [filteredData.filteredRecords]);

    // Leave Pattern Analysis
    const leavePatternAnalysis = useMemo(() => {
        const patternData = {
            'Short Leave (1-2d)': { name: 'Short Leave (1-2d)', count: 0, days: 0, color: '#4F46E5' },
            'Long Leave (3-5d)': { name: 'Long Leave (3-5d)', count: 0, days: 0, color: '#10B981' },
            'Extended Leave (5d+)': { name: 'Extended Leave (5d+)', count: 0, days: 0, color: '#F59E0B' },
            'Sick Leave': { name: 'Sick Leave', count: 0, days: 0, color: '#EF4444' }
        };

        filteredData.filteredRecords.forEach(leave => {
            const start = dayjs(leave.startDate);
            const end = dayjs(leave.endDate);
            const duration = end.diff(start, 'day') + 1;

            if (leave.type === 'Sick') {
                patternData['Sick Leave'].count++;
                patternData['Sick Leave'].days += duration;
            } else if (duration <= 2) {
                patternData['Short Leave (1-2d)'].count++;
                patternData['Short Leave (1-2d)'].days += duration;
            } else if (duration <= 5) {
                patternData['Long Leave (3-5d)'].count++;
                patternData['Long Leave (3-5d)'].days += duration;
            } else {
                patternData['Extended Leave (5d+)'].count++;
                patternData['Extended Leave (5d+)'].days += duration;
            }
        });

        return Object.values(patternData);
    }, [filteredData.filteredRecords]);

    // Employee Utilization Ranking
    const employeeUtilization = useMemo(() => {
        return employees
            .map(emp => {
                const utilization = emp.entitlement > 0 ? (emp.used / emp.entitlement) * 100 : 0;
                const remaining = emp.entitlement - emp.used;
                const utilizationNum = parseFloat(utilization);

                let status = 'Healthy';
                if (utilizationNum === 0) status = 'Zero Utilization';
                else if (utilizationNum >= 75) status = 'High Risk';
                else if (utilizationNum >= 25) status = 'Moderate';

                return {
                    ...emp,
                    utilization: utilization.toFixed(1),
                    remaining,
                    status
                };
            })
            .sort((a, b) => parseFloat(b.utilization) - parseFloat(a.utilization))
            .slice(0, 10);
    }, [employees]);

    // Weekly Coverage Heatmap Data
    const weeklyCoverage = useMemo(() => {
        const weeks = [];
        const now = dayjs();

        for (let i = 11; i >= 0; i--) {
            const weekStart = now.subtract(i, 'week').startOf('week');
            const weekEnd = weekStart.endOf('week');

            const weekLeaves = filteredData.filteredRecords.filter(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return (start.isBefore(weekEnd) || start.isSame(weekEnd)) &&
                    (end.isAfter(weekStart) || end.isSame(weekStart));
            });

            const totalEmployees = employees.length;
            const awayCount = new Set(weekLeaves.map(l => l.employeeId)).size;
            const coverage = totalEmployees > 0 ? ((totalEmployees - awayCount) / totalEmployees) * 100 : 100;

            weeks.push({
                week: weekStart.format('DD MMM'),
                coverage: Math.round(coverage),
                away: awayCount,
                total: totalEmployees
            });
        }

        return weeks;
    }, [filteredData.filteredRecords, employees]);

    const burnoutRisks = useMemo(() => {
        const risks = [];

        employees.forEach(emp => {
            const empLeaves = filteredData.filteredRecords.filter(l => String(l.employeeId) === String(emp.id));
            const totalLeaveDays = empLeaves.reduce((total, leave) => {
                const start = dayjs(leave.startDate);
                const end = dayjs(leave.endDate);
                return total + end.diff(start, 'days') + 1;
            }, 0);

            const lastLeaveDate = empLeaves.length > 0
                ? Math.max(...empLeaves.map(l => dayjs(l.endDate).valueOf()))
                : 0;

            const daysSinceLastLeave = lastLeaveDate > 0
                ? dayjs().diff(dayjs(lastLeaveDate), 'days')
                : 999;

            let riskLevel = 'Low';
            let riskFactors = [];

            if (daysSinceLastLeave > 90 && emp.used < emp.entitlement * 0.25) {
                riskLevel = 'High';
                riskFactors.push('Leave Neglect (0-25% usage in 90+ days)');
            } else if (daysSinceLastLeave > 60) {
                riskLevel = 'Medium';
                riskFactors.push('No leave for 60+ days');
            }

            if (emp.used >= emp.entitlement * 0.75) {
                riskLevel = 'High';
                riskFactors.push('Exhaustion Risk (>75% utilized)');
            }

            if (riskFactors.length > 0) {
                risks.push({
                    employee: emp,
                    riskLevel,
                    riskFactors,
                    daysSinceLastLeave,
                    leaveUtilization: (emp.used / emp.entitlement * 100).toFixed(1)
                });
            }
        });

        return risks.sort((a, b) => {
            const riskOrder = { High: 3, Medium: 2, Low: 1 };
            return riskOrder[b.riskLevel] - riskOrder[a.riskLevel];
        });
    }, [employees, filteredData.filteredRecords]);

    const peakAbsencePeriods = useMemo(() => {
        const dateCounts = {};

        filteredData.filteredRecords.forEach(leave => {
            let start = dayjs(leave.startDate);
            const end = dayjs(leave.endDate);

            while (start.isBefore(end) || start.isSame(end)) {
                const dateKey = start.format('YYYY-MM-DD');
                dateCounts[dateKey] = (dateCounts[dateKey] || 0) + 1;
                start = start.add(1, 'day');
            }
        });

        return Object.entries(dateCounts)
            .map(([date, count]) => ({
                date,
                count,
                formatted: dayjs(date).format('DD MMM YYYY'),
                percentage: ((count / employees.length) * 100).toFixed(1)
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);
    }, [filteredData.filteredRecords, employees.length]);

    const handleGeneratePDFReport = () => {
        try {
            const reportData = {
                employees,
                leaveRecords,
                leaveTypes,
                publicHolidays,
                reportPeriod: dayjs().format('MMMM YYYY')
            };

            const generator = new PDFReportGenerator(reportData);
            generator.generate();
        } catch (error) {
            console.error('Error generating PDF report:', error);
            alert(`Error generating PDF report: ${error.message}`);
        }
    };

    const COLORS = ['#4F46E5', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#6B7280'];

    return (
        <Box>
            <Box sx={{ pb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Box>
                    <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>Analytics & Insights</Typography>
                    <Typography variant="body2" color="textSecondary">Advanced reporting and data visualization</Typography>
                </Box>
                <Button
                    variant="contained"
                    color="primary"
                    startIcon={<PictureAsPdf />}
                    onClick={handleGeneratePDFReport}
                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
                >
                    Export PDF
                </Button>
            </Box>

            {/* Summary KPI Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, borderRadius: '12px', bgcolor: '#EFF6FF', border: '1px solid #DBEAFE' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <CalendarToday sx={{ color: '#4F46E5', fontSize: 20 }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, color: '#4F46E5' }}>
                                {summaryKPIs.totalLeaves}
                            </Typography>
                        </Box>
                        <Typography variant="caption" color="textSecondary">Total Leave Records</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, borderRadius: '12px', bgcolor: '#F0FDF4', border: '1px solid #BBF7D0' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <TrendingUp sx={{ color: '#10B981', fontSize: 20 }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, color: '#10B981' }}>
                                {summaryKPIs.totalDays}
                            </Typography>
                        </Box>
                        <Typography variant="caption" color="textSecondary">Total Leave Days</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, borderRadius: '12px', bgcolor: '#FEF3C7', border: '1px solid #FDE68A' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <People sx={{ color: '#F59E0B', fontSize: 20 }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, color: '#F59E0B' }}>
                                {summaryKPIs.avgDaysPerEmployee}
                            </Typography>
                        </Box>
                        <Typography variant="caption" color="textSecondary">Avg Days per Employee</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2, borderRadius: '12px', bgcolor: '#F3E8FF', border: '1px solid #E9D5FF' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <TrendingDown sx={{ color: '#9333EA', fontSize: 20 }} />
                            <Typography variant="h6" sx={{ fontWeight: 700, color: '#9333EA' }}>
                                {summaryKPIs.utilizationRate}%
                            </Typography>
                        </Box>
                        <Typography variant="caption" color="textSecondary">Avg Utilization Rate</Typography>
                    </Paper>
                </Grid>
            </Grid>

            {/* Filters */}
            <Box sx={{ display: 'flex', gap: 2, mb: 4 }}>
                <FormControl size="small" sx={{ minWidth: 150 }}>
                    <InputLabel>Time Range</InputLabel>
                    <Select
                        value={timeRange}
                        label="Time Range"
                        onChange={(e) => setTimeRange(e.target.value)}
                    >
                        <MenuItem value="1month">1 Month</MenuItem>
                        <MenuItem value="3months">3 Months</MenuItem>
                        <MenuItem value="6months">6 Months</MenuItem>
                        <MenuItem value="1year">1 Year</MenuItem>
                    </Select>
                </FormControl>
                {/* Work Pattern Filter Removed as per request */}
            </Box>

            <Grid container spacing={3}>
                {/* Monthly Trends - Enhanced */}
                <Grid item xs={12}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Monthly Leave Trends & Patterns
                        </Typography>
                        <ResponsiveContainer width="100%" height={350}>
                            <ComposedChart data={monthlyTrends}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="shortMonth" />
                                <YAxis yAxisId="left" />
                                <YAxis yAxisId="right" orientation="right" />
                                <Tooltip />
                                <Legend />
                                <Bar yAxisId="left" dataKey="leaves" fill="#4F46E5" name="Leave Records" />
                                <Line yAxisId="right" type="monotone" dataKey="uniqueEmployees" stroke="#10B981" strokeWidth={3} name="Unique Employees" />
                                <Area yAxisId="right" type="monotone" dataKey="days" fill="#9333EA" fillOpacity={0.3} stroke="#9333EA" name="Total Days" />
                            </ComposedChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Leave Distribution by Type */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Leave Distribution by Type
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={leaveDistributionByType}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={100}
                                    paddingAngle={5}
                                    dataKey="days"
                                >
                                    {leaveDistributionByType.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2 }}>
                            {leaveDistributionByType.slice(0, 6).map((entry) => (
                                <Chip
                                    key={entry.name}
                                    label={`${entry.name}: ${entry.days} days`}
                                    size="small"
                                    sx={{
                                        bgcolor: `${entry.color}20`,
                                        color: entry.color,
                                        fontWeight: 600
                                    }}
                                />
                            ))}
                        </Box>
                    </Paper>
                </Grid>

                {/* Leave Pattern Analysis */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Leave Pattern Analysis
                        </Typography>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={leavePatternAnalysis}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip />
                                <Legend />
                                <Bar dataKey="count" fill="#4F46E5" name="Occurrence" />
                                <Bar dataKey="days" fill="#10B981" name="Total Days" />
                            </BarChart>
                        </ResponsiveContainer>
                        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {leavePatternAnalysis.map((pattern) => (
                                <Box key={pattern.name} sx={{ display: 'flex', justifyContent: 'space-between', p: 1, bgcolor: '#F9FAFB', borderRadius: '8px' }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{pattern.name}</Typography>
                                    <Typography variant="caption" color="textSecondary">
                                        {pattern.count} times • {pattern.days} total days
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                </Grid>

                {/* Weekly Coverage Trend */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Weekly Coverage Trend (Last 12 Weeks)
                        </Typography>
                        <ResponsiveContainer width="100%" height={250}>
                            <AreaChart data={weeklyCoverage}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="week" />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Area type="monotone" dataKey="coverage" stroke="#10B981" fill="#10B981" fillOpacity={0.6} name="Coverage %" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </Paper>
                </Grid>

                {/* Top Employees by Utilization */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Top Employees by Utilization
                        </Typography>
                        <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                            {employeeUtilization.map((emp, index) => (
                                <Box key={emp.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1.5, mb: 1, bgcolor: '#F9FAFB', borderRadius: '8px' }}>
                                    <Box>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>{emp.name}</Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            {emp.used}/{emp.entitlement} days • {emp.utilization}%
                                        </Typography>
                                    </Box>
                                    <Chip
                                        label={emp.status}
                                        size="small"
                                        sx={{
                                            bgcolor: emp.status === 'High Risk' ? '#FEE2E2' :
                                                emp.status === 'Moderate' ? '#FEF3C7' :
                                                    emp.status === 'Zero Utilization' ? '#F1F5F9' : '#D1FAE5',
                                            color: emp.status === 'High Risk' ? '#DC2626' :
                                                emp.status === 'Moderate' ? '#D97706' :
                                                    emp.status === 'Zero Utilization' ? '#64748B' : '#059669',
                                            fontWeight: 700
                                        }}
                                    />
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                </Grid>

                {/* Burnout Risks */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Burnout Risk Indicators
                        </Typography>
                        {burnoutRisks.length === 0 ? (
                            <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                                No burnout risks detected
                            </Typography>
                        ) : (
                            <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                                {burnoutRisks.map((risk, index) => (
                                    <Card key={index} variant="outlined" sx={{ mb: 2, borderRadius: '12px' }}>
                                        <CardContent sx={{ py: 2 }}>
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                                <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                                                    {risk.employee.name}
                                                </Typography>
                                                <Chip
                                                    label={`${risk.riskLevel} Risk`}
                                                    size="small"
                                                    sx={{
                                                        px: 1,
                                                        fontWeight: 700,
                                                        backgroundColor:
                                                            risk.riskLevel === 'High' ? '#FEE2E2' :
                                                                risk.riskLevel === 'Medium' ? '#FEF3C7' : '#D1FAE5',
                                                        color:
                                                            risk.riskLevel === 'High' ? '#DC2626' :
                                                                risk.riskLevel === 'Medium' ? '#D97706' : '#059669'
                                                    }}
                                                />
                                            </Box>
                                            <Typography variant="caption" color="textSecondary">
                                                {risk.leaveUtilization}% leave utilized
                                            </Typography>
                                            <Box sx={{ mt: 1 }}>
                                                {risk.riskFactors.map((factor, i) => (
                                                    <Typography key={i} variant="caption" display="block" color="error">
                                                        • {factor}
                                                    </Typography>
                                                ))}
                                            </Box>
                                        </CardContent>
                                    </Card>
                                ))}
                            </Box>
                        )}
                    </Paper>
                </Grid>

                {/* Peak Absence Periods */}
                <Grid item xs={12} md={6}>
                    <Paper sx={{ p: 3, borderRadius: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                        <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>
                            Peak Absence Periods
                        </Typography>
                        {peakAbsencePeriods.length === 0 ? (
                            <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                                No data available for selected period
                            </Typography>
                        ) : (
                            <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                                {peakAbsencePeriods.map((period, index) => (
                                    <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 1.5, borderBottom: '1px solid #f0f0f0' }}>
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                                {period.formatted}
                                            </Typography>
                                            <Typography variant="caption" color="textSecondary">
                                                {period.percentage}% of workforce
                                            </Typography>
                                        </Box>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                                            {period.count} people
                                        </Typography>
                                    </Box>
                                ))}
                            </Box>
                        )}
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Analytics;
