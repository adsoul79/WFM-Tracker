import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Chip } from '@mui/material';
import { Download } from '@mui/icons-material';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';

const LeaveHistoryDialog = ({ open, onClose, employee, leaveRecords, isAdminMode, onEditLeave, onDeleteLeave, onDownloadReport }) => {
    const { calculateUsedDays, leaveTypes, getDeductionValue } = useAppContext();

    if (!employee) return null;

    const employeeLeaves = leaveRecords.filter(l => String(l.employeeId) === String(employee.id));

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
                                    <TableCell sx={{ fontWeight: 800 }} align="center">Duration</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }} align="center">Deduction</TableCell>
                                    <TableCell sx={{ fontWeight: 800 }}>Status</TableCell>
                                    {isAdminMode && <TableCell sx={{ fontWeight: 800 }} align="right">Actions</TableCell>}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {employeeLeaves.map((leave) => {
                                    const lType = leaveTypes.find(t => String(t.code).toUpperCase() === String(leave.type).toUpperCase());
                                    const isDeductible = lType?.isDeductible !== false;
                                    const multiplier = lType ? getDeductionValue(lType) : 1;
                                    const rawDays = calculateUsedDays(leave.startDate, leave.endDate, employee.type);
                                    const deductedDays = isDeductible ? Number((rawDays * multiplier).toFixed(2)) : 0;

                                    return (
                                        <TableRow key={leave.id}>
                                            <TableCell sx={{ fontWeight: 700 }}>{leave.type}</TableCell>
                                            <TableCell>{dayjs(leave.startDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>{dayjs(leave.endDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell align="center" sx={{ fontWeight: 600 }}>{rawDays} d</TableCell>
                                            <TableCell align="center" sx={{ color: isDeductible ? 'error.main' : 'text.disabled', fontWeight: 600 }}>
                                                {isDeductible ? deductedDays : '-'}
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    label={leave.status}
                                                    size="small"
                                                    color={leave.status === 'APPROVED' ? 'success' : 'primary'}
                                                    variant={leave.status === 'APPROVED' ? 'fade' : 'outlined'}
                                                    sx={{ fontWeight: 700, fontSize: '0.65rem' }}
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
