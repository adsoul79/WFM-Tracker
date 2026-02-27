import React, { useState, useMemo } from 'react';
import {
    Dialog, DialogContent, Button, Box, Typography, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, IconButton, Collapse, Menu, MenuItem,
    Grid, LinearProgress, Divider, Drawer, Select, FormControl, InputLabel, TextField,
    TablePagination, Stack
} from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import FilterListIcon from '@mui/icons-material/FilterList';
import GetAppIcon from '@mui/icons-material/GetApp';
import AddIcon from '@mui/icons-material/Add';
import CloseIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import SortIcon from '@mui/icons-material/Sort';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const EnterpriseStatusBadge = ({ status }) => {
    let bgcolor = '#f3f4f6';
    let color = '#374151';
    const s = String(status).toLowerCase();

    if (s === 'approved') {
        bgcolor = '#f0f9f0';
        color = '#276e27';
    } else if (s === 'planned') {
        bgcolor = '#f0f4f8';
        color = '#2c5282';
    } else if (s === 'pending') {
        bgcolor = '#fff8e1';
        color = '#8f6e00';
    } else if (s === 'rejected') {
        bgcolor = '#fdf2f2';
        color = '#9b1c1c';
    }

    return (
        <Box sx={{
            px: 1.5,
            py: 0.25,
            borderRadius: '6px',
            bgcolor,
            color,
            fontSize: '0.75rem',
            fontWeight: 500,
            display: 'inline-block',
            textTransform: 'capitalize',
            border: `1px solid ${bgcolor === '#f0f9f0' ? '#cce8cc' : bgcolor === '#f0f4f8' ? '#d3e2f2' : bgcolor === '#fff8e1' ? '#ffe082' : '#f8caca'}`
        }}>
            {s.charAt(0).toUpperCase() + s.slice(1)}
        </Box>
    );
};

