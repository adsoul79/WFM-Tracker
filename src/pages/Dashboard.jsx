import React, { useState, useMemo } from 'react';
import { Grid, Typography, Box, Paper, Button, TextField, Dialog, DialogTitle, DialogContent, DialogActions, MenuItem, Divider, FormControl, InputLabel, Select, DialogContentText, Chip } from '@mui/material';
import { PictureAsPdf, DataObject, CloudDone, CloudSync, CloudOff, SyncProblem } from '@mui/icons-material';
import KPICard from '../components/KPICard';
import EmployeeCard from '../components/EmployeeCard';
import LeaveTimeline from '../components/LeaveTimeline';
import LeaveHistoryDialog from '../components/LeaveHistoryDialog';
import SmartAlertsPanel from '../components/SmartAlertsPanel';
import ManagerQuickActions from '../components/ManagerQuickActions';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import PDFReportGenerator from '../services/pdfReportGenerator';
import { generateDummyEmployees, generateDummyLeaveData, updateEmployeeUsedDays } from '../utils/generateDummyLeaveData';

const Dashboard = () => {
    const { employees, setEmployees, leaveRecords, setLeaveRecords, currentUser, publicHolidays, isAdminMode, addEmployee, updateEmployee, removeEmployee, addLeave, updateLeave, removeLeave, updateHoliday, addHoliday, removeHoliday, leaveTypes, checkLeaveOverlap, isHoliday, syncStatus, refreshData } = useAppContext();
    const [openAddEmp, setOpenAddEmp] = useState(false);
    const [openEditEmp, setOpenEditEmp] = useState(false);
    const [openAddLeave, setOpenAddLeave] = useState(false);
    const [openEditLeave, setOpenEditLeave] = useState(false);
    const [openHolidays, setOpenHolidays] = useState(false);
    const [openHistory, setOpenHistory] = useState(false);
    const [selectedEmp, setSelectedEmp] = useState(null);

    const [newEmp, setNewEmp] = useState({ name: '', entitlement: 30, type: 'Full-Time', workPattern: '5-day', status: 'Active', joinDate: dayjs().format('YYYY-MM-DD') });
    const [editEmp, setEditEmp] = useState({ id: null, name: '', entitlement: 30, type: 'Full-Time', workPattern: '5-day', status: 'Active', joinDate: '' });
    const [newLeave, setNewLeave] = useState({ type: 'Annual', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') });
    const [editLeave, setEditLeave] = useState({ id: null, type: 'Annual', startDate: '', endDate: '' });
    const [newHoliday, setNewHoliday] = useState({ name: '', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') });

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
        if (checkLeaveOverlap(selectedEmp.id, newLeave.startDate, newLeave.endDate)) {
            alert('This employee already has leave booked for this period. Please choose different dates.');
            return;
        }

        // Validation: Ensure at least one working day if Full-Time
        const workingDays = calculateUsedDays(newLeave.startDate, newLeave.endDate, selectedEmp.type);
        if (selectedEmp.type !== 'Outsource' && workingDays === 0) {
            alert('The selected date range contains no working days (e.g., falls entirely on a weekend or public holiday). Please adjust the dates.');
            return;
        }

        addLeave(selectedEmp.id, newLeave.type, newLeave.startDate, newLeave.endDate);

        // Send Teams notification (async, non-blocking)
        try {
            const response = await fetch('/api/notify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    employeeName: selectedEmp.name,
                    leaveType: newLeave.type,
                    startDate: newLeave.startDate,
                    endDate: newLeave.endDate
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

        setNewLeave({ type: 'Annual', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') });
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

    const handleExport = () => {
        const data = employees.map(emp => ({
            Name: emp.name,
            Role: emp.role,
            Type: emp.type,
            WorkPattern: emp.workPattern,
            JoinDate: emp.joinDate,
            Entitlement: emp.entitlement,
            Used: emp.used,
            Remaining: emp.entitlement - emp.used
        }));
        const worksheet = XLSX.utils.json_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");
        XLSX.writeFile(workbook, "Tawasol_Leave_Tracker_Export.xlsx");
    };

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
            alert(`Error generating PDF report: ${error.message}. Please check the console for details.`);
        }
    };

    const handleDownloadAgentReport = (employee) => {
        try {
            const reportData = {
                employees,
                leaveRecords,
                leaveTypes,
                publicHolidays
            };
            const generator = new PDFReportGenerator(reportData);
            generator.generateAgentReport(employee.id);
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
            <Box sx={{ pb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                    <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800, mb: 0.5 }}>TAWASOL - Workforce Intelligence Tracker</Typography>
                    <Typography variant="body2" color="textSecondary">Executive Management & Workforce Insights</Typography>
                </Box>

                {/* Sync Status Badge */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {syncStatus === 'synced' && <Chip icon={<CloudDone />} label="Cloud Synced" color="success" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}
                    {syncStatus === 'syncing' && <Chip icon={<CloudSync />} label="Syncing..." color="primary" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}
                    {syncStatus === 'error' && <Chip icon={<SyncProblem />} label="Sync Error" color="error" size="small" variant="outlined" sx={{ borderRadius: '6px' }} onClick={refreshData} />}
                    {syncStatus === 'local-only' && <Chip icon={<CloudOff />} label="Local Mode" color="default" size="small" variant="outlined" sx={{ borderRadius: '6px' }} />}

                    {/* Refresh Button */}
                    <Button
                        size="small"
                        variant="ghost"
                        onClick={refreshData}
                        sx={{ minWidth: 'auto', p: 0.5, color: 'text.secondary' }}
                        title="Refresh Data"
                    >
                        <DataObject sx={{ fontSize: 18 }} />
                    </Button>
                </Box>
            </Box>

            {/* KPI Section - Enhanced */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Away Today"
                        value={awayToday.length}
                        subtitle={awayNames.length > 50 ? awayNames.substring(0, 50) + '...' : awayNames || 'Nobody'}
                        color="#4F46E5"
                        trend={awayTrend}
                        clickable={awayToday.length > 0}
                        onClick={() => {
                            if (awayToday.length > 0) {
                                const names = awayToday.map(l => {
                                    const emp = employees.find(e => String(e.id) === String(l.employeeId));
                                    return emp?.name;
                                }).filter(Boolean).join('\n');
                                alert(`Employees away today:\n${names}`);
                            }
                        }}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Peak Absence Day"
                        value={peakDay === 'N/A' ? 'N/A' : dayjs(peakDay).format('DD/MM')}
                        subtitle={`${peakDayPercent}% of team`}
                        color="#9333EA"
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Team Coverage"
                        value={`${teamCoverage}%`}
                        subtitle="Available staff"
                        color={getCoverageColor()}
                        trend={coverageTrend}
                    />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <KPICard
                        title="Alert Status"
                        value={alertStatus}
                        subtitle={policyRisks > 0 ? `${policyRisks} policy risk${policyRisks > 1 ? 's' : ''}` : 'All clear'}
                        color={alertColor}
                    />
                </Grid>
            </Grid>

            {/* Smart Alerts Panel */}
            <Box sx={{ mb: 4 }}>
                <SmartAlertsPanel />
            </Box>

            {/* Manager Quick Actions */}
            <Box sx={{ mb: 4 }}>
                <ManagerQuickActions
                    onAddLeave={() => {
                        if (employees.length === 0) {
                            alert('Please add an employee first');
                            return;
                        }
                        setSelectedEmp(employees[0]);
                        setOpenAddLeave(true);
                    }}
                    onExport={handleExport}
                    onCoverageMap={() => {
                        // Navigate to team visibility or show coverage map
                        alert('Coverage Map feature - Coming soon!');
                    }}
                    onSettings={() => setOpenHolidays(true)}
                    isAdminMode={isAdminMode}
                />
            </Box>

            {/* Action Buttons */}
            <Box sx={{ mb: 4, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
                {isAdminMode && currentUser?.username?.toLowerCase() === 'zayed' && (
                    <Button
                        variant="outlined"
                        color="secondary"
                        startIcon={<DataObject />}
                        onClick={handleGenerateDummyData}
                        sx={{
                            borderRadius: '8px',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 3,
                            py: 1.5
                        }}
                    >
                        Generate Test Data
                    </Button>
                )}
                {isAdminMode && (
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={<PictureAsPdf />}
                        onClick={handleGeneratePDFReport}
                        sx={{
                            borderRadius: '8px',
                            textTransform: 'none',
                            fontWeight: 700,
                            px: 3,
                            py: 1.5,
                            boxShadow: '0 2px 8px rgba(79, 70, 229, 0.3)',
                            '&:hover': {
                                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.4)',
                                transform: 'translateY(-2px)'
                            },
                            transition: 'all 0.2s ease'
                        }}
                    >
                        Generate PDF Report
                    </Button>
                )}
            </Box>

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
                                onAddLeave={(e) => { setSelectedEmp(e); setOpenAddLeave(true); }}
                                onHistory={(e) => { setSelectedEmp(e); setOpenHistory(true); }}
                                onEdit={(e) => { setEditEmp({ id: e.id, name: e.name, entitlement: e.entitlement, type: e.type, team: e.team, workPattern: e.workPattern, status: e.status || 'Active', joinDate: e.joinDate }); setOpenEditEmp(true); }}
                                onDelete={(e) => { if (window.confirm(`Delete ${e.name}? This will also remove all their leave records.`)) removeEmployee(e.id); }}
                                onDownloadReport={handleDownloadAgentReport}
                            />
                        </Grid>
                    ))}
                </Grid>
            </Box>


            {/* Add Employee Dialog */}
            <Dialog
                open={openAddEmp}
                onClose={() => setOpenAddEmp(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: '12px' } }}
            >
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Add New Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth
                        label="Name"
                        margin="normal"
                        value={newEmp.name}
                        onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                        required
                        sx={{ mb: 2 }}
                    />
                    <TextField
                        select
                        fullWidth
                        label="Status"
                        margin="normal"
                        value={newEmp.status}
                        onChange={(e) => setNewEmp({ ...newEmp, status: e.target.value })}
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="Active">Active</MenuItem>
                        <MenuItem value="Inactive">Inactive</MenuItem>
                    </TextField>
                    <TextField
                        select
                        fullWidth
                        label="Employee Type"
                        margin="normal"
                        value={newEmp.type}
                        onChange={(e) => setNewEmp({ ...newEmp, type: e.target.value })}
                        sx={{ mb: 2 }}
                    >
                        <MenuItem value="Full-Time">Full-Time (Mon-Fri)</MenuItem>
                        <MenuItem value="Outsource">Outsource (Calendar Wise)</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth
                        label="Annual Leave Entitlement"
                        margin="normal"
                        type="number"
                        value={newEmp.entitlement}
                        onChange={(e) => setNewEmp({ ...newEmp, entitlement: e.target.value })}
                        inputProps={{ min: 0, max: 365 }}
                        sx={{ mb: 2 }}
                    />
                    <TextField
                        fullWidth
                        label="Join Date"
                        margin="normal"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={newEmp.joinDate}
                        onChange={(e) => setNewEmp({ ...newEmp, joinDate: e.target.value })}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 1 }}>
                    <Button
                        onClick={() => setOpenAddEmp(false)}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleAddEmployee}
                        disabled={!newEmp.name}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        Add
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit Employee Dialog */}
            <Dialog open={openEditEmp} onClose={() => setOpenEditEmp(false)}>
                <DialogTitle>Edit Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Name" margin="normal"
                        value={editEmp.name} onChange={(e) => setEditEmp({ ...editEmp, name: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Status" margin="normal"
                        value={editEmp.status} onChange={(e) => setEditEmp({ ...editEmp, status: e.target.value })}
                    >
                        <MenuItem value="Active">Active</MenuItem>
                        <MenuItem value="Inactive">Inactive</MenuItem>
                    </TextField>
                    <TextField
                        select fullWidth label="Employee Type" margin="normal"
                        value={editEmp.type} onChange={(e) => setEditEmp({ ...editEmp, type: e.target.value })}
                    >
                        <MenuItem value="Full-Time">Full-Time (Mon-Fri)</MenuItem>
                        <MenuItem value="Outsource">Outsource (Calendar Wise)</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth label="Join Date" margin="normal" type="date"
                        InputLabelProps={{ shrink: true }}
                        value={editEmp.joinDate} onChange={(e) => setEditEmp({ ...editEmp, joinDate: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenEditEmp(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleEditEmployee}>Save</Button>
                </DialogActions>
            </Dialog>

            {/* Holiday Settings Dialog */}
            <Dialog open={openHolidays} onClose={() => setOpenHolidays(false)} maxWidth="sm" fullWidth>
                <DialogTitle>UAE Public Holidays 2026</DialogTitle>
                <DialogContent>
                    <Box sx={{ mb: 3, pt: 1 }}>
                        <Typography variant="subtitle2" gutterBottom>Add New holiday</Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                            <TextField size="small" label="Name" value={newHoliday.name} onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })} sx={{ flexGrow: 1 }} />
                            <TextField size="small" label="From" type="date" InputLabelProps={{ shrink: true }} value={newHoliday.startDate} onChange={(e) => setNewHoliday({ ...newHoliday, startDate: e.target.value })} />
                            <TextField size="small" label="To" type="date" InputLabelProps={{ shrink: true }} value={newHoliday.endDate} onChange={(e) => setNewHoliday({ ...newHoliday, endDate: e.target.value })} />
                            <Button variant="contained" onClick={() => { addHoliday(newHoliday.name, newHoliday.startDate, newHoliday.endDate); setNewHoliday({ name: '', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') }); }}>Add</Button>
                        </Box>
                    </Box>
                    <Divider sx={{ my: 2 }} />
                    <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                        {(Array.isArray(publicHolidays) ? publicHolidays : []).map(holiday => {
                            const days = dayjs(holiday.endDate).diff(dayjs(holiday.startDate), 'day') + 1;
                            return (
                                <Box key={holiday.id} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, p: 2, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                                    <Box sx={{ flexGrow: 1 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>{holiday.name}</Typography>
                                            <Chip label={`${days} day${days > 1 ? 's' : ''}`} size="small" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700, bgcolor: 'rgba(79, 70, 229, 0.1)', color: 'primary.main' }} />
                                        </Box>
                                        <Box sx={{ display: 'flex', gap: 2 }}>
                                            <TextField
                                                label="From" type="date" size="small" InputLabelProps={{ shrink: true }}
                                                value={holiday.startDate}
                                                onChange={(e) => updateHoliday(holiday.id, { startDate: e.target.value })}
                                                variant="standard"
                                            />
                                            <TextField
                                                label="To" type="date" size="small" InputLabelProps={{ shrink: true }}
                                                value={holiday.endDate}
                                                onChange={(e) => updateHoliday(holiday.id, { endDate: e.target.value })}
                                                variant="standard"
                                            />
                                        </Box>
                                    </Box>
                                    <Button size="small" color="error" onClick={() => removeHoliday(holiday.id)} sx={{ ml: 2, textTransform: 'none', fontWeight: 600 }}>Remove</Button>
                                </Box>
                            );
                        })}
                    </Box>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenHolidays(false)}>Close</Button>
                </DialogActions>
            </Dialog>

            {/* Add Leave Dialog */}
            <Dialog
                open={openAddLeave}
                onClose={() => setOpenAddLeave(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: '12px' } }}
            >
                <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Add Leave for {selectedEmp?.name}</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        select
                        fullWidth
                        label="Leave Type"
                        margin="normal"
                        value={newLeave.type}
                        onChange={(e) => setNewLeave({ ...newLeave, type: e.target.value })}
                        sx={{ mb: 2 }}
                    >
                        {(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => (
                            <MenuItem key={type.code} value={type.code}>{type.name}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth
                        label="Start Date"
                        margin="normal"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={newLeave.startDate}
                        onChange={(e) => setNewLeave({ ...newLeave, startDate: e.target.value })}
                        sx={{ mb: 2 }}
                    />
                    <TextField
                        fullWidth
                        label="End Date"
                        margin="normal"
                        type="date"
                        InputLabelProps={{ shrink: true }}
                        value={newLeave.endDate}
                        onChange={(e) => setNewLeave({ ...newLeave, endDate: e.target.value })}
                        error={newLeave.endDate && dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate))}
                        helperText={newLeave.endDate && dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate)) ? 'End date must be after start date' : ''}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 1 }}>
                    <Button
                        onClick={() => setOpenAddLeave(false)}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleAddLeave}
                        disabled={!newLeave.startDate || !newLeave.endDate || dayjs(newLeave.endDate).isBefore(dayjs(newLeave.startDate))}
                        sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 600 }}
                    >
                        Submit
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Leave History Dialog */}
            <LeaveHistoryDialog
                open={openHistory}
                onClose={() => setOpenHistory(false)}
                employee={selectedEmp}
                leaveRecords={leaveRecords}
                isAdminMode={isAdminMode}
                onEditLeave={(leave) => {
                    setEditLeave({ id: leave.id, type: leave.type, startDate: leave.startDate, endDate: leave.endDate, employeeId: leave.employeeId });
                    setOpenEditLeave(true);
                }}
                onDeleteLeave={(leave) => {
                    if (window.confirm(`Delete this leave record (${dayjs(leave.startDate).format('DD/MM/YYYY')} - ${dayjs(leave.endDate).format('DD/MM/YYYY')})?`)) {
                        removeLeave(leave.id);
                    }
                }}
                onDownloadReport={handleDownloadAgentReport}
            />

            {/* Edit Leave Dialog */}
            <Dialog open={openEditLeave} onClose={() => setOpenEditLeave(false)}>
                <DialogTitle>Edit Leave Record</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        select fullWidth label="Leave Type" margin="normal"
                        value={editLeave.type} onChange={(e) => setEditLeave({ ...editLeave, type: e.target.value })}
                    >
                        {(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => (
                            <MenuItem key={type.code} value={type.code}>{type.name}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth label="Start Date" margin="normal" type="date"
                        InputLabelProps={{ shrink: true }}
                        value={editLeave.startDate} onChange={(e) => setEditLeave({ ...editLeave, startDate: e.target.value })}
                    />
                    <TextField
                        fullWidth label="End Date" margin="normal" type="date"
                        InputLabelProps={{ shrink: true }}
                        value={editLeave.endDate} onChange={(e) => setEditLeave({ ...editLeave, endDate: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenEditLeave(false)}>Cancel</Button>
                    <Button variant="contained" onClick={() => {
                        updateLeave(editLeave.id, { type: editLeave.type, startDate: editLeave.startDate, endDate: editLeave.endDate });
                        setOpenEditLeave(false);
                    }}>Save</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default Dashboard;
