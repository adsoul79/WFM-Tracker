import React, { useState, useMemo } from 'react';
import { Grid, Typography, Box, Paper, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Divider, FormControl, InputLabel, Select, DialogContentText, Chip } from '@mui/material';
import { DataObject, CloudDone, CloudSync, CloudOff, SyncProblem } from '@mui/icons-material';
import KPICard from '../components/KPICard';
import EmployeeCard from '../components/EmployeeCard';
import LeaveTimeline from '../components/LeaveTimeline';
import LeaveHistoryDialog from '../components/LeaveHistoryDialog';
import AI_WorkforceVelocity from '../components/AI_WorkforceVelocity';
import AI_CoverageEquilibrium from '../components/AI_CoverageEquilibrium';
import AI_RetentionSignal from '../components/AI_RetentionSignal';
import AI_AnomalyNeuralLink from '../components/AI_AnomalyNeuralLink';
import AI_EfficiencyFrontier from '../components/AI_EfficiencyFrontier';
import { useAppContext } from '../context/AppContext';
import { useAIEngine } from '../hooks/useAIEngine';
import dayjs from 'dayjs';
import PDFReportGenerator from '../services/pdfReportGenerator';
import DecisionIntelligenceTool from '../components/DecisionIntelligenceTool';
// Analytics removed