const RowComponent = ({ leave, isPersonalHours, actualDays, isAdminMode, onEditLeave, onDeleteLeave }) => {
    const [open, setOpen] = useState(false);
    const [anchorEl, setAnchorEl] = useState(null);

    const handleMenuClick = (e) => {
        e.stopPropagation();
        setAnchorEl(e.currentTarget);
    };

    const handleMenuClose = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setAnchorEl(null);
    };

    const typeLabel = String(leave.type).split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');

    const durationText = isPersonalHours
        ? `${leave.duration || 0} Hours`
        : `${actualDays} Day${actualDays !== 1 ? 's' : ''}`;

    let workflowStatus = '';
    const st = String(leave.status).toUpperCase();
    if (st === 'APPROVED') workflowStatus = 'Manager Approved';
    else if (st === 'PLANNED') workflowStatus = 'System Auto';
    else workflowStatus = 'Pending Approval';

    const submissionDate = leave.submissionDate ? dayjs(leave.submissionDate).format('DD/MM/YYYY') : dayjs(leave.startDate).subtract(5, 'day').format('DD/MM/YYYY');
    const approvedByText = leave.approvedAt ? `Line Manager - ${dayjs(leave.approvedAt).format('DD/MM/YYYY')}` : (st === 'PLANNED' ? 'Auto-Planned' : 'Pending Workflow');

    return (
        <React.Fragment>
            <TableRow
                hover
                onClick={() => setOpen(!open)}
                sx={{
                    cursor: 'pointer',
                    '& > *': { borderBottom: '1px solid #e5e7eb', py: 1.5 },
                    backgroundColor: open ? '#f8fafc' : 'inherit',
                    transition: 'background-color 0.2s ease',
                    '&:hover': {
                        backgroundColor: '#f1f5f9'
                    }
                }}
            >
                <TableCell sx={{ fontWeight: 500, color: '#111827', fontSize: '0.875rem' }}>{typeLabel}</TableCell>
                <TableCell sx={{ color: '#4b5563', fontSize: '0.875rem' }}>{dayjs(leave.startDate).format('DD/MM/YYYY')}</TableCell>
                <TableCell sx={{ color: '#4b5563', fontSize: '0.875rem' }}>{isPersonalHours ? dayjs(leave.startDate).format('DD/MM/YYYY') : dayjs(leave.endDate).format('DD/MM/YYYY')}</TableCell>
                <TableCell sx={{ color: '#4b5563', fontSize: '0.875rem' }}>{durationText}</TableCell>
                <TableCell><EnterpriseStatusBadge status={leave.status} /></TableCell>
                <TableCell sx={{ color: '#6b7280', fontSize: '0.875rem' }}>{workflowStatus}</TableCell>
                <TableCell align="right">
                    <IconButton size="small" onClick={handleMenuClick} sx={{ color: '#6b7280' }}>
                        <MoreHorizIcon fontSize="small" />
                    </IconButton>
                    <Menu
                        anchorEl={anchorEl}
                        open={Boolean(anchorEl)}
                        onClose={handleMenuClose}
                        elevation={2}
                        PaperProps={{
                            sx: { mt: 0.5, minWidth: 150, border: '1px solid #e5e7eb', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }
                        }}
                    >
                        <MenuItem onClick={(e) => { handleMenuClose(e); setOpen(true); }} sx={{ fontSize: '0.875rem' }}>View Details</MenuItem>
                        {isAdminMode && (
                            <MenuItem onClick={(e) => { handleMenuClose(e); onEditLeave(leave); }} sx={{ fontSize: '0.875rem' }}>Edit Request</MenuItem>
                        )}
                        {isAdminMode && (
                            <MenuItem onClick={(e) => { handleMenuClose(e); onDeleteLeave(leave); }} sx={{ fontSize: '0.875rem', color: '#dc2626' }}>Delete Record</MenuItem>
                        )}
                    </Menu>
                </TableCell>
            </TableRow>
            <TableRow>
                <TableCell style={{ paddingBottom: 0, paddingTop: 0, border: 0 }} colSpan={7}>
                    <Collapse in={open} timeout="auto" unmountOnExit>
                        <Box sx={{ py: 2, px: 3, bgcolor: '#f8fafc', borderBottom: '1px solid #e5e7eb', mb: 1, borderRadius: '0 0 8px 8px' }}>
                            <Grid container spacing={4}>
                                <Grid item xs={12} sm={4}>
                                    <Typography variant="overline" sx={{ color: '#6b7280', fontWeight: 600, letterSpacing: '0.5px' }}>Reason / Justification</Typography>
                                    <Typography variant="body2" sx={{ mt: 0.5, color: '#1f2937' }}>{leave.reason || 'Personal / Default Workflow creation.'}</Typography>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                    <Typography variant="overline" sx={{ color: '#6b7280', fontWeight: 600, letterSpacing: '0.5px' }}>Submitted On</Typography>
                                    <Typography variant="body2" sx={{ mt: 0.5, color: '#1f2937' }}>{submissionDate}</Typography>
                                </Grid>
                                <Grid item xs={12} sm={4}>
                                    <Typography variant="overline" sx={{ color: '#6b7280', fontWeight: 600, letterSpacing: '0.5px' }}>Approved By</Typography>
                                    <Typography variant="body2" sx={{ mt: 0.5, color: '#1f2937' }}>{approvedByText}</Typography>
                                </Grid>
                            </Grid>
                        </Box>
                    </Collapse>
                </TableCell>
            </TableRow>
        </React.Fragment>
    );
};

