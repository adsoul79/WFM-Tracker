import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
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
                                    <TableCell><strong>Type</strong></TableCell>
                                    <TableCell><strong>Start Date</strong></TableCell>
                                    <TableCell><strong>End Date</strong></TableCell>
                                    <TableCell><strong>Days</strong></TableCell>
                                    <TableCell><strong>Status</strong></TableCell>
                                    {isAdminMode && <TableCell align="right"><strong>Actions</strong></TableCell>}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {employeeLeaves.map((leave) => {
                                    const days = calculateUsedDays(leave.startDate, leave.endDate, employee.type);
                                    const leaveType = (Array.isArray(leaveTypes) ? leaveTypes : []).find(t => t.code === leave.type);
                                    const val = getDeductionValue(leaveType);
                                    const actualDays = Number((days * val).toFixed(2));
                                    const status = dayjs(leave.startDate).isSameOrBefore(dayjs(), 'day') ? 'Approved' : 'Planned';
                                    const statusTag = (
                                        <Box sx={{
                                            px: 1,
                                            py: 0.5,
                                            borderRadius: '4px',
                                            display: 'inline-block',
                                            fontSize: '0.75rem',
                                            fontWeight: 700,
                                            textTransform: 'uppercase',
                                            bgcolor: status === 'Approved' ? '#DEF7EC' : '#E1EFFE',
                                            color: status === 'Approved' ? '#03543F' : '#1E429F'
                                        }}>
                                            {status}
                                        </Box>
                                    );
                                    return (
                                        <TableRow key={leave.id}>
                                            <TableCell>{leave.type}</TableCell>
                                            <TableCell>{dayjs(leave.startDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>{dayjs(leave.endDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>{actualDays}</TableCell>
                                            <TableCell>{statusTag}</TableCell>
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
