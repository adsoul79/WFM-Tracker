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
import * as XLSX from 'xlsx';
import PDFReportGenerator from '../services/pdfReportGenerator';

const Reports = () => {
    const { employees, leaveRecords: allLeaveRecords, leaveTypes, publicHolidays, calculateUsedDays, getDeductionValue } = useAppContext();
    const [activeReport, setActiveReport] = useState('executive-workforce');
    const [dateRange, setDateRange] = useState({
        period: 'thisMonth',
        start: dayjs().startOf('month').format('YYYY-MM-DD'),
        end: dayjs().endOf('month').format('YYYY-MM-DD')
    });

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

    // 10. Executive Narrative Summary (AI Pattern)
    const ExecutiveNarrativeSummary = () => {
        const narrative = useMemo(() => {
            const totalCapacityLostToday = leaveRecords.reduce((acc, l) => {
                const s = dayjs(l.startDate);
                const e = dayjs(l.endDate);
                if (now.isAfter(s.subtract(1, 'day')) && now.isBefore(e.add(1, 'day'))) {
                    const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                    return acc + getDeductionValue(lType);
                }
                return acc;
            }, 0);

            const highUtilityCount = employees.filter(e => e.used > (e.entitlement * 0.8)).length;

            const lateSubmissions = leaveRecords.filter(l => {
                if (!l.submissionDate) return false;
                return dayjs(l.startDate).diff(dayjs(l.submissionDate), 'day') < 7;
            }).length;

            const approvedLeaves = leaveRecords.filter(l => l.approvedAt && l.submissionDate);
            let avgSLA = 0;
            if (approvedLeaves.length > 0) {
                avgSLA = (approvedLeaves.reduce((sum, l) => sum + dayjs(l.approvedAt).diff(dayjs(l.submissionDate), 'hour'), 0) / approvedLeaves.length).toFixed(1);
            }

            return {
                today: Number(totalCapacityLostToday.toFixed(1)),
                highUtility: highUtilityCount,
                lateSubs: lateSubmissions,
                avgSLA
            };
        }, []);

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
                            Overall utilization patterns indicate that **{narrative.highUtility}** individuals have consumed more than 80% of their annual allocation,
                            suggesting possible burnout or the need for capacity re-evaluation in specific units.
                        </Typography>
                    </Box>

                    <Box sx={{ mb: 4 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: '#EA580C', textTransform: 'uppercase', letterSpacing: '1px' }}>Identified Risks</Typography>
                        <Box sx={{ pl: 2, borderLeft: '3px solid #FDBA74' }}>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Entitlement Pressure: **{narrative.highUtility}** employees exceeding 80% utilization.</Typography>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Policy Exceptions: **{narrative.lateSubs}** leaves submitted with less than 7-day notice.</Typography>
                            <Typography variant="body2" sx={{ mb: 1, fontWeight: 600 }}>• Management Latency: Average managerial approval cycle is **{narrative.avgSLA}** hours.</Typography>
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

    const renderSecondaryNav = () => {
        const reportTabs = [
            { id: 'executive-workforce', label: 'Executive Workforce', icon: <Assessment /> },
            { id: 'capacity-risk', label: 'Capacity Risk', icon: <Warning /> },
            { id: 'leave-trend', label: 'Leave Trends', icon: <TrendingUp /> },
            { id: 'dept-utilization', label: 'Department Usage', icon: <Group /> },
            { id: 'team-avail', label: 'Team Availability', icon: <DashboardIcon /> },
            { id: 'leave-type', label: 'Leave Types', icon: <AnalyticsIcon /> },
            { id: 'policy-comp', label: 'Policy Compliance', icon: <AssignmentLate /> },
            { id: 'balance-ex', label: 'Balance Exceptions', icon: <Assignment /> },
            { id: 'sla-report', label: 'Approval SLA', icon: <Speed /> },
            { id: 'narrative', label: 'Narrative Summary', icon: <Description /> },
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

            // --- SHEET 1: LeaveData (Raw Historical Fidelity) ---
            // use 'leaveRecords' which is now filtered
            const leaveDataRows = leaveRecords.map(l => {
                const emp = employees.find(e => String(e.id) === String(l.employeeId));
                const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                const isHourly = lType?.isHourly || String(l.type).toUpperCase().replace(/\s/g, '_') === 'PERSONAL_HOURS' || String(l.type).toUpperCase() === 'PERSONAL';

                return {
                    'Employee_Name': emp?.name || 'Unknown',
                    'ID': emp?.id || 'N/A',
                    'Department': emp?.role || 'Tawasol', // Using role as Dept for this context
                    'Type': l.type,
                    'Start_Date': l.startDate,
                    'End_Date': l.endDate,
                    'Duration': isHourly ? `${l.duration || 0}h` : '1 Day',
                    'Days': isHourly ? 0 : Number((calculateUsedDays(l.startDate, l.endDate, emp?.type || 'Full-Time') * getDeductionValue(lType)).toFixed(2)),
                    'Status': l.status
                };
            });
            const wsData = XLSX.utils.json_to_sheet(leaveDataRows);

            // --- SHEET 2: EmployeeSummary (Comprehensive Balance Sheet) ---
            const empSummaryRows = employees.map(emp => {
                // Calculate Status
                const usage = emp.entitlement > 0 ? (emp.used / emp.entitlement) * 100 : 0;
                let status = 'Healthy';
                if (usage > 75) status = 'High Usage';
                if (usage > 90) status = 'Critical';

                // Calculate Personal Hours (YTD) - Scan ALL records
                const personalHours = allLeaveRecords
                    .filter(l => String(l.employeeId) === String(emp.id) && l.status === 'Approved')
                    .reduce((sum, l) => {
                        const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                        const isHourly = lType?.isHourly || String(l.type).toUpperCase().replace(/\s/g, '_') === 'PERSONAL_HOURS' || String(l.type).toUpperCase() === 'PERSONAL';
                        return isHourly ? sum + (Number(l.duration) || 0) : sum;
                    }, 0);

                return {
                    'Employee Name': emp.name,
                    'ID': emp.id,
                    'Department': emp.role || 'Staff',
                    'Entitlement (Days)': emp.entitlement,
                    'Days Used': Number((emp.used || 0).toFixed(2)),
                    'Personal Hours Used': `${personalHours}h`,
                    'Remaining Balance': Number(((emp.entitlement || 0) - (emp.used || 0)).toFixed(2)),
                    'Utilization %': `${usage.toFixed(1)}%`,
                    'Alert Status': status
                };
            });
            const wsSummary = XLSX.utils.json_to_sheet(empSummaryRows);

            // --- SHEET 3: Calculations (The Engine Room) ---
            const calculationsAOA = [
                ['Reference', 'Value', 'Category', 'Count'],
                ['Today', today.format('YYYY-MM-DD'), 'Total Employees', employees.length],
                ['', '', '', ''],
                ['Leave Type Filter', 'Total Days', 'Department Filter', 'Total Days'],
                ['Annual', '', 'Engineering', ''],
                ['Sick', '', 'Sales', ''],
                ['Parental', '', 'Marketing', ''],
                ['Unpaid', '', 'HR', ''],
                ['Bereavement', '', 'Finance', ''],
                ['Training', '', 'Operations', '']
            ];
            const wsCalc = XLSX.utils.aoa_to_sheet(calculationsAOA);

            // --- SHEET 3: Dashboard (The Executive Cockpit) ---
            const wsDash = XLSX.utils.aoa_to_sheet([['TAWASOL - WORKFORCE INTELLIGENCE COCKPIT (V4)']]);

            // Row 3: KPI Headers
            XLSX.utils.sheet_add_aoa(wsDash, [['ACTIVE LEAVES', '', 'TOTAL LEAVE DAYS', '', 'AVG LEAVE/EMP', '', '% ON LEAVE', '', 'HIGH RISK ALERTS']], { origin: 'A3' });

            // Row 4: KPI Values (Formulas)
            wsDash['A4'] = { f: `SUMPRODUCT((LeaveData!$E$2:$E$1000<=Calculations!$B$2)*(LeaveData!$F$2:$F$1000>=Calculations!$B$2))` };
            wsDash['C4'] = { f: `SUM(LeaveData!$H$2:$H$1000)` };
            wsDash['E4'] = { f: `ROUND(C4/Calculations!$D$2,1)` };
            wsDash['G4'] = { f: `TEXT(A4/Calculations!$D$2,"0%")` };
            wsDash['I4'] = { f: `SUMPRODUCT((COUNTIF(LeaveData!$A$2:$A$1000,LeaveData!$A$2:$A$1000)>=5)*1/COUNTIF(LeaveData!$A$2:$A$1000,LeaveData!$A$2:$A$1000))` };

            // --- Chart Data Ranges (Strategic Intelligence) ---
            // 1. Leave Type Distribution (B10:C16)
            const leaveTypesList = ['Annual', 'Sick', 'Parental', 'Unpaid', 'Bereavement', 'Training'];
            const leaveTypeData = leaveTypesList.map(t => [t, { f: `SUMIF(LeaveData!$D$2:$D$1000,"${t}",LeaveData!$H$2:$H$1000)` }]);
            XLSX.utils.sheet_add_aoa(wsDash, [['TYPE', 'DAYS'], ...leaveTypeData], { origin: 'B10' });

            // 2. Department Distribution (E10:F16)
            const departments = ['Engineering', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations'];
            const deptData = departments.map(d => [d, { f: `SUMIF(LeaveData!$C$2:$C$1000,"${d}",LeaveData!$H$2:$H$1000)` }]);
            XLSX.utils.sheet_add_aoa(wsDash, [['DEPT', 'DAYS'], ...deptData], { origin: 'E10' });

            // 3. Risk Tier Distribution (K10:L13)
            XLSX.utils.sheet_add_aoa(wsDash, [
                ['TIER', 'COUNT'],
                ['Stable', { f: `COUNTIF(G26:G1000,"Stable")` }],
                ['Monitor', { f: `COUNTIF(G26:G1000,"Monitor")` }],
                ['Intervention', { f: `COUNTIF(G26:G1000,"Intervention")` }]
            ], { origin: 'K10' });

            // --- Strategic Risk Profiling Table (B25:H50) ---
            XLSX.utils.sheet_add_aoa(wsDash, [['--- STRATEGIC RISK PROFILING ---']], { origin: 'B24' });
            XLSX.utils.sheet_add_aoa(wsDash, [['Employee Name', 'Dept', 'Total Days', 'Leave Count', 'Avg Length', 'Risk Score', 'Risk Tier', 'Recommendation']], { origin: 'B25' });

            employees.forEach((emp, index) => {
                const rowNum = 26 + index;
                // Use filtered filteredLeaveRecords for consistency with other reports, or raw leaveRecords?
                // "Cockpit" usually implies current status, but filtered is better if user selected a period.
                const empLeaves = leaveRecords.filter(l => String(l.employeeId) === String(emp.id) && l.status === 'Approved');
                const totalDays = empLeaves.reduce((sum, l) => {
                    const lType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === l.type);
                    const isHourly = lType?.isHourly || String(l.type).toUpperCase().replace(/\s/g, '_') === 'PERSONAL_HOURS' || String(l.type).toUpperCase() === 'PERSONAL';
                    if (isHourly) return sum;

                    const multiplier = getDeductionValue(lType);
                    return sum + (calculateUsedDays(l.startDate, l.endDate, emp.type) * multiplier);
                }, 0);
                const count = empLeaves.length;
                const avg = count > 0 ? (totalDays / count).toFixed(1) : 0;

                XLSX.utils.sheet_add_aoa(wsDash, [[
                    emp.name,
                    emp.role,
                    totalDays,
                    count,
                    avg,
                    "Risk Score Pending",
                    "Risk Tier Pending",
                    "Recommendation Pending"
                ]], { origin: `B${rowNum}` });
            });

            // --- Assemble Workbook ---
            XLSX.utils.book_append_sheet(workbook, wsDash, "Dashboard");
            XLSX.utils.book_append_sheet(workbook, wsSummary, "Employee_Summary");
            XLSX.utils.book_append_sheet(workbook, wsData, "LeaveData");
            XLSX.utils.book_append_sheet(workbook, wsCalc, "Calculations");

            // Styling hints (Column widths)
            if (wsDash['!cols'] === undefined) wsDash['!cols'] = [];
            wsDash['!cols'] = [{ wch: 2 }, { wch: 25 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 30 }];

            if (wsSummary['!cols'] === undefined) wsSummary['!cols'] = [];
            wsSummary['!cols'] = [{ wch: 25 }, { wch: 10 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }];

            if (wsData['!cols'] === undefined) wsData['!cols'] = [];
            wsData['!cols'] = [{ wch: 25 }, { wch: 10 }, { wch: 20 }, { wch: 15 }, { wch: 15 }, { wch: 15 }, { wch: 10 }, { wch: 10 }, { wch: 12 }];

            XLSX.writeFile(workbook, `Tawasol_Workforce_Intelligence_Cockpit_v4_${today.format('YYYY_MM_DD')}.xlsx`);
            console.log('Excel Export successful.');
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
