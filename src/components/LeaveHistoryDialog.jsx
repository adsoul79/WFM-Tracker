import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import dayjs from 'dayjs';
import { useAppContext } from '../context/AppContext';

const LeaveHistoryDialog = ({ open, onClose, employee, leaveRecords, isAdminMode, onEditLeave, onDeleteLeave }) => {
    const { calculateUsedDays } = useAppContext();

    if (!employee) return null;

    const employeeLeaves = leaveRecords.filter(l => l.employeeId === employee.id);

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
                                    return (
                                        <TableRow key={leave.id}>
                                            <TableCell>{leave.type}</TableCell>
                                            <TableCell>{dayjs(leave.startDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>{dayjs(leave.endDate).format('DD/MM/YYYY')}</TableCell>
                                            <TableCell>{days}</TableCell>
                                            <TableCell>{leave.status}</TableCell>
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
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default LeaveHistoryDialog;