const Dashboard = () => {
    const { employees, setEmployees, leaveRecords, setLeaveRecords, currentUser, publicHolidays, isAdminMode, addEmployee, updateEmployee, removeEmployee, addLeave, updateLeave, removeLeave, updateHoliday, addHoliday, removeHoliday, leaveTypes, checkLeaveOverlap, isHoliday, syncStatus, refreshData, calculateUsedDays } = useAppContext();
    const { awrs, monteCarlo, riskColors } = useAIEngine();
    const [openAddEmp, setOpenAddEmp] = useState(false);
    const [openEditEmp, setOpenEditEmp] = useState(false);
    const [openAddLeave, setOpenAddLeave] = useState(false);
    const [openEditLeave, setOpenEditLeave] = useState(false);
    const [openHistory, setOpenHistory] = useState(false);
    const [selectedEmp, setSelectedEmp] = useState(null);

    const [newEmp, setNewEmp] = useState({ name: '', entitlement: 30, type: 'Full-Time', workPattern: '5-day', status: 'Active', joinDate: dayjs().format('YYYY-MM-DD') });
    const [editEmp, setEditEmp] = useState({ id: null, name: '', entitlement: 30, type: 'Full-Time', workPattern: '5-day', status: 'Active', joinDate: '' });
    const [newLeave, setNewLeave] = useState({ type: 'ANNUAL', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD'), duration: '', startTime: '', endTime: '' });
    const [editLeave, setEditLeave] = useState({ id: null, type: 'Annual', startDate: '', endDate: '' });

    // Report Control Modal State
    const [openReportModal, setOpenReportModal] = useState(false);
    const [reportSettings, setReportSettings] = useState({
        month: dayjs().month(), // 0-indexed
        year: dayjs().year(),
        type: 'MONTHLY',
        compare: false
    });

    // KPIs with trend calculation
    const today = dayjs();
    const lastWeek = today.subtract(7, 'days');

    const isHolidayOrWeekend = (date, employeeType = 'Full-Time') => {
        if (employeeType === 'Outsource') return false; // Outsource includes weekends
        const d = dayjs(date);
        const dayOfWeek = d.day();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        return isWeekend || isHoliday(d);
    };

    const awayToday = leaveRecords.filter(l => {
        const start = dayjs(l.startDate);
        const end = dayjs(l.endDate);
        if (!today.isAfter(start.subtract(1, 'day')) || !today.isBefore(end.add(1, 'day'))) return false;

        const emp = employees.find(e => String(e.id) === String(l.employeeId));
        return !isHolidayOrWeekend(today, emp?.type);
    });

    const awayLastWeek = leaveRecords.filter(l => {
        const start = dayjs(l.startDate);
        const end = dayjs(l.endDate);
        if (!lastWeek.isAfter(start.subtract(1, 'day')) || !lastWeek.isBefore(end.add(1, 'day'))) return false;

        const emp = employees.find(e => String(e.id) === String(l.employeeId));
        if (emp?.type === 'Outsource') return true;
        return !isHolidayOrWeekend(lastWeek);
    });

    const awayNames = (Array.isArray(awayToday) ? awayToday : [])
        .map(l => (Array.isArray(employees) ? employees : []).find(e => String(e.id) === String(l.employeeId))?.name)
        .filter(Boolean)
        .join(', ') || 'Nobody';
    const awayTrend = awayLastWeek.length > 0 ? Math.round(((awayToday.length - awayLastWeek.length) / awayLastWeek.length) * 100) : 0;

    const teamCoverage = employees.length > 0 ? Math.round(((employees.length - awayToday.length) / employees.length) * 100) : 100;
    const teamCoverageLastWeek = employees.length > 0 ? Math.round(((employees.length - awayLastWeek.length) / employees.length) * 100) : 100;
    const coverageTrend = teamCoverageLastWeek > 0 ? Math.round(((teamCoverage - teamCoverageLastWeek) / teamCoverageLastWeek) * 100) : 0;

    // Calculate Peak Absence Day with percentage
    const dateCounts = {};
    leaveRecords.forEach(l => {
        let start = dayjs(l.startDate);
        const end = dayjs(l.endDate);
        const emp = employees.find(e => String(e.id) === String(l.employeeId));

        while (start.isBefore(end) || start.isSame(end)) {
            const d = start.format('YYYY-MM-DD');
            const skip = isHolidayOrWeekend(start, emp?.type);

            if (!skip) {
                dateCounts[d] = (dateCounts[d] || 0) + 1;
            }
            start = start.add(1, 'day');
        }
    });
    const peakDayEntry = Object.entries(dateCounts).length > 0
        ? Object.entries(dateCounts).reduce((a, b) => (dateCounts[a[0]] || 0) > (dateCounts[b[0]] || 0) ? a : b, ['N/A', 0])
        : ['N/A', 0];
    const peakDay = peakDayEntry[0];
    const peakDayCount = peakDayEntry[1];
    const peakDayPercent = employees.length > 0 ? Math.round((peakDayCount / employees.length) * 100) : 0;

    // Alert status with count
    const alertStatus = teamCoverage > 80 ? 'Stable' : teamCoverage > 60 ? 'Watch' : 'Critical';
    const alertColor = alertStatus === 'Stable' ? '#16A34A' : alertStatus === 'Watch' ? '#F59E0B' : '#DC2626';

    // Count policy risks
    const policyRisks = useMemo(() => {
        let count = 0;
        employees.forEach(emp => {
            const usagePercent = (emp.used / emp.entitlement) * 100;
            if (usagePercent >= 75) count++;
            if (emp.type === 'Outsource') {
                const currentMonth = today.format('YYYY-MM');
                const monthlyLeaves = leaveRecords.filter(l => {
                    if (String(l.employeeId) !== String(emp.id)) return false;
                    return dayjs(l.startDate).format('YYYY-MM') === currentMonth;
                });
                if (monthlyLeaves.length >= 5) count++;
            }
        });
        return count;
    }, [employees, leaveRecords, today]);

    // Coverage color logic
    const getCoverageColor = () => {
        if (teamCoverage >= 90) return '#16A34A';
        if (teamCoverage >= 80) return '#F59E0B';
        return '#DC2626';
    };

    const handleAddLeave = async () => {
        // Universal Hourly Check Logic - Check this FIRST
        const checkIsHourly = (type) => {
            const normalized = String(type || '').toUpperCase().replace(/\s/g, '_');
            const typeObj = (leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized);
            return normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!typeObj?.isHourly;
        };

        const isPersonalHours = checkIsHourly(newLeave.type);

        // Skip overlap check for Personal Hours (they can have multiple entries per day)
        if (!isPersonalHours && checkLeaveOverlap(selectedEmp.id, newLeave.startDate, newLeave.endDate, newLeave.type)) {
            alert('This employee already has leave booked for this period. Please choose different dates.');
            return;
        }

        if (isPersonalHours) {
            // Time Input Validation
            if (!newLeave.startTime || !newLeave.endTime) {
                alert('Please select Calculate Time First.');
                return;
            }

            const start = dayjs(`2000-01-01 ${newLeave.startTime}`);
            const end = dayjs(`2000-01-01 ${newLeave.endTime}`);

            if (end.isSameOrBefore(start)) {
                alert('End time must be after Start time.');
                return;
            }

            const duration = parseFloat(end.diff(start, 'hour', true).toFixed(2));

            if (isNaN(duration) || duration <= 0) {
                alert('Invalid duration calculated.');
                return;
            }
            if (duration > 3) {
                alert(`Personal Hours cannot exceed 3 hours per day. (Selected: ${duration}h)`);
                return;
            }

            // Monthly Limit Check (Max 6 hours)
            const currentMonth = dayjs(newLeave.startDate).format('YYYY-MM');
            const existingPersonalLeaves = leaveRecords.filter(l => {
                return String(l.employeeId) === String(selectedEmp.id) &&
                    checkIsHourly(l.type) &&
                    dayjs(l.startDate).format('YYYY-MM') === currentMonth;
            });
            const usedHours = existingPersonalLeaves.reduce((sum, l) => sum + (Number(l.duration) || 0), 0);

            if (usedHours + duration > 6) {
                alert(`Monthly limit exceeded. You have used ${usedHours} hours this month. Adding ${duration} hours would exceed the 6-hour limit.`);
                return;
            }
            // Personal Permission is always single day
            newLeave.endDate = newLeave.startDate;
            newLeave.duration = String(duration);
        } else {
            // Standard Leave Validation: Ensure at least one working day if Full-Time
            const workingDays = calculateUsedDays(newLeave.startDate, newLeave.endDate, selectedEmp.type);
            if (selectedEmp.type !== 'Outsource' && workingDays === 0) {
                alert('The selected date range contains no working days (e.g., falls entirely on a weekend or public holiday). Please adjust the dates.');
                return;
            }
        }

        addLeave(selectedEmp.id, newLeave.type, newLeave.startDate, newLeave.endDate, isPersonalHours ? newLeave.duration : null, isPersonalHours ? newLeave.startTime : null, isPersonalHours ? newLeave.endTime : null);

        // Send Teams notification (async, non-blocking)
        try {
            const response = await fetch('/api/notify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    employeeName: selectedEmp.name,
                    leaveType: newLeave.type,
                    startDate: newLeave.startDate,
                    endDate: newLeave.endDate,
                    duration: newLeave.type === 'PERSONAL' ? `${newLeave.duration} hours` : null
                })
            });

            if (response.ok) {
                console.log('[Teams] Notification sent successfully');
            } else {
                const error = await response.json();
                console.warn('[Teams] Notification failed:', error);
            }
        } catch (error) {
            console.error('[Teams] Notification error:', error);
            // Don't block UI on notification failure
        }

        setNewLeave({ type: 'ANNUAL', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD'), duration: '', startTime: '', endTime: '' });
        setOpenAddLeave(false);
    };

    const handleAddEmployee = () => {
        addEmployee(newEmp.name, newEmp.entitlement, newEmp.type, newEmp.workPattern, newEmp.joinDate, newEmp.status);
        setNewEmp({ name: '', entitlement: 30, type: 'Full-Time', workPattern: '5-day', status: 'Active', joinDate: dayjs().format('YYYY-MM-DD') });
        setOpenAddEmp(false);
    };

    const handleEditEmployee = () => {
        updateEmployee(editEmp.id, {
            name: editEmp.name,
            entitlement: editEmp.entitlement,
            type: editEmp.type,
            workPattern: editEmp.workPattern,
            status: editEmp.status,
            joinDate: editEmp.joinDate
        });
        setOpenEditEmp(false);
    };



    const handleDownloadAgentReport = (employee) => {
        setSelectedEmp(employee);
        setOpenReportModal(true);
    };

    const executePDFReport = () => {
        try {
            const reportData = {
                employees,
                leaveRecords,
                leaveTypes,
                publicHolidays,
                settings: reportSettings
            };
            const generator = new PDFReportGenerator(reportData);
            generator.generateAgentReport(selectedEmp.id, reportSettings);
            setOpenReportModal(false);
        } catch (error) {
            console.error('Error generating agent report:', error);
            alert(`Error: ${error.message}`);
        }
    };

    const handleGenerateDummyData = () => {
        if (!window.confirm('This will replace ALL CURRENT DATA (employees and leaves) with a fresh dummy workforce and history. Continue?')) {
            return;
        }

        try {
            // 1. Generate fresh employees
            const newEmployees = generateDummyEmployees();

            // 2. Generate leave records for these new employees
            const newLeaveRecords = generateDummyLeaveData(newEmployees, leaveTypes);

            // 3. Sync used days
            const syncedEmployees = updateEmployeeUsedDays(newEmployees, newLeaveRecords, leaveTypes, publicHolidays);

            // 4. Update the global state entirely
            setEmployees(syncedEmployees);
            setLeaveRecords(newLeaveRecords);

            alert(`Success! Generated a fresh workforce of ${syncedEmployees.length} employees with ${newLeaveRecords.length} leave records.`);
        } catch (error) {
            console.error('Error generating dummy data:', error);
            alert('Error generating dummy data. Please try again.');
        }
    };

    return (
        <Box>

            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} md={8}>
                    <Box sx={{ pb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box>
                            <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800, mb: 0.5 }}>TAWASOL Intelligence Tracker</Typography>
                            <Typography variant="body2" color="textSecondary">Executive Management & Workforce Insights</Typography>
                        </Box>

                        {/* Sync Status Badge */}
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {syncStatus === 'synced' && <Chip icon={<CloudDone />} label="Cloud Synced" color="success" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}
                            {syncStatus === 'syncing' && <Chip icon={<CloudSync />} label="Syncing..." color="primary" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}
                            {syncStatus === 'error' && <Chip icon={<SyncProblem />} label="Sync Error" color="error" size="small" variant="outlined" sx={{ borderRadius: '6px' }} onClick={refreshData} />}
                            {syncStatus === 'local-only' && <Chip icon={<CloudOff />} label="Local Mode" color="default" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}
                            <Button size="small" onClick={refreshData} sx={{ minWidth: 'auto', p: 0.5, color: 'text.secondary' }}><DataObject sx={{ fontSize: 18 }} /></Button>
                        </Box>
                    </Box>

                    {/* Advanced AI Vision Suite Row */}
                    <Typography variant="h6" sx={{ mb: 2, fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 1 }}>
                        <DataObject sx={{ color: '#4F46E5' }} /> Advanced AI <span style={{ color: '#4F46E5' }}>Vision Suite</span>
                    </Typography>
                    <Box sx={{
                        display: 'grid',
                        gridTemplateColumns: {
                            xs: '1fr',
                            sm: 'repeat(2, 1fr)',
                            md: 'repeat(5, 1fr)'
                        },
                        gap: 2.5,
                        mb: 4,
                        p: 0.5, // Added padding to contain effects
                        overflow: 'hidden', // Ensure nothing bleeds out
                        '& > *': { height: '100%' }
                    }}>
                        <AI_WorkforceVelocity />
                        <AI_CoverageEquilibrium />
                        <AI_RetentionSignal />
                        <AI_EfficiencyFrontier />
                        <AI_AnomalyNeuralLink />
                    </Box>

                    {/* AI Risk Intelligence Brief */}
                    <Paper sx={{ p: 2.5, mb: 4, borderRadius: '16px', border: '1px solid #F1F5F9', bgcolor: '#F8FAFC', position: 'relative', overflow: 'hidden' }}>
                        <Box sx={{ position: 'absolute', top: 0, right: 0, width: '150px', height: '100%', bgcolor: riskColors[monteCarlo.riskLevel.toLowerCase()], opacity: 0.03, clipPath: 'polygon(20% 0%, 100% 0%, 100% 100%, 0% 100%)' }} />

                        <Grid container spacing={3} alignItems="center">
                            <Grid item xs={12} sm={4}>
                                <Typography variant="caption" sx={{ fontWeight: 800, color: '#64748B', display: 'block', mb: 0.5 }}>GLOBAL RISK SCORE (AWRS)</Typography>
                                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                                    <Typography variant="h3" sx={{ fontWeight: 900, color: riskColors[monteCarlo.riskLevel.toLowerCase()] }}>
                                        {(awrs * 100).toFixed(1)}%
                                    </Typography>
                                    <Chip
                                        label={monteCarlo.riskLevel}
                                        size="small"
                                        sx={{ bgcolor: riskColors[monteCarlo.riskLevel.toLowerCase()], color: '#FFF', fontWeight: 900, height: 20, fontSize: '0.65rem' }}
                                    />
                                </Box>
                            </Grid>
                            <Grid item xs={12} sm={8}>
                                <Box sx={{ display: 'flex', gap: 4 }}>
                                    <Box>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#94A3B8', display: 'block' }}>SIMULATION CONFIDENCE</Typography>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#1E293B' }}>High-Fidelity (1k Iterations)</Typography>
                                    </Box>
                                    <Box>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#94A3B8', display: 'block' }}>DISRUPTION PROBABILITY</Typography>
                                        <Typography variant="subtitle1" sx={{ fontWeight: 800, color: monteCarlo.probDisruption > 30 ? riskColors.critical : '#1E293B' }}>
                                            {monteCarlo.probDisruption.toFixed(1)}%
                                        </Typography>
                                    </Box>
                                </Box>
                            </Grid>
                        </Grid>
                    </Paper>

                    {/* Timeline Section */}
                    <Box sx={{ mb: 4 }}>
                        <LeaveTimeline employees={employees} leaveRecords={leaveRecords} />
                    </Box>

                    {/* Team Overview Section */}
                    <Box sx={{ mb: 4 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>Team Overview</Typography>
                            {isAdminMode && (
                                <Button
                                    variant="contained"
                                    color="secondary"
                                    size="small"
                                    onClick={() => setOpenAddEmp(true)}
                                    sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                                >
                                    Add New Employee
                                </Button>
                            )}
                        </Box>
                        <Grid container spacing={3}>
                            {(Array.isArray(employees) ? employees : []).map(emp => (
                                <Grid item xs={12} sm={6} md={4} key={emp.id}>
                                    <EmployeeCard
                                        employee={emp}
                                        leaveRecords={leaveRecords}
                                        isAdminMode={isAdminMode}
                                        onAddLeave={(e) => {
                                            setSelectedEmp(e);
                                            // Ensure clean slate with today's date and default to ANNUAL
                                            setNewLeave({
                                                type: 'ANNUAL',
                                                startDate: dayjs().format('YYYY-MM-DD'),
                                                endDate: dayjs().format('YYYY-MM-DD'),
                                                duration: ''
                                            });
                                            setOpenAddLeave(true);
                                        }}
                                        onHistory={(e) => { setSelectedEmp(e); setOpenHistory(true); }}
                                        onEdit={(e) => { setEditEmp({ id: e.id, name: e.name, entitlement: e.entitlement, type: e.type, team: e.team, workPattern: e.workPattern, status: e.status || 'Active', joinDate: e.joinDate }); setOpenEditEmp(true); }}
                                        onDelete={(e) => { if (window.confirm(`Delete ${e.name}? This will also remove all their leave records.`)) removeEmployee(e.id); }}
                                        onDownloadReport={handleDownloadAgentReport}
                                    />
                                </Grid>
                            ))}
                        </Grid>
                    </Box>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Box sx={{ position: 'sticky', top: 24 }}>
                        <DecisionIntelligenceTool />
                    </Box>
                </Grid>
            </Grid>

            {/* Dialogs */}
            <Dialog
                open={openAddEmp}
                onClose={() => setOpenAddEmp(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: '12px' } }}
            >
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Add New Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField fullWidth label="Name" margin="normal" value={newEmp.name} onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })} required sx={{ mb: 2 }} />
                    <TextField select fullWidth label="Status" margin="normal" value={newEmp.status} onChange={(e) => setNewEmp({ ...newEmp, status: e.target.value })} sx={{ mb: 2 }}>
                        <MenuItem value="Active">Active</MenuItem>
                        <MenuItem value="Inactive">Inactive</MenuItem>
                    </TextField>
                    <TextField select fullWidth label="Employee Type" margin="normal" value={newEmp.type} onChange={(e) => setNewEmp({ ...newEmp, type: e.target.value })} sx={{ mb: 2 }}>
                        <MenuItem value="Full-Time">Full-Time (Mon-Fri)</MenuItem>
                        <MenuItem value="Outsource">Outsource (Calendar Wise)</MenuItem>
                    </TextField>
                    <TextField fullWidth label="Annual Leave Entitlement" margin="normal" type="number" value={newEmp.entitlement} onChange={(e) => setNewEmp({ ...newEmp, entitlement: e.target.value })} inputProps={{ min: 0, max: 365 }} sx={{ mb: 2 }} />
                    <TextField fullWidth label="Join Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={newEmp.joinDate} onChange={(e) => setNewEmp({ ...newEmp, joinDate: e.target.value })} />
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 1 }}>
                    <Button onClick={() => setOpenAddEmp(false)} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                    <Button variant="contained" onClick={handleAddEmployee} disabled={!newEmp.name} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>Add</Button>
                </DialogActions>
            </Dialog>

            {/* Other Dialogs (Edit, Add Leave, History) - Condensed for space */}
            <Dialog open={openEditEmp} onClose={() => setOpenEditEmp(false)}>
                <DialogTitle>Edit Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField fullWidth label="Name" margin="normal" value={editEmp.name} onChange={(e) => setEditEmp({ ...editEmp, name: e.target.value })} />
                    <TextField select fullWidth label="Status" margin="normal" value={editEmp.status} onChange={(e) => setEditEmp({ ...editEmp, status: e.target.value })}><MenuItem value="Active">Active</MenuItem><MenuItem value="Inactive">Inactive</MenuItem></TextField>
                    <TextField fullWidth label="Join Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={editEmp.joinDate} onChange={(e) => setEditEmp({ ...editEmp, joinDate: e.target.value })} />
                </DialogContent>
                <DialogActions><Button onClick={() => setOpenEditEmp(false)}>Cancel</Button><Button variant="contained" onClick={handleEditEmployee}>Save</Button></DialogActions>
            </Dialog>

            <Dialog
                open={openAddLeave}
                onClose={() => {
                    setOpenAddLeave(false);
                    setNewLeave({ type: 'ANNUAL', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD'), duration: '' });
                }}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: '12px' } }}
            >
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Add Leave for {selectedEmp?.name}</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField select fullWidth label="Leave Type" margin="normal" value={newLeave.type} onChange={(e) => setNewLeave({ ...newLeave, type: e.target.value })} sx={{ mb: 2 }}>
                        {(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => (
                            <MenuItem key={type.code} value={type.code}>{type.name}</MenuItem>
                        ))}
                    </TextField>
                    {(() => {
                        const checkIsHourly = (type) => {
                            const normalized = String(type || '').toUpperCase().replace(/\s/g, '_');
                            const typeObj = (leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized);
                            return normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!typeObj?.isHourly;
                        };
                        const isHourly = checkIsHourly(newLeave.type);

                        if (isHourly) {
                            return (
                                <>
                                    <TextField
                                        fullWidth
                                        label="Date"
                                        margin="normal"
                                        type="date"
                                        InputLabelProps={{ shrink: true }}
                                        value={newLeave.startDate}
                                        onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                                        sx={{ mb: 2 }}
                                    />
                                    <Grid container spacing={2}>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Clock From"
                                                type="time"
                                                InputLabelProps={{ shrink: true }}
                                                value={newLeave.startTime}
                                                onChange={(e) => {
                                                    const start = e.target.value;
                                                    const end = newLeave.endTime;
                                                    let duration = '';
                                                    if (start && end) {
                                                        const diff = dayjs(`2000-01-01 ${end}`).diff(dayjs(`2000-01-01 ${start}`), 'hour', true);
                                                        duration = diff > 0 ? diff.toFixed(1) : '';
                                                    }
                                                    setNewLeave({ ...newLeave, startTime: start, duration });
                                                }}
                                            />
                                        </Grid>
                                        <Grid item xs={6}>
                                            <TextField
                                                fullWidth
                                                label="Clock To"
                                                type="time"
                                                InputLabelProps={{ shrink: true }}
                                                value={newLeave.endTime}
                                                onChange={(e) => {
                                                    const end = e.target.value;
                                                    const start = newLeave.startTime;
                                                    let duration = '';
                                                    if (start && end) {
                                                        const diff = dayjs(`2000-01-01 ${end}`).diff(dayjs(`2000-01-01 ${start}`), 'hour', true);
                                                        duration = diff > 0 ? diff.toFixed(1) : '';
                                                    }
                                                    setNewLeave({ ...newLeave, endTime: end, duration });
                                                }}
                                            />
                                        </Grid>
                                    </Grid>
                                    <Typography variant="caption" color="textSecondary" sx={{ mt: 2, mb: 2, display: 'block', fontWeight: 600 }}>
                                        Calculated Duration: {newLeave.duration ? `${newLeave.duration} Hours` : '-'} (Max 3h)
                                    </Typography>
                                </>
                            );
                        }

                        return (
                            <>
                                <TextField fullWidth label="Start Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={newLeave.startDate} onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })} sx={{ mb: 2 }} />
                                <TextField fullWidth label="End Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={newLeave.endDate} onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })} error={newLeave.endDate && dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate))} helperText={newLeave.endDate && dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate)) ? 'End date must be after start date' : ''} />
                            </>
                        );
                    })()}
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 1 }}>
                    <Button onClick={() => setOpenAddLeave(false)} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleAddLeave}
                        disabled={!newLeave.startDate || (() => {
                            const normalized = String(newLeave.type || '').toUpperCase().replace(/\s/g, '_');
                            const isHourly = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!(leaveTypes || []).find(t => String(t.code).toUpperCase() === normalized)?.isHourly;
                            return !isHourly && (!newLeave.endDate || dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate)));
                        })()}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        Submit
                    </Button>
                </DialogActions>
            </Dialog>

            <LeaveHistoryDialog
                open={openHistory}
                onClose={() => setOpenHistory(false)}
                employee={selectedEmp}
                leaveRecords={leaveRecords}
                isAdminMode={isAdminMode}
                onEditLeave={(leave) => { setEditLeave({ id: leave.id, type: leave.type, startDate: leave.startDate, endDate: leave.endDate, employeeId: leave.employeeId }); setOpenEditLeave(true); }}
                onDeleteLeave={(leave) => { if (window.confirm(`Delete this leave record?`)) removeLeave(leave.id); }}
                onDownloadReport={handleDownloadAgentReport}
            />

            <Dialog open={openEditLeave} onClose={() => setOpenEditLeave(false)}>
                <DialogTitle>Edit Leave Record</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField select fullWidth label="Leave Type" margin="normal" value={editLeave.type} onChange={(e) => setEditLeave({ ...editLeave, type: e.target.value })}>
                        {(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => <MenuItem key={type.code} value={type.code}>{type.name}</MenuItem>)}
                    </TextField>
                    <TextField fullWidth label="Start Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={editLeave.startDate} onChange={(e) => setEditLeave({ ...editLeave, startDate: e.target.value })} />
                    <TextField fullWidth label="End Date" margin="normal" type="date" InputLabelProps={{ shrink: true }} value={editLeave.endDate} onChange={(e) => setEditLeave({ ...editLeave, endDate: e.target.value })} />
                </DialogContent>
                <DialogActions><Button onClick={() => setOpenEditLeave(false)}>Cancel</Button><Button variant="contained" onClick={() => { updateLeave(editLeave.id, { type: editLeave.type, startDate: editLeave.startDate, endDate: editLeave.endDate }); setOpenEditLeave(false); }}>Save</Button></DialogActions>
            </Dialog>

            {/* Report settings Modal */}
            <Dialog
                open={openReportModal}
                onClose={() => setOpenReportModal(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: '16px', p: 1 } }}
            >
                <DialogTitle sx={{ fontWeight: 800, color: '#1E293B' }}>Report Specifications</DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ mb: 3, fontSize: '0.875rem' }}>
                        Configure the Intelligence Report for <strong>{selectedEmp?.name}</strong>.
                    </DialogContentText>

                    <Grid container spacing={2}>
                        <Grid item xs={6}>
                            <FormControl fullWidth margin="dense">
                                <InputLabel>Month</InputLabel>
                                <Select
                                    value={reportSettings.month}
                                    label="Month"
                                    onChange={(e) => setReportSettings({ ...reportSettings, month: e.target.value })}
                                >
                                    {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                                        <MenuItem key={m} value={i}>{m}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={6}>
                            <FormControl fullWidth margin="dense">
                                <InputLabel>Year</InputLabel>
                                <Select
                                    value={reportSettings.year}
                                    label="Year"
                                    onChange={(e) => setReportSettings({ ...reportSettings, year: e.target.value })}
                                >
                                    {[2024, 2025, 2026].map(y => (
                                        <MenuItem key={y} value={y}>{y}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12}>
                            <FormControl fullWidth margin="dense">
                                <InputLabel>Report Type</InputLabel>
                                <Select
                                    value={reportSettings.type}
                                    label="Report Type"
                                    onChange={(e) => setReportSettings({ ...reportSettings, type: e.target.value })}
                                >
                                    <MenuItem value="MONTHLY">Monthly Report</MenuItem>
                                    <MenuItem value="YTD">Year to Date (YTD)</MenuItem>
                                </Select>
                            </FormControl>
                        </Grid>

                        <Grid item xs={12}>
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 1, p: 1.5, bgcolor: '#F8FAFC', borderRadius: '8px' }}>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>Compare with Previous Month</Typography>
                                <Chip
                                    label={reportSettings.compare ? "ON" : "OFF"}
                                    color={reportSettings.compare ? "primary" : "default"}
                                    size="small"
                                    onClick={() => setReportSettings({ ...reportSettings, compare: !reportSettings.compare })}
                                    sx={{ fontWeight: 800, cursor: 'pointer' }}
                                />
                            </Box>
                        </Grid>
                    </Grid>
                </DialogContent>
                <DialogActions sx={{ p: 3 }}>
                    <Button onClick={() => setOpenReportModal(false)} sx={{ textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={executePDFReport}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, px: 3, bgcolor: '#002060', '&:hover': { bgcolor: '#001a4d' } }}
                    >
                        Generate Report
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Dashboard;
