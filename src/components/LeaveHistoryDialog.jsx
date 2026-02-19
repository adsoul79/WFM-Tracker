import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material';
import { Download } from '@mui/icons-material';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';

const LeaveHistoryDialog = ({ open, onClose, employee, leaveRecords, isAdminMode, onEditLeave, onDeleteLeave, onDownloadReport }) => {
    const { calculateUsedDays, leaveTypes, getDeductionValue } = useAppContext();

    if (!employee) return null;

    const employeeLeaves = leaveRecords
        .filter(l => String(l.employeeId) === String(employee.id))
        .sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));

    return (
        <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
            <DialogTitle>
                Leave History - {employee.name}
                <Typography variant="caption" color="textSecondary" sx={{ display: 'block' }}>
                    {employee.used} days used of {employee.entitlement}
                </Typography>
            </DialogTitle>
            <DialogContent>
                {employeeLeaves.length === 0 ? (
                    <Box sx={{ py: 4, textAlign: 'center' }}>
                        <Typography color="textSecondary">No leave records found</Typography>
                    </Box>
                ) : (
                    <TableContainer component={Paper} variant="outlined">
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell sx={{ fontWeight: 800 }}>Type</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }}>Start Date</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }}>End Date</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }} align="center">Hours</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }} align="center">Days</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }} align="center">Status</TableCell>
                                    {isAdminMode && <TableCell sx={{ fontWeight: 800 }} align="right">Actions</TableCell>}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {employeeLeaves.map((leave) => {
                                    // Universal Hourly Check
                                    const normalized = String(leave.type || '').toUpperCase().replace(/\s/g, '_');
                                    const lType = leaveTypes.find(t => String(t.code).toUpperCase() === normalized);
                                    const isPersonalHours = normalized === 'PERSONAL_HOURS' || normalized === 'PERSONAL' || !!lType?.isHourly;

                                    const multiplier = lType ? getDeductionValue(lType) : 1;
                                    const rawDays = calculateUsedDays(leave.startDate, leave.endDate, employee.type, leave.type);
                                    const actualDays = Number((rawDays * multiplier).toFixed(2));

                                    return (
                                        <TableRow key={leave.id}>
                                            <TableCell sx={{ fontWeight: 400 }}>{String(leave.type).toUpperCase().replace('_', ' ')}</TableCell>
                                            <TableCell>{dayjs(leave.startDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>
                                                {isPersonalHours ? '-' : dayjs(leave.endDate).format('DD/MM/YYYY')}
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 600, color: isPersonalHours ? 'primary.main' : 'inherit' }}>
                                                {isPersonalHours ? `${leave.duration || 0}h` : '-'}
                                            </TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 600 }}>
                                                {isPersonalHours ? '-' : actualDays}
                                            </TableCell>
                                            <TableCell align="center">
                                                <Chip
                                                    label={String(leave.status).toUpperCase()}
                                                    size="small"
                                                    sx={{
                                                        fontWeight: 400,
                                                        fontSize: '0.65rem',
                                                        letterSpacing: '0.05em',
                                                        borderRadius: '6px',
                                                        bgcolor: String(leave.status).toUpperCase() === 'APPROVED' ? '#DEF7EC' : '#E1EFFE',
                                                        color: String(leave.status).toUpperCase() === 'APPROVED' ? '#03543F' : '#1E429F',
                                                        height: '24px',
                                                        '& .MuiChip-label': { px: 1.5 }
                                                    }}
                                                />
                                            </TableCell>
                                            {isAdminMode && (
                                                <TableCell align="right">
                                                    <Button size="small" onClick={() => onEditLeave(leave)}>Edit</Button>
                                                    <Button size="small" color="error" onClick={() => onDeleteLeave(leave)}>Delete</Button>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </DialogContent>
            <DialogActions>
                <Button
                    onClick={() => onDownloadReport(employee)}
                    color="primary"
                    startIcon={<Download />}
                    sx={{ fontWeight: 700 }}
                >
                    Report
                </Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default LeaveHistoryDialog;