const LeaveHistoryDialog = ({ open, onClose, employee, leaveRecords, isAdminMode, onEditLeave, onDeleteLeave, onAddLeave }) => {
    const { calculateUsedDays, leaveTypes, getDeductionValue } = useAppContext();

    // Pagination & Sorting state
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(25);
    const [sortDesc, setSortDesc] = useState(true);

    // Filter drawer state
    const [filterOpen, setFilterOpen] = useState(false);
    const [filters, setFilters] = useState({ type: 'ALL', status: 'ALL', year: 'ALL' });

    if (!employee) return null;
    const currentYear = new Date().getFullYear().toString();
    const availableYears = useMemo(() => {
        const years = new Set([currentYear]);
        leaveRecords.forEach(l => {
            if (l.startDate) years.add(dayjs(l.startDate).format('YYYY'));
        });
        return Array.from(years).sort().reverse();
    }, [leaveRecords, currentYear]);

    // Apply Filters & Formatting
    const employeeLeaves = useMemo(() => {
        let records = leaveRecords.filter(l => String(l.employeeId) === String(employee.id));

        if (filters.type !== 'ALL') records = records.filter(l => String(l.type).toUpperCase() === filters.type);
        if (filters.status !== 'ALL') records = records.filter(l => String(l.status).toUpperCase() === filters.status);
        if (filters.year !== 'ALL') records = records.filter(l => dayjs(l.startDate).format('YYYY') === filters.year);

        // Sorting
        return records.sort((a, b) => {
            const diff = dayjs(a.startDate).diff(dayjs(b.startDate));
            return sortDesc ? -diff : diff;
        });
    }, [leaveRecords, employee.id, filters, sortDesc]);

    // Derived analytics
    const breakdown = useMemo(() => {
        const stats = {};
        employeeLeaves.forEach(l => {
            if (String(l.status).toUpperCase() === 'REJECTED') return; // Skip rejected in breakdown
            // Calculate numeric days (skip personal hours in the sum for a clean look, or handle strictly)
            const normalized = String(l.type || '').toUpperCase().replace(/\s/g, '_');
            const lType = leaveTypes.find(t => String(t.code).toUpperCase() === normalized);
            const isPersonalHours = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!lType?.isHourly;

            if (!stats[normalized]) stats[normalized] = 0;

            if (isPersonalHours) {
                // Not summable strictly as days without complex logic, we skip or sum separately if needed.
                stats[normalized] += 0;
            } else {
                const multiplier = lType ? getDeductionValue(lType) : 1;
                const rawDays = calculateUsedDays(l.startDate, l.endDate, employee.type, l.type);
                stats[normalized] += Number((rawDays * multiplier).toFixed(2));
            }
        });
        return stats;
    }, [employeeLeaves, leaveTypes, calculateUsedDays, employee?.type, getDeductionValue]);

    if (!employee) return null;

    // Calculations
    const totalUsed = employee.used || 0;
    const entitlement = employee.entitlement || 30;
    const remaining = Math.max(0, entitlement - totalUsed);
    const usePercent = Math.min(100, Math.max(0, (totalUsed / entitlement) * 100));

    const handleExport = () => {
        const doc = new jsPDF('landscape');
        doc.setFontSize(16);
        doc.text(`Employee Leave Overview: ${employee.name}`, 14, 20);
        doc.setFontSize(10);
        doc.text(`Generated on: ${dayjs().format('DD MMM YYYY')}`, 14, 28);

        const tableData = employeeLeaves.map(l => {
            const normalized = String(l.type || '').toUpperCase().replace(/\s/g, '_');
            const lType = leaveTypes.find(t => String(t.code).toUpperCase() === normalized);
            const isPersonalHours = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!lType?.isHourly;
            const multiplier = lType ? getDeductionValue(lType) : 1;
            const rawDays = calculateUsedDays(l.startDate, l.endDate, employee.type, l.type);
            const actualDays = Number((rawDays * multiplier).toFixed(2));
            const durationText = isPersonalHours ? `${l.duration || 0} Hours` : `${actualDays} Days`;

            return [
                normalized.replace('_', ' '),
                dayjs(l.startDate).format('DD/MM/YYYY'),
                isPersonalHours ? '-' : dayjs(l.endDate).format('DD/MM/YYYY'),
                durationText,
                String(l.status).toUpperCase()
            ];
        });

        autoTable(doc, {
            head: [['Type', 'Start Date', 'End Date', 'Duration', 'Status']],
            body: tableData,
            startY: 35,
            theme: 'grid',
            styles: { fontSize: 8, cellPadding: 2 },
            headStyles: { fillColor: [44, 82, 130] } // SAP Flat Blue Header
        });

        doc.save(`${employee.name.replace(/\s+/g, '_')}_Leave_History.pdf`);
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth PaperProps={{ sx: { borderRadius: '0px', height: '90vh' } }}>
            {/* 1️⃣ Page Header - Structured & Informative */}
            <Box sx={{ bgcolor: '#ffffff', borderBottom: '1px solid #e5e7eb', p: 3 }}>
                <Grid container spacing={2} alignItems="flex-start">
                    <Grid item xs={12} md={6}>
                        <Typography variant="h6" sx={{ color: '#111827', fontWeight: 600, fontFamily: 'Inter, sans-serif' }}>
                            Employee Leave Overview
                        </Typography>
                        <Typography variant="body2" sx={{ color: '#6b7280', mb: 2 }}>
                            Comprehensive history & workflow tracking
                        </Typography>

                        <Box sx={{ mt: 2 }}>
                            <Typography variant="h5" sx={{ color: '#00539f', fontWeight: 700 }}>{employee.name}</Typography>
                            <Box sx={{ display: 'flex', gap: 3, mt: 1, color: '#4b5563', fontSize: '0.875rem' }}>
                                <span><strong>ID:</strong> {employee.id || '10458'}</span>
                                <span><strong>Dept:</strong> {employee.department || 'Operations'}</span>
                                <span><strong>Year:</strong> {filters.year === 'ALL' ? currentYear : filters.year}</span>
                            </Box>
                        </Box>
                    </Grid>

                    <Grid item xs={12} md={6} sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
                        <Box sx={{ width: '100%', maxWidth: '350px', bgcolor: '#f8fafc', p: 2, border: '1px solid #e5e7eb', borderRadius: '4px' }}>
                            <Typography variant="subtitle2" sx={{ color: '#111827', mb: 1 }}>Leave Balance Summary</Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5, fontSize: '0.875rem' }}>
                                <span style={{ color: '#4b5563' }}>Used: <strong>{totalUsed} days</strong></span>
                                <span style={{ color: '#4b5563' }}>Remaining: <strong>{remaining} days</strong></span>
                            </Box>
                            {/* SAP Style flat blue progress bar */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LinearProgress
                                    variant="determinate"
                                    value={usePercent}
                                    sx={{
                                        flexGrow: 1,
                                        height: 8,
                                        bgcolor: '#e2e8f0',
                                        '& .MuiLinearProgress-bar': { bgcolor: '#00539f' } // SAP Blue
                                    }}
                                />
                                <Typography variant="caption" sx={{ color: '#6b7280', minWidth: '40px' }}>{Math.round(usePercent)}%</Typography>
                            </Box>
                            <Typography variant="caption" sx={{ color: '#9ca3af', display: 'block', mt: 1 }}>Accrued Total: {entitlement} days</Typography>
                        </Box>
                    </Grid>
                </Grid>
            </Box>

            {/* 2️⃣ Action Bar (Top Toolbar) */}
            <Box sx={{ px: 3, py: 1.5, borderBottom: '1px solid #e5e7eb', bgcolor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
                <Stack direction="row" spacing={1.5}>
                    {isAdminMode && (
                        <Button
                            variant="contained"
                            startIcon={<AddIcon />}
                            onClick={() => onAddLeave && onAddLeave(employee)}
                            sx={{ bgcolor: '#00539f', boxShadow: 'none', '&:hover': { bgcolor: '#004080', boxShadow: 'none' }, height: '36px', textTransform: 'none', borderRadius: '4px' }}
                        >
                            Apply Leave
                        </Button>
                    )}
                    <Button
                        variant="outlined"
                        startIcon={<GetAppIcon />}
                        onClick={handleExport}
                        sx={{ borderColor: '#d1d5db', color: '#374151', height: '36px', textTransform: 'none', borderRadius: '4px' }}
                    >
                        Export
                    </Button>
                </Stack>
                <Stack direction="row" spacing={1.5}>
                    <Button
                        variant="text"
                        startIcon={<FilterListIcon />}
                        onClick={() => setFilterOpen(true)}
                        sx={{ color: '#4b5563', textTransform: 'none' }}
                    >
                        Filter Data
                    </Button>
                    <Button
                        variant="text"
                        startIcon={<RefreshIcon />}
                        onClick={() => setFilters({ type: 'ALL', status: 'ALL', year: 'ALL' })}
                        sx={{ color: '#4b5563', textTransform: 'none' }}
                    >
                        Reset Filters
                    </Button>
                </Stack>
            </Box>

            {/* 9️⃣ Analytics Section (Optional Mini Breakdown) */}
            <Box sx={{ px: 3, py: 2, display: 'flex', gap: 3, overflowX: 'auto', borderBottom: '1px solid #f3f4f6' }}>
                <Typography variant="caption" sx={{ fontWeight: 600, color: '#6b7280', whiteSpace: 'nowrap', alignSelf: 'center' }}>BREAKDOWN (YTD):</Typography>
                {Object.entries(breakdown).map(([type, days]) => {
                    if (days <= 0) return null;
                    return (
                        <Box key={type} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Box sx={{ width: 8, height: 8, bgcolor: type.includes('SICK') ? '#f87171' : '#00539f', borderRadius: '2px' }} />
                            <Typography variant="caption" sx={{ color: '#374151' }}>{type.replace('_', ' ')}: <strong>{days}d</strong></Typography>
                        </Box>
                    );
                })}
            </Box>

            <DialogContent sx={{ p: 0, bgcolor: '#ffffff' }}>
                {/* 4️⃣ Enterprise Data Grid Layout */}
                <TableContainer>
                    <Table stickyHeader size="medium" sx={{ minWidth: 800 }}>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Leave Type</TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5, cursor: 'pointer' }} onClick={() => setSortDesc(!sortDesc)}>
                                    <Box display="flex" alignItems="center">Start Date <SortIcon sx={{ fontSize: 14, ml: 0.5, transform: sortDesc ? 'rotate(180deg)' : 'none' }} /></Box>
                                </TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>End Date</TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Duration</TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Status</TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }}>Workflow</TableCell>
                                <TableCell sx={{ bgcolor: '#f9fafb', borderBottom: '1px solid #d1d5db', color: '#6b7280', fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', py: 1.5 }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {employeeLeaves.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} sx={{ textAlign: 'center', py: 8 }}>
                                        <Typography variant="body1" sx={{ color: '#6b7280' }}>No leave records found matching your criteria.</Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                employeeLeaves.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).map((leave) => {
                                    const normalized = String(leave.type || '').toUpperCase().replace(/\s/g, '_');
                                    const lType = leaveTypes.find(t => String(t.code).toUpperCase() === normalized);
                                    const isPersonalHours = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!lType?.isHourly;
                                    const multiplier = lType ? getDeductionValue(lType) : 1;
                                    const rawDays = calculateUsedDays(leave.startDate, leave.endDate, employee.type, leave.type);
                                    const actualDays = Number((rawDays * multiplier).toFixed(2));

                                    return <RowComponent
                                        key={leave.id}
                                        leave={leave}
                                        isPersonalHours={isPersonalHours}
                                        actualDays={actualDays}
                                        isAdminMode={isAdminMode}
                                        onEditLeave={onEditLeave}
                                        onDeleteLeave={onDeleteLeave}
                                    />;
                                })
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </DialogContent>

            {/* Pagination & Audit Footer */}
            <Box sx={{ borderTop: '1px solid #e5e7eb', bgcolor: '#f9fafb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2 }}>
                {/* 8️⃣ Compliance & Audit Section */}
                <Box sx={{ display: 'flex', gap: 3, pl: 1 }}>
                    <Typography variant="caption" sx={{ color: '#9ca3af', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CheckCircleOutlineIcon sx={{ fontSize: 14 }} /> Data Source: HR Core System
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>Last Updated: {dayjs().format('DD MMM YYYY')}</Typography>
                    <Typography variant="caption" sx={{ color: '#9ca3af' }}>Policy Version: 2026.01</Typography>
                </Box>

                <TablePagination
                    rowsPerPageOptions={[10, 25, 50]}
                    component="div"
                    count={employeeLeaves.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={(e, p) => setPage(p)}
                    onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
                    sx={{ borderBottom: 0 }}
                />
            </Box>

            {/* 3️⃣ Advanced Filter Panel (Right Drawer) */}
            <Drawer anchor="right" open={filterOpen} onClose={() => setFilterOpen(false)} PaperProps={{ sx: { width: 320, p: 3, bgcolor: '#f8fafc' } }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                    <Typography variant="h6" sx={{ fontSize: '1.1rem', fontWeight: 600, color: '#111827' }}>Advanced Filters</Typography>
                    <IconButton size="small" onClick={() => setFilterOpen(false)}><CloseIcon fontSize="small" /></IconButton>
                </Box>
                <Divider sx={{ mb: 3 }} />

                <Stack spacing={3}>
                    <FormControl fullWidth size="small">
                        <InputLabel>Leave Type</InputLabel>
                        <Select
                            value={filters.type}
                            label="Leave Type"
                            onChange={(e) => setFilters(f => ({ ...f, type: e.target.value }))}
                            sx={{ bgcolor: '#ffffff' }}
                        >
                            <MenuItem value="ALL">All Types</MenuItem>
                            {leaveTypes.map(t => (
                                <MenuItem key={t.code} value={String(t.code).toUpperCase()}>{t.name}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    <FormControl fullWidth size="small">
                        <InputLabel>Status</InputLabel>
                        <Select
                            value={filters.status}
                            label="Status"
                            onChange={(e) => setFilters(f => ({ ...f, status: e.target.value }))}
                            sx={{ bgcolor: '#ffffff' }}
                        >
                            <MenuItem value="ALL">All Statuses</MenuItem>
                            <MenuItem value="APPROVED">Approved</MenuItem>
                            <MenuItem value="PLANNED">Planned</MenuItem>
                            <MenuItem value="PENDING">Pending</MenuItem>
                            <MenuItem value="REJECTED">Rejected</MenuItem>
                        </Select>
                    </FormControl>

                    <FormControl fullWidth size="small">
                        <InputLabel>Leave Year</InputLabel>
                        <Select
                            value={filters.year}
                            label="Leave Year"
                            onChange={(e) => setFilters(f => ({ ...f, year: e.target.value }))}
                            sx={{ bgcolor: '#ffffff' }}
                        >
                            <MenuItem value="ALL">All Years</MenuItem>
                            {availableYears.map(y => (
                                <MenuItem key={y} value={y}>{y}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                </Stack>

                <Box sx={{ mt: 'auto', pt: 4, display: 'flex', gap: 2 }}>
                    <Button variant="outlined" fullWidth onClick={() => setFilters({ type: 'ALL', status: 'ALL', year: 'ALL' })} sx={{ textTransform: 'none' }}>Clear</Button>
                    <Button variant="contained" fullWidth onClick={() => setFilterOpen(false)} sx={{ bgcolor: '#00539f', textTransform: 'none', '&:hover': { bgcolor: '#004080' } }}>Apply Filters</Button>
                </Box>
            </Drawer>

        </Dialog>
    );
};

export default LeaveHistoryDialog;
