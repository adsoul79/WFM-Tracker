import React, { useState, useMemo } from 'react';
import { Box, Typography, Paper, Grid, Card, CardContent, Select, MenuItem, FormControl, InputLabel, Chip, Button, Divider, List, ListItem, ListItemText, ListItemIcon, TextField } from '@mui/material';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, Area, AreaChart, ComposedChart, Legend
} from 'recharts';
import {
    Assessment, Dashboard as DashboardIcon, TrendingUp, Analytics as AnalyticsIcon,
    Group, Assignment, Warning, AssignmentLate, Speed, Description, PictureAsPdf
} from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import * as XLSX from 'xlsx';
import PDFReportGenerator from '../services/pdfReportGenerator';
import { jsPDF } from 'jspdf';
import { useAIEngine } from '../hooks/useAIEngine';

dayjs.extend(isBetween);

const Reports = () => {
    const { employees, leaveRecords: allLeaveRecords, leaveTypes, publicHolidays, calculateUsedDays, getDeductionValue } = useAppContext();
    const { awrs, monteCarlo, features } = useAIEngine();
    const [activeReport, setActiveReport] = useState('executive-workforce');
    const [dateRange, setDateRange] = useState({
        period: 'thisMonth',
        start: dayjs().startOf('month').format('YYYY-MM-DD'),
        end: dayjs().endOf('month').format('YYYY-MM-DD')
    });

    // Selective Reporting State
    const [selectedEmpId, setSelectedEmpId] = useState('');
    const [reportMonth, setReportMonth] = useState(dayjs().month());
    const [reportYear, setReportYear] = useState(dayjs().year());
    const [specificReportType, setSpecificReportType] = useState('Monthly');

    const handlePeriodChange = (e) => {
        const val = e.target.value;
        let start = '', end = '';
        const today = dayjs();

        if (val === 'thisMonth') {
            start = today.startOf('month').format('YYYY-MM-DD');
            end = today.endOf('month').format('YYYY-MM-DD');
        } else if (val === 'lastMonth') {
            start = today.subtract(1, 'month').startOf('month').format('YYYY-MM-DD');
            end = today.subtract(1, 'month').endOf('month').format('YYYY-MM-DD');
        } else if (val === 'ytd') {
            start = today.startOf('year').format('YYYY-MM-DD');
            end = today.endOf('year').format('YYYY-MM-DD');
        } else {
            // custom - keep existing or default to current
            start = dateRange.start;
            end = dateRange.end;
        }
        setDateRange({ period: val, start, end });
    };

    const leaveRecords = useMemo(() => {
        return allLeaveRecords.filter(l => {
            const start = dayjs(l.startDate);
            const end = dayjs(l.endDate);
            const filterStart = dayjs(dateRange.start);
            const filterEnd = dayjs(dateRange.end);

            // Check for overlap
            return (start.isSame(filterEnd) || start.isBefore(filterEnd)) &&
                (end.isSame(filterStart) || end.isAfter(filterStart));
        });
    }, [allLeaveRecords, dateRange]);


    // --- SHARED DATA LOGIC ---
    const now = dayjs();
    const currentYear = now.year();

    // 1. Executive Workforce Availability Report
    const ExecutiveWorkforceReport = () => {
        const availabilityData = useMemo(() => {
            const days = [];
            for (let i = 0; i < 30; i++) {
                const date = now.add(i, 'day');
                const dateStr = date.format('YYYY-MM-DD');
                const capacityLost = leaveRecords.reduce((acc, l) => {
                    const start = dayjs(l.startDate);
                    const end = dayjs(l.endDate);
                    if ((date.isSame(start, 'day') || date.isAfter(start, 'day')) &&
                        (date.isSame(end, 'day') || date.isBefore(end, 'day'))) {
                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                        return acc + getDeductionValue(lType);
                    }
                    return acc;
                }, 0);

                const available = employees.filter(e => e.status !== 'Inactive').length - capacityLost;
                const availabilityPercent = Math.round((available / employees.length) * 100);

                days.push({
                    date: date.format('DD MMM'),
                    availability: availabilityPercent,
                    onLeave: Number(capacityLost.toFixed(1)),
                    available: Number(available.toFixed(1))
                });
            }
            return days;
        }, []);

        const avgAvailability = Math.round(availabilityData.reduce((acc, curr) => acc + curr.availability, 0) / availabilityData.length);
        const criticalDays = availabilityData.filter(d => d.availability < 70).length;

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Executive Workforce Availability</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    30-day forward-looking workforce capacity and availability trends.
                </Typography>

                <Grid container spacing={3} sx={{ mb: 4 }}>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 3, textAlign: 'center', borderRadius: '16px', bgcolor: '#EEF2FF' }}>
                            <Typography variant="h3" sx={{ fontWeight: 900, color: '#4F46E5' }}>{avgAvailability}%</Typography>
                            <Typography variant="subtitle2" color="textSecondary">Average Availability (Next 30 Days)</Typography>
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <Paper sx={{ p: 3, textAlign: 'center', borderRadius: '16px', bgcolor: criticalDays > 0 ? '#FEF2F2' : '#F0FDF4' }}>
                            <Typography variant="h3" sx={{ fontWeight: 900, color: criticalDays > 0 ? '#EF4444' : '#10B981' }}>{criticalDays}</Typography>
                            <Typography variant="subtitle2" color="textSecondary">Critical Risk Days (&lt;70% Capacity)</Typography>
                        </Paper>
                    </Grid>
                </Grid>

                <Paper sx={{ p: 3, borderRadius: '16px' }}>
                    <Typography variant="h6" sx={{ mb: 3, fontWeight: 700 }}>Availability Trend (Next 30 Days)</Typography>
                    <ResponsiveContainer width="100%" height={350}>
                        <AreaChart data={availabilityData}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="date" />
                            <YAxis domain={[0, 100]} />
                            <Tooltip />
                            <Area type="monotone" dataKey="availability" stroke="#4F46E5" fill="#4F46E5" fillOpacity={0.1} name="Availability %" />
                        </AreaChart>
                    </ResponsiveContainer>
                </Paper>
            </Box>
        );
    };

    // 2. Capacity Risk & Coverage Report
    const CapacityRiskReport = () => {
        const risks = useMemo(() => {
            const timeline = [];
            for (let i = 0; i < 90; i++) {
                const date = now.add(i, 'day');
                const capacityLost = leaveRecords.reduce((acc, l) => {
                    const start = dayjs(l.startDate);
                    const end = dayjs(l.endDate);
                    if ((date.isSame(start, 'day') || date.isAfter(start, 'day')) &&
                        (date.isSame(end, 'day') || date.isBefore(end, 'day'))) {
                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                        return acc + getDeductionValue(lType);
                    }
                    return acc;
                }, 0);

                const coverage = employees.length > 0 ? ((employees.length - capacityLost) / employees.length) * 100 : 100;

                if (coverage < 80) {
                    timeline.push({
                        date: date.format('YYYY-MM-DD'),
                        formattedDate: date.format('DD MMM YYYY'),
                        onLeave: Number(capacityLost.toFixed(1)),
                        coverage: Math.round(coverage),
                        riskLevel: coverage < 60 ? 'High' : coverage < 75 ? 'Medium' : 'Low'
                    });
                }
            }
            return timeline;
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Capacity Risk & Coverage Report</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Identification of dates where staffing levels fall below safe thresholds.
                </Typography>

                <Grid container spacing={2}>
                    {risks.length === 0 ? (
                        <Grid item xs={12}>
                            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px' }}>
                                <Typography color="textSecondary">No capacity risks detected in the next 90 days.</Typography>
                            </Paper>
                        </Grid>
                    ) : (
                        risks.map((risk, idx) => (
                            <Grid item xs={12} sm={6} md={4} key={idx}>
                                <Card sx={{ borderRadius: '16px', borderLeft: `6px solid ${risk.riskLevel === 'High' ? '#EF4444' : risk.riskLevel === 'Medium' ? '#F59E0B' : '#3B82F6'}` }}>
                                    <CardContent>
                                        <Typography variant="h6" sx={{ fontWeight: 700 }}>{risk.formattedDate}</Typography>
                                        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>{risk.onLeave} employees on leave</Typography>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography variant="h5" sx={{ fontWeight: 900 }}>{risk.coverage}%</Typography>
                                            <Chip
                                                label={`${risk.riskLevel} Risk`}
                                                size="small"
                                                sx={{
                                                    fontWeight: 700,
                                                    bgcolor: risk.riskLevel === 'High' ? '#FEE2E2' : risk.riskLevel === 'Medium' ? '#FEF3C7' : '#DBEAFE',
                                                    color: risk.riskLevel === 'High' ? '#DC2626' : risk.riskLevel === 'Medium' ? '#D97706' : '#2563EB'
                                                }}
                                            />
                                        </Box>
                                    </CardContent>
                                </Card>
                            </Grid>
                        ))
                    )}
                </Grid>
            </Box>
        );
    };

    // 3. Leave Trend Summary Report
    const LeaveTrendReport = () => {
        const trends = useMemo(() => {
            const months = [];
            for (let i = 5; i >= 0; i--) {
                const monthDate = now.subtract(i, 'month');
                const startOfMonth = monthDate.startOf('month');
                const endOfMonth = monthDate.endOf('month');

                const count = leaveRecords.filter(l => {
                    const start = dayjs(l.startDate);
                    return (start.isSame(startOfMonth) || start.isAfter(startOfMonth)) && (start.isSame(endOfMonth) || start.isBefore(endOfMonth));
                }).length;

                months.push({
                    month: monthDate.format('MMM YYYY'),
                    leaves: count
                });
            }
            return months;
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Leave Trend Summary Report</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Historical trends and period-over-period comparison of leave volume.
                </Typography>

                <Paper sx={{ p: 3, borderRadius: '16px' }}>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={trends}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="leaves" fill="#10B981" radius={[4, 4, 0, 0]} name="Total Leaves" />
                        </BarChart>
                    </ResponsiveContainer>
                </Paper>
            </Box>
        );
    };

    // 4. Department Leave Utilization Report
    const DepartmentUtilizationReport = () => {
        const deptData = useMemo(() => {
            const depts = {};
            employees.forEach(emp => {
                const dept = emp.workPattern || 'Staff';
                if (!depts[dept]) depts[dept] = { name: dept, totalUsed: 0, empCount: 0 };
                depts[dept].totalUsed += emp.used || 0;
                depts[dept].empCount += 1;
            });

            return Object.values(depts).map(d => ({
                ...d,
                avgUsed: (d.totalUsed / d.empCount).toFixed(1)
            })).sort((a, b) => b.totalUsed - a.totalUsed);
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Department Leave Utilization</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Aggregated leave usage and intensity by department.
                </Typography>

                <Grid container spacing={3}>
                    <Grid item xs={12} md={7}>
                        <Paper sx={{ p: 3, borderRadius: '16px' }}>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={deptData} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" />
                                    <YAxis type="category" dataKey="name" width={100} />
                                    <Tooltip />
                                    <Bar dataKey="totalUsed" fill="#8B5CF6" radius={[0, 4, 4, 0]} name="Total Days Bound" />
                                </BarChart>
                            </ResponsiveContainer>
                        </Paper>
                    </Grid>
                    <Grid item xs={12} md={5}>
                        <Paper sx={{ p: 2, borderRadius: '16px' }}>
                            <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 700 }}>Intensity Ranking (Avg days per employee)</Typography>
                            {deptData.map((d, i) => (
                                <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', p: 1.5, borderBottom: i < deptData.length - 1 ? '1px solid #F1F5F9' : 'none' }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.name}</Typography>
                                    <Typography variant="body2" color="primary" sx={{ fontWeight: 700 }}>{d.avgUsed} days</Typography>
                                </Box>
                            ))}
                        </Paper>
                    </Grid>
                </Grid>
            </Box>
        );
    };

    // 5. Team Availability Overview
    const TeamAvailabilityReport = () => {
        const teamData = useMemo(() => {
            const next7Days = [];
            for (let i = 0; i < 7; i++) {
                const date = now.add(i, 'day');
                const capacityLost = leaveRecords.reduce((acc, l) => {
                    const start = dayjs(l.startDate);
                    const end = dayjs(l.endDate);
                    if ((date.isSame(start, 'day') || date.isAfter(start, 'day')) &&
                        (date.isSame(end, 'day') || date.isBefore(end, 'day'))) {
                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                        return acc + getDeductionValue(lType);
                    }
                    return acc;
                }, 0);

                next7Days.push({
                    day: date.format('ddd DD'),
                    available: Number((employees.length - capacityLost).toFixed(1)),
                    total: employees.length
                });
            }
            return next7Days;
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Team Availability Overview</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Short-term operational capacity view for weekly planning.
                </Typography>

                <Grid container spacing={2}>
                    {teamData.map((d, i) => (
                        <Grid item xs={12} sm={4} md={1.7} key={i}>
                            <Paper sx={{ p: 2, textAlign: 'center', borderRadius: '12px', bgcolor: d.available < d.total * 0.7 ? '#FFF7ED' : '#F8FAFC' }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, color: 'textSecondary' }}>{d.day}</Typography>
                                <Typography variant="h5" sx={{ fontWeight: 900, my: 1, color: d.available < d.total * 0.7 ? '#EA580C' : '#1E293B' }}>{d.available}</Typography>
                                <Typography variant="caption" sx={{ fontWeight: 600, opacity: 0.6 }}>Available</Typography>
                            </Paper>
                        </Grid>
                    ))}
                </Grid>
            </Box>
        );
    };

    // 6. Leave Type Distribution Report
    const LeaveTypeReport = () => {
        const dist = useMemo(() => {
            const data = {};
            leaveRecords.forEach(l => {
                const typeName = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type)?.name || l.type;
                if (!data[typeName]) data[typeName] = { name: typeName, count: 0, color: (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type)?.color || '#94a3b8' };
                data[typeName].count += 1;
            });
            return Object.values(data).sort((a, b) => b.count - a.count);
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Leave Type Distribution</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Analysis of leave volume by policy category.
                </Typography>

                <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                        <Paper sx={{ p: 3, borderRadius: '16px' }}>
                            <ResponsiveContainer width="100%" height={300}>
                                <PieChart>
                                    <Pie data={dist} dataKey="count" cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5}>
                                        {dist.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                                    </Pie>
                                    <Tooltip />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </Paper>
                    </Grid>
                </Grid>
            </Box>
        );
    };

    // 7. Policy Compliance Report
    const PolicyComplianceReport = () => {
        const submissionIssues = useMemo(() => {
            return leaveRecords.filter(l => {
                if (!l.submissionDate) return false;
                const start = dayjs(l.startDate);
                const submission = dayjs(l.submissionDate);
                // Alert if notice period is less than 7 days
                return start.diff(submission, 'day') < 7 && start.isAfter(dayjs().subtract(7, 'day'));
            }).sort((a, b) => dayjs(b.startDate).diff(dayjs(a.startDate)));
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Policy Compliance Report</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Audit of late submissions and policy exceptions.
                </Typography>

                <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
                    <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Upcoming Leaves - Late Submission Audit</Typography>
                    </Box>
                    <List>
                        {submissionIssues.map((l, i) => {
                            const emp = employees.find(e => String(e.id) === String(l.employeeId));
                            return (
                                <ListItem key={i} divider={i < submissionIssues.length - 1}>
                                    <ListItemIcon><Warning color="warning" /></ListItemIcon>
                                    <ListItemText
                                        primary={emp?.name || 'Unknown Employee'}
                                        secondary={`Starts: ${dayjs(l.startDate).format('DD MMM')} • ${l.type} Leave`}
                                    />
                                    <Chip label="High Urgency" size="small" color="error" variant="outlined" sx={{ fontWeight: 700 }} />
                                </ListItem>
                            );
                        })}
                    </List>
                </Paper>
            </Box>
        );
    };

    // 8. Leave Balance Exception Report
    const BalanceExceptionReport = () => {
        const exceptions = useMemo(() => {
            return employees.map(emp => ({
                ...emp,
                remaining: (emp.entitlement || 30) - (emp.used || 0)
            })).filter(e => e.used > e.entitlement * 0.9).sort((a, b) => a.remaining - b.remaining);
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Leave Balance Exceptions</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Employees with critically low balances or exceeding allocations.
                </Typography>

                <Grid container spacing={2}>
                    {exceptions.map((emp, i) => (
                        <Grid item xs={12} key={i}>
                            <Paper sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderRadius: '12px', border: '1px solid #FEE2E2' }}>
                                <Box>
                                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>{emp.name}</Typography>
                                    <Typography variant="caption" color="textSecondary">{emp.used} used / {emp.entitlement} total</Typography>
                                </Box>
                                <Box sx={{ textAlign: 'right' }}>
                                    <Typography variant="h6" sx={{ fontWeight: 900, color: emp.remaining < 0 ? '#DC2626' : '#EA580C' }}>
                                        {emp.remaining.toFixed(1)}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontWeight: 600 }}>Remaining Days</Typography>
                                </Box>
                            </Paper>
                        </Grid>
                    ))}
                </Grid>
            </Box>
        );
    };

    // 9. Approval SLA Report
    const ApprovalSLAReport = () => {
        const metrics = useMemo(() => {
            const approvedLeaves = leaveRecords.filter(l => l.approvedAt && l.submissionDate);

            let avgDiffHours = 0;
            if (approvedLeaves.length > 0) {
                const totalDiff = approvedLeaves.reduce((sum, l) => {
                    return sum + dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour');
                }, 0);
                avgDiffHours = (totalDiff / approvedLeaves.length).toFixed(1);
            }

            const pendingOver24h = leaveRecords.filter(l => {
                if (l.status === 'Approved' || !l.submissionDate) return false;
                return dayjs().diff(dayjs(l.submissionDate), 'hour') > 24;
            }).length;

            const slaCompliance = approvedLeaves.length > 0
                ? ((approvedLeaves.filter(l => dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour') <= 48).length / approvedLeaves.length) * 100).toFixed(1)
                : '100';

            return [
                { label: 'Avg Approval Time', value: `${avgDiffHours} hours`, color: '#10B981' },
                { label: 'Pending > 24h', value: String(pendingOver24h), color: '#F59E0B' },
                { label: 'SLA Compliance (48h)', value: `${slaCompliance}%`, color: '#4F46E5' }
            ];
        }, []);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Approval SLA Report</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Performance metrics for request processing and workflow bottlenecks.
                </Typography>

                <Grid container spacing={3}>
                    {metrics.map((m, i) => (
                        <Grid item xs={12} md={4} key={i}>
                            <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '16px', border: `1px solid ${m.color}20` }}>
                                <Typography variant="h4" sx={{ fontWeight: 900, color: m.color, mb: 1 }}>{m.value}</Typography>
                                <Typography variant="subtitle2" color="textSecondary">{m.label}</Typography>
                            </Paper>
                        </Grid>
                    ))}
                </Grid>
            </Box>
        );
    };

    // 10. Individual Intelligence Report (Selective)
    const IndividualIntelligenceReport = () => {
        const handleDownload = () => {
            if (!selectedEmpId) {
                alert('Please select an employee first.');
                return;
            }

            const data = {
                employees,
                leaveRecords: allLeaveRecords,
                leaveTypes,
                publicHolidays
            };

            if (selectedEmpId === 'all') {
                const generator = new PDFReportGenerator(data);
                generator.generateMasterBulkReport(
                    employees.map(emp => emp.id),
                    {
                        month: reportMonth,
                        year: reportYear,
                        type: specificReportType
                    }
                );
            } else {
                const generator = new PDFReportGenerator(data);
                if (specificReportType === 'Comprehensive') {
                    generator.generateComprehensiveEmployeeReport(selectedEmpId);
                } else {
                    generator.generateAgentReport(selectedEmpId, {
                        month: reportMonth,
                        year: reportYear,
                        type: specificReportType
                    });
                }
            }
        };

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Individual Intelligence Retrieval</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Execute deep-dive intelligence extraction for a specific employee.
                </Typography>

                <Grid container spacing={3} alignItems="flex-end">
                    <Grid item xs={12} md={4}>
                        <FormControl fullWidth>
                            <InputLabel>Select Employee</InputLabel>
                            <Select
                                value={selectedEmpId}
                                label="Select Employee"
                                onChange={(e) => setSelectedEmpId(e.target.value)}
                            >
                                <MenuItem value="all"><em>All Employees (Bulk)</em></MenuItem>
                                {employees.map(emp => (
                                    <MenuItem key={emp.id} value={emp.id}>{emp.name}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Grid>
                    <Grid item xs={12} md={4}>
                        <FormControl fullWidth>
                            <InputLabel>Report Type</InputLabel>
                            <Select
                                value={specificReportType}
                                label="Report Type"
                                onChange={(e) => setSpecificReportType(e.target.value)}
                            >
                                <MenuItem value="Monthly">Specific Monthly Briefing</MenuItem>
                                <MenuItem value="YTD">Year-To-Date (YTD) Summary</MenuItem>
                                <MenuItem value="Comprehensive">Comprehensive Annual Dossier (12M + YTD)</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>
                    {specificReportType === 'Monthly' && (
                        <Grid item xs={12} md={4}>
                            <FormControl fullWidth>
                                <InputLabel>Target Month</InputLabel>
                                <Select
                                    value={reportMonth}
                                    label="Target Month"
                                    onChange={(e) => setReportMonth(e.target.value)}
                                >
                                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                                        <MenuItem key={i} value={i}>{m}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                    )}
                    <Grid item xs={12} md={specificReportType === 'Monthly' ? 12 : 4}>
                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            startIcon={<PictureAsPdf />}
                            onClick={handleDownload}
                            sx={{ height: '56px', borderRadius: '12px', fontWeight: 700 }}
                        >
                            Generate Intelligence Report
                        </Button>
                    </Grid>
                </Grid>
            </Box>
        );
    };

    // 11. Executive Narrative Summary (AI Pattern)
    const ExecutiveNarrativeSummary = () => {
        const narrative = useMemo(() => {
            const level = monteCarlo.riskLevel;
            const prob = monteCarlo.probDisruption;
            const burnRate = features.featC?.burnRateAccel || 0;
            const spof = features.featB?.spofExposure || 0;

            const highUtilityCount = employees.filter(e => e.used > (e.entitlement * 0.8)).length;
            const currentOnLeave = leaveRecords.filter(l => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                return now.isBetween(s, e, 'day', '[]');
            }).length;

            return {
                today: currentOnLeave,
                highUtility: highUtilityCount,
                level,
                prob: prob.toFixed(1),
                burnRate: (burnRate * 100).toFixed(1),
                spof: (spof * 100).toFixed(1)
            };
        }, [monteCarlo, features, employees, leaveRecords]);

        return (
            <Box>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 1 }}>Executive Narrative Summary</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 4 }}>
                    Automated, data-driven synthesis of workforce intelligence for leadership.
                </Typography>

                <Paper sx={{ p: 4, borderRadius: '24px', bgcolor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                    <Typography variant="h6" sx={{ fontWeight: 800, color: '#1E293B', mb: 3 }}>Strategic Insights - {now.format('MMMM YYYY')}</Typography>

                    <Box sx={{ mb: 4 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#4F46E5', textTransform: 'uppercase', letterSpacing: '1px' }}>Current Workforce Health</Typography>
                        <Typography variant="body1" sx={{ color: '#334155', lineHeight: 1.7 }}>
                            The workforce availability remains stable with **{narrative.today}** employees currently on leave.
                            Overall system risk is currently classified as **{narrative.level}** with a disruption probability of **{narrative.prob}%**.
                            Operational burnout acceleration is tracked at **{narrative.burnRate}%**.
                        </Typography>
                    </Box>

                    <Box sx={{ mb: 4 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#EA580C', textTransform: 'uppercase', letterSpacing: '1px' }}>Identified Risks</Typography>
                        <Box sx={{ pl: 2, borderLeft: '3px solid #FDBA74' }}>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Entitlement Pressure: **{narrative.highUtility}** employees exceeding 80% utilization.</Typography>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Structural Exposure: **{narrative.spof}**% lone-resource (SPOF) exposure detected.</Typography>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Simulation Status: High-Fidelity Monte Carlo stress scan synchronized.</Typography>
                        </Box>
                    </Box>

                    <Divider sx={{ my: 3 }} />
                    <Typography variant="caption" sx={{ fontStyle: 'italic', opacity: 0.6 }}>
                        Generated by TAWASOL Intelligence Engine • {now.format('MMM DD, YYYY HH:mm')}
                    </Typography>
                </Paper>
            </Box>
        );
    };

    // Leave Period Report – month range filter state lives here so it persists across re-renders
    const [lprFromMonth, setLprFromMonth] = useState(dayjs().month());
    const [lprFromYear, setLprFromYear] = useState(dayjs().year());
    const [lprToMonth, setLprToMonth] = useState(dayjs().month());
    const [lprToYear, setLprToYear] = useState(dayjs().year());

    const LeavePeriodReport = () => {
        const today = dayjs();

        const rangeStart = dayjs().year(lprFromYear).month(lprFromMonth).startOf('month');
        const rangeEnd = dayjs().year(lprToYear).month(lprToMonth).endOf('month');

        // Reuse overlap logic identical to the main leaveRecords filter
        const periodRows = useMemo(() => {
            return (allLeaveRecords || []).filter(l => {
                const ls = dayjs(l.startDate);
                const le = dayjs(l.endDate);
                return (ls.isSame(rangeEnd, 'day') || ls.isBefore(rangeEnd)) &&
                    (le.isSame(rangeStart, 'day') || le.isAfter(rangeStart));
            }).map(l => {
                const emp = (employees || []).find(e => String(e.id) === String(l.employeeId));
                const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                const isHourly = lType?.isHourly || String(l.type).toUpperCase().replace(/\s/g, '_') === 'PERSONAL_HOURS' || String(l.type).toUpperCase() === 'PERSONAL';
                const multiplier = lType ? getDeductionValue(lType) : 1;
                const rawDays = isHourly ? null : calculateUsedDays(l.startDate, l.endDate, emp?.type || 'Full-Time', l.type);
                const daysCount = isHourly ? null : Number((rawDays * multiplier).toFixed(2));
                const duration = isHourly ? `${l.duration || 0}h` : `${daysCount}d`;
                const isPast = dayjs(l.startDate).isBefore(today, 'day') || dayjs(l.startDate).isSame(today, 'day');
                const status = String(l.status).toUpperCase() === 'APPROVED' && isPast ? 'Utilized' : 'Planned';
                const typeName = lType?.name || String(l.type).replace(/_/g, ' ');
                const isSameDay = dayjs(l.startDate).isSame(dayjs(l.endDate), 'day') || isHourly;
                const dateLabel = isSameDay
                    ? dayjs(l.startDate).format('DD MMM YYYY')
                    : `${dayjs(l.startDate).format('DD MMM YYYY')} \u2013 ${dayjs(l.endDate).format('DD MMM YYYY')}`;
                return { emp: emp?.name || 'Unknown', typeName, startDate: l.startDate, endDate: l.endDate, duration, daysCount, dateLabel, status, isHourly, raw: l };
            }).sort((a, b) => dayjs(a.startDate).valueOf() - dayjs(b.startDate).valueOf());
        }, [lprFromMonth, lprFromYear, lprToMonth, lprToYear]);

        const months = Array.from({ length: 12 }, (_, i) => dayjs().month(i).format('MMMM'));
        const years = [dayjs().year() - 1, dayjs().year(), dayjs().year() + 1];

        // Period label e.g. "February 2026" or "February – April 2026"
        const isSameMonthYear = lprFromMonth === lprToMonth && lprFromYear === lprToYear;
        const periodLabel = isSameMonthYear
            ? `${months[lprFromMonth]} ${lprFromYear}`
            : `${months[lprFromMonth]}${lprFromYear !== lprToYear ? ' ' + lprFromYear : ''} \u2013 ${months[lprToMonth]} ${lprToYear}`;

        const handleExportPDF = () => {
            try {
                const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
                const pageW = doc.internal.pageSize.getWidth();
                const pageH = doc.internal.pageSize.getHeight();
                const mg = 20;

                // Cover header band — warm cream
                doc.setFillColor(248, 246, 240);
                doc.rect(0, 0, pageW, 46, 'F');
                doc.setDrawColor(180, 145, 80);
                doc.setLineWidth(0.5);
                doc.line(mg, 46, pageW - mg, 46);

                // Title
                doc.setTextColor(25, 25, 25);
                doc.setFontSize(22);
                doc.setFont(undefined, 'bold');
                doc.text('TEAM LEAVE OVERVIEW', pageW / 2, 22, { align: 'center' });

                // Period subtitle
                doc.setFontSize(11);
                doc.setFont(undefined, 'normal');
                doc.setTextColor(80, 70, 50);
                doc.text(periodLabel, pageW / 2, 34, { align: 'center' });

                // Rows
                let y = 60;
                doc.setFontSize(10);

                const addPageHeader = () => {
                    doc.setFillColor(248, 246, 240);
                    doc.rect(0, 0, pageW, 14, 'F');
                    doc.setTextColor(25, 25, 25);
                    doc.setFontSize(9); doc.setFont(undefined, 'bold');
                    doc.text('TEAM LEAVE OVERVIEW (cont.)', pageW / 2, 10, { align: 'center' });
                    y = 24;
                };

                periodRows.forEach((row, idx) => {
                    if (y > pageH - 22) { doc.addPage(); addPageHeader(); }

                    // Employee name — bold left
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(20, 20, 20);
                    doc.setFontSize(10);
                    doc.text(row.emp, mg, y);

                    // Leave type below name — small grey
                    doc.setFont(undefined, 'normal');
                    doc.setFontSize(7.5);
                    doc.setTextColor(120, 110, 90);
                    doc.text(row.typeName, mg, y + 4.5);

                    // Date range centred
                    doc.setFont(undefined, 'normal');
                    doc.setFontSize(9.5);
                    doc.setTextColor(50, 45, 35);
                    doc.text(row.dateLabel, pageW / 2, y + 1, { align: 'center' });

                    // Days badge right of date
                    doc.setFont(undefined, 'bold');
                    doc.setFontSize(8);
                    doc.setTextColor(30, 80, 40);
                    doc.text(row.duration, pageW / 2 + 42, y + 1);

                    // Status pill — far right
                    const pillW = 22; const pillH = 7;
                    const pillX = pageW - mg - pillW; const pillY = y - 5;
                    doc.setFillColor(27, 94, 32);
                    doc.roundedRect(pillX, pillY, pillW, pillH, 3.5, 3.5, 'F');
                    doc.setTextColor(255, 255, 255);
                    doc.setFont(undefined, 'bold');
                    doc.setFontSize(7.5);
                    doc.text(row.status, pillX + pillW / 2, pillY + 4.7, { align: 'center' });

                    // Divider
                    y += 13;
                    doc.setDrawColor(220, 210, 195);
                    doc.setLineWidth(0.25);
                    doc.line(mg, y - 1.5, pageW - mg, y - 1.5);
                });

                // Footer
                doc.setTextColor(160, 150, 130);
                doc.setFontSize(7);
                doc.setFont(undefined, 'normal');
                doc.text(`Generated ${dayjs().format('DD MMM YYYY HH:mm')} \u00b7 TAWASOL Intelligence Engine`, mg, pageH - 8);
                doc.text(`${periodRows.length} record${periodRows.length !== 1 ? 's' : ''}`, pageW - mg, pageH - 8, { align: 'right' });

                doc.save(`Team_Leave_Overview_${periodLabel.replace(/[\s\u2013]/g, '_')}.pdf`);
            } catch (err) {
                console.error('PDF export failed:', err);
                alert('PDF export failed: ' + err.message);
            }
        };

        return (
            <Box>
                {/* ── Filter bar ─────────────────────────────────────────────── */}
                <Paper elevation={0} sx={{ p: 2.5, mb: 3, borderRadius: '16px', bgcolor: '#F8F6F0', border: '1px solid #E8E2D6' }}>
                    <Grid container spacing={2} alignItems="center">
                        <Grid item xs={12} sm="auto">
                            <Typography variant="overline" sx={{ fontWeight: 800, color: '#6B5E3E', letterSpacing: 1.5 }}>PERIOD</Typography>
                        </Grid>
                        <Grid item xs={6} sm={2.5}>
                            <FormControl fullWidth size="small">
                                <InputLabel>From Month</InputLabel>
                                <Select value={lprFromMonth} label="From Month" onChange={e => setLprFromMonth(e.target.value)} sx={{ borderRadius: '10px' }}>
                                    {months.map((m, i) => <MenuItem key={i} value={i}>{m}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={6} sm={1.5}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Year</InputLabel>
                                <Select value={lprFromYear} label="Year" onChange={e => setLprFromYear(e.target.value)} sx={{ borderRadius: '10px' }}>
                                    {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm="auto" sx={{ textAlign: 'center' }}>
                            <Typography sx={{ fontWeight: 700, color: '#9B8A6A', fontSize: '0.9rem' }}>–</Typography>
                        </Grid>
                        <Grid item xs={6} sm={2.5}>
                            <FormControl fullWidth size="small">
                                <InputLabel>To Month</InputLabel>
                                <Select value={lprToMonth} label="To Month" onChange={e => setLprToMonth(e.target.value)} sx={{ borderRadius: '10px' }}>
                                    {months.map((m, i) => <MenuItem key={i} value={i}>{m}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={6} sm={1.5}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Year</InputLabel>
                                <Select value={lprToYear} label="Year" onChange={e => setLprToYear(e.target.value)} sx={{ borderRadius: '10px' }}>
                                    {years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm="auto" sx={{ ml: 'auto', display: 'flex', gap: 1.5, alignItems: 'center' }}>
                            <Chip
                                label={`${periodRows.length} record${periodRows.length !== 1 ? 's' : ''}`}
                                size="small"
                                sx={{ fontWeight: 700, bgcolor: '#EDE8DC', color: '#5C4A20', borderRadius: '8px' }}
                            />
                            <Button
                                variant="contained"
                                size="small"
                                startIcon={<PictureAsPdf />}
                                onClick={handleExportPDF}
                                sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 700, bgcolor: '#1B5E20', '&:hover': { bgcolor: '#154A19' }, boxShadow: 'none' }}
                            >
                                Export PDF
                            </Button>
                        </Grid>
                    </Grid>
                </Paper>

                {/* ── Main card ─────────────────────────────────────────────── */}
                <Paper elevation={0} sx={{ borderRadius: '20px', border: '1px solid #E8E2D6', overflow: 'hidden', bgcolor: '#FDFCFA' }}>
                    {/* Title header */}
                    <Box sx={{ px: 5, pt: 5, pb: 3.5, textAlign: 'center', bgcolor: '#F8F6F0', borderBottom: '1.5px solid #C8A96E' }}>
                        <Typography sx={{ fontSize: '2rem', fontWeight: 900, letterSpacing: '0.1em', color: '#1A1A1A', textTransform: 'uppercase', fontFamily: '"Georgia", serif' }}>
                            Team Leave Overview
                        </Typography>
                        <Typography sx={{ fontSize: '1rem', color: '#6B5E3E', fontWeight: 400, mt: 0.5 }}>
                            {periodLabel}
                        </Typography>
                    </Box>

                    {/* Rows */}
                    {periodRows.length === 0 ? (
                        <Box sx={{ py: 8, textAlign: 'center' }}>
                            <Typography color="textSecondary" sx={{ fontSize: '0.95rem' }}>No leave records found for the selected period.</Typography>
                        </Box>
                    ) : (
                        <Box>
                            {periodRows.map((row, idx) => (
                                <Box key={idx} sx={{
                                    display: 'flex', alignItems: 'center',
                                    px: { xs: 2, sm: 5 }, py: 2.2, gap: 2,
                                    borderBottom: idx < periodRows.length - 1 ? '1px solid #EDE8DC' : 'none',
                                    transition: 'background 0.15s',
                                    '&:hover': { bgcolor: '#F5F2EA' }
                                }}>
                                    {/* Name + type */}
                                    <Box sx={{ flex: '0 0 200px', minWidth: 0 }}>
                                        <Typography sx={{ fontWeight: 800, fontSize: '0.95rem', color: '#1A1A1A', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {row.emp}
                                        </Typography>
                                        <Typography sx={{ fontSize: '0.72rem', color: '#9B8A6A', fontWeight: 500, mt: 0.2 }}>
                                            {row.typeName}
                                        </Typography>
                                    </Box>

                                    {/* Date range */}
                                    <Box sx={{ flex: 1, textAlign: 'center' }}>
                                        <Typography sx={{ fontSize: '0.9rem', color: '#3D3530', fontWeight: 400 }}>
                                            {row.dateLabel}
                                        </Typography>
                                    </Box>

                                    {/* Days badge */}
                                    <Box sx={{ flex: '0 0 68px', textAlign: 'center' }}>
                                        <Chip
                                            label={row.duration}
                                            size="small"
                                            sx={{ fontWeight: 700, fontSize: '0.75rem', bgcolor: '#EDE8DC', color: '#5C4A20', borderRadius: '8px', height: 24, '& .MuiChip-label': { px: 1.5 } }}
                                        />
                                    </Box>

                                    {/* Status pill */}
                                    <Box sx={{ flex: '0 0 90px', textAlign: 'right' }}>
                                        <Chip
                                            label={row.status}
                                            size="small"
                                            sx={{ fontWeight: 700, fontSize: '0.75rem', bgcolor: '#1B5E20', color: '#fff', borderRadius: '20px', height: 26, '& .MuiChip-label': { px: 1.8 } }}
                                        />
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    )}

                    {/* Footer strip */}
                    {periodRows.length > 0 && (
                        <Box sx={{ px: 5, py: 1.8, borderTop: '1px solid #EDE8DC', bgcolor: '#F8F6F0', display: 'flex', justifyContent: 'space-between' }}>
                            <Typography sx={{ fontSize: '0.7rem', color: '#9B8A6A' }}>TAWASOL Workforce Intelligence System</Typography>
                            <Typography sx={{ fontSize: '0.7rem', color: '#9B8A6A' }}>
                                {periodRows.length} leave record{periodRows.length !== 1 ? 's' : ''} · Generated {dayjs().format('DD MMM YYYY')}
                            </Typography>
                        </Box>
                    )}
                </Paper>
            </Box>
        );
    };

    const renderSecondaryNav = () => {
        const reportTabs = [
            { id: 'individual-intel', label: 'Individual Intel', icon: <Assignment /> },
            { id: 'executive-workforce', label: 'Executive Workforce', icon: <Assessment /> },
            { id: 'capacity-risk', label: 'Capacity Risk', icon: <Warning /> },
            { id: 'dept-utilization', label: 'Department Usage', icon: <Group /> },
            { id: 'team-avail', label: 'Team Availability', icon: <DashboardIcon /> },
            { id: 'leave-type', label: 'Leave Types', icon: <AnalyticsIcon /> },
            { id: 'policy-comp', label: 'Policy Compliance', icon: <AssignmentLate /> },
            { id: 'balance-ex', label: 'Balance Exceptions', icon: <Assignment /> },
            { id: 'sla-report', label: 'Approval SLA', icon: <Speed /> },
            { id: 'narrative', label: 'Narrative Summary', icon: <Description /> },
            { id: 'leave-period', label: 'Leave Period Report', icon: <TrendingUp /> },
        ];

        const scrollToSection = (id) => {
            const element = document.getElementById(id);
            if (element) {
                const offset = 100; // Account for sticky header
                const bodyRect = document.body.getBoundingClientRect().top;
                const elementRect = element.getBoundingClientRect().top;
                const elementPosition = elementRect - bodyRect;
                const offsetPosition = elementPosition - offset;

                window.scrollTo({
                    top: offsetPosition,
                    behavior: 'smooth'
                });
            }
        };

        return (
            <Paper sx={{
                height: 'min-content',
                borderRadius: '16px',
                overflow: 'hidden',
                position: 'sticky',
                top: 100,
                display: { xs: 'none', md: 'block' }
            }}>
                <Box sx={{ p: 2, bgcolor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    <Typography variant="overline" sx={{ fontWeight: 800, color: 'text.secondary' }}>Report Sections</Typography>
                </Box>

                {/* Date Filter Controls */}
                <Box sx={{ p: 2, borderBottom: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <FormControl fullWidth size="small">
                        <InputLabel>Period</InputLabel>
                        <Select value={dateRange.period} label="Period" onChange={handlePeriodChange}>
                            <MenuItem value="thisMonth">This Month</MenuItem>
                            <MenuItem value="lastMonth">Last Month</MenuItem>
                            <MenuItem value="ytd">Year to Date</MenuItem>
                            <MenuItem value="custom">Custom Range</MenuItem>
                        </Select>
                    </FormControl>

                    {dateRange.period === 'custom' && (
                        <>
                            <TextField
                                label="From"
                                type="date"
                                size="small"
                                value={dateRange.start}
                                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                                InputLabelProps={{ shrink: true }}
                            />
                            <TextField
                                label="To"
                                type="date"
                                size="small"
                                value={dateRange.end}
                                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                                InputLabelProps={{ shrink: true }}
                            />
                        </>
                    )}
                </Box>

                <List sx={{ p: 0 }}>
                    {reportTabs.map(tab => (
                        <ListItem
                            button
                            key={tab.id}
                            onClick={() => scrollToSection(tab.id)}
                            sx={{
                                py: 1.2,
                                borderLeft: '4px solid transparent',
                                '&:hover': { bgcolor: '#F1F5F9', borderLeft: '4px solid #E2E8F0' }
                            }}
                        >
                            <ListItemIcon sx={{ minWidth: 36, color: 'text.secondary' }}>{tab.icon}</ListItemIcon>
                            <ListItemText primary={tab.label} primaryTypographyProps={{ variant: 'caption', fontWeight: 700 }} />
                        </ListItem>
                    ))}
                </List>
            </Paper>
        );
    };

    const handleGeneratePDFReport = () => {
        try {
            console.log('Generating PDF Report...');
            console.log('Employees:', employees?.length);
            console.log('Leave Records (Filtered):', leaveRecords?.length);

            if (!leaveRecords || leaveRecords.length === 0) {
                alert('No leave records found for the selected period. Report cannot be generated.');
                return;
            }

            const data = {
                employees,
                leaveRecords, // Use filtered records (already aliased in component scope)
                leaveTypes,
                publicHolidays,
                reportPeriod: dateRange.period === 'custom'
                    ? `${dateRange.start} to ${dateRange.end}`
                    : dayjs(dateRange.start).format('MMMM YYYY')
            };
            const generator = new PDFReportGenerator(data);
            generator.generate();
            console.log('PDF Generation initiated.');
        } catch (error) {
            console.error('Failed to generate PDF report:', error);
            alert(`Failed to generate PDF report: ${error.message}`);
        }
    };

    const handleExportExcel = () => {
        try {
            console.log('Exporting Excel...');
            if (!leaveRecords || leaveRecords.length === 0) {
                alert('No leave records to export for this period.');
                return;
            }

            const today = dayjs();
            const workbook = XLSX.utils.book_new();

            // Prepare Master Data Sorted by Date
            const recordsToExport = allLeaveRecords || leaveRecords; // Fallback
            const sortedRecords = [...recordsToExport].sort((a, b) => dayjs(a.startDate).valueOf() - dayjs(b.startDate).valueOf());

            const masterRows = sortedRecords.map((l, index) => {
                const rowNum = index + 2; // 1-based index, skipping header
                const emp = employees.find(e => String(e.id) === String(l.employeeId));
                // Ensure leaveTypes is available, fallback to empty array
                const lTypes = Array.isArray(leaveTypes) ? leaveTypes : [];
                const lType = lTypes.find(t => t.code === l.type);
                const isHourly = lType?.isHourly || String(l.type).toUpperCase().replace(/\s/g, '_') === 'PERSONAL_HOURS' || String(l.type).toUpperCase() === 'PERSONAL';

                const durationVal = isHourly ? (Number(l.duration) || 0) : 0;
                const daysVal = isHourly ? 0 : Number((calculateUsedDays(l.startDate, l.endDate, emp?.type || 'Full-Time') * getDeductionValue(lType)).toFixed(2));

                return {
                    'Employee Name': emp?.name || 'Unknown',
                    'Leave Type': l.type,
                    'Leave Start Date': dayjs(l.startDate).format('DD-MM-YYYY'),
                    'Leave End Date': dayjs(l.endDate).format('DD-MM-YYYY'),
                    'Total Leave Days': daysVal,
                    'Personal Hours Taken': durationVal,
                    'Remaining Leave Balance': { f: `IFERROR(${emp?.entitlement || 30}-SUMIF($A$2:A${rowNum},A${rowNum},$H$2:H${rowNum}), 0)` }, // Entitlement - Running Sum of Days
                    'Remaining Personal Hours': { f: `6-SUMIFS($I$2:I${rowNum},$A$2:A${rowNum},A${rowNum},$J$2:J${rowNum},J${rowNum},$K$2:K${rowNum},K${rowNum})` }, // 6 - Running Sum in Month. WAIT, Columns shifted.
                    // Columns: A=Name, B=Type, C=Start, D=End, E=Days, F=Hours, G=RemLeave, H=RemPers?? No.
                    // Let's explicitly define columns order below via Object keys order or dedicated array.
                    // SheetJS uses Object.keys order usually.
                };
            });

            // Re-map to ensure column order and correct formulas
            const finalMassterRows = masterRows.map((r, i) => {
                const rowNum = i + 2;
                const original = sortedRecords[i];
                return {
                    'Employee Name': r['Employee Name'],
                    'Leave Type': r['Leave Type'],
                    'Leave Start Date': r['Leave Start Date'],
                    'Leave End Date': r['Leave End Date'],
                    'Month': dayjs(original.startDate).format('MMMM'), // Robust: use original date object
                    'Year': dayjs(original.startDate).year(),          // Robust: use original date object
                    'Entitlement': 30, // G (Placeholder, ideally from emp)
                    'Total Leave Days': r['Total Leave Days'],
                    'Personal Hours Taken': r['Personal Hours Taken'],
                    // Formulas using A, E, F, I
                    'Running Leave Days': { f: `SUMIF($A$2:A${rowNum},A${rowNum},$H$2:H${rowNum})` }, // J
                    'Remaining Leave Balance': { f: `G${rowNum}-J${rowNum}` }, // K
                    'Monthly Personal Hours': { f: `SUMIFS($I$2:I${rowNum},$A$2:A${rowNum},A${rowNum},$E$2:E${rowNum},E${rowNum},$F$2:F${rowNum},F${rowNum})` }, // L
                    'Remaining Personal Hours': { f: `6-L${rowNum}` }, // M
                    'Status': { f: `IF(I${rowNum}>3,"⚠️ Single Request > 3h",IF(L${rowNum}>6,"⚠️ Monthly Limit > 6h","OK"))` } // N
                };
            });

            // Fix Entitlement lookup
            finalMassterRows.forEach((r, i) => {
                const original = sortedRecords[i];
                const emp = employees.find(e => String(e.id) === String(original.employeeId));
                r['Entitlement'] = emp?.entitlement || 30;
            });

            const wsMaster = XLSX.utils.json_to_sheet(finalMassterRows);

            // Formatting
            wsMaster['!freeze'] = { xSplit: "A", ySplit: 1 };
            wsMaster['!autofilter'] = { ref: `A1:N${finalMassterRows.length + 1}` };
            wsMaster['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 6 }, { wch: 10 }, { wch: 12 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 25 }];

            XLSX.utils.book_append_sheet(workbook, wsMaster, "Master_Leave_Log");
            XLSX.writeFile(workbook, `Tawasol_Master_Leave_Log_${today.format('YYYY_MM_DD')}.xlsx`);
            console.log('Master Excel Export successful.');










        } catch (error) {
            console.error('Failed to export Excel:', error);
            alert(`Failed to export Excel: ${error.message}`);
        }
    };

    const SectionWrapper = ({ id, children }) => (
        <Box id={id} sx={{ mb: 8, scrollMarginTop: '100px' }}>
            <Paper sx={{ p: 4, borderRadius: '24px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
                {children}
            </Paper>
        </Box>
    );

    return (
        <Box>
            <Box sx={{ mb: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h3" color="textPrimary" sx={{ fontWeight: 900, letterSpacing: '-1.5px', mb: 1 }}>Intelligence Hub</Typography>
                    <Typography variant="h6" color="textSecondary" sx={{ fontWeight: 500, maxWidth: 600 }}>
                        Unified workforce consolidation and operational auditing. All active intelligence protocols are rendered below.
                    </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                        variant="outlined"
                        size="large"
                        startIcon={<Description />}
                        onClick={handleExportExcel}
                        sx={{
                            borderRadius: '16px',
                            textTransform: 'none',
                            fontWeight: 800,
                            px: 4,
                            py: 1.5,
                        }}
                    >
                        Export Intelligence Cockpit
                    </Button>
                    <Button
                        variant="contained"
                        size="large"
                        color="primary"
                        startIcon={<PictureAsPdf />}
                        onClick={handleGeneratePDFReport}
                        sx={{
                            borderRadius: '16px',
                            textTransform: 'none',
                            fontWeight: 800,
                            px: 4,
                            py: 1.5,
                            boxShadow: '0 10px 15px -3px rgba(79, 70, 229, 0.3)'
                        }}
                    >
                        Export Executive PDF
                    </Button>
                </Box>
            </Box>

            <Grid container spacing={4}>
                <Grid item xs={12} md={3}>
                    {renderSecondaryNav()}
                </Grid>
                <Grid item xs={12} md={9}>
                    <SectionWrapper id="individual-intel"><IndividualIntelligenceReport /></SectionWrapper>
                    <SectionWrapper id="executive-workforce"><ExecutiveWorkforceReport /></SectionWrapper>
                    <SectionWrapper id="capacity-risk"><CapacityRiskReport /></SectionWrapper>
                    <SectionWrapper id="leave-trend"><LeaveTrendReport /></SectionWrapper>
                    <SectionWrapper id="dept-utilization"><DepartmentUtilizationReport /></SectionWrapper>
                    <SectionWrapper id="team-avail"><TeamAvailabilityReport /></SectionWrapper>
                    <SectionWrapper id="leave-type"><LeaveTypeReport /></SectionWrapper>
                    <SectionWrapper id="policy-comp"><PolicyComplianceReport /></SectionWrapper>
                    <SectionWrapper id="balance-ex"><BalanceExceptionReport /></SectionWrapper>
                    <SectionWrapper id="sla-report"><ApprovalSLAReport /></SectionWrapper>
                    <SectionWrapper id="narrative"><ExecutiveNarrativeSummary /></SectionWrapper>
                    <SectionWrapper id="leave-period"><LeavePeriodReport /></SectionWrapper>

                    <Paper sx={{ p: 4, textAlign: 'center', borderRadius: '24px', bgcolor: '#F8FAFC', border: '1px dashed #CBD5E1' }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.secondary', mb: 1 }}>End of Intelligence Feed</Typography>
                        <Typography variant="body2" color="textSecondary">All data-driven metrics for the current period have been synthesized.</Typography>
                    </Paper>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Reports;
