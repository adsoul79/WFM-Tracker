import React, { useState } from 'react';
import { Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Chip, IconButton } from '@mui/material';
import { Edit, Delete, Add } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const EmployeeManagement = () => {
    const { employees, addEmployee, updateEmployee, removeEmployee } = useAppContext();
    const [openAdd, setOpenAdd] = useState(false);
    const [openEdit, setOpenEdit] = useState(false);

    const [newEmp, setNewEmp] = useState({
        name: '',
        entitlement: 30,
        type: 'Full-Time',
        workPattern: '5-day',
        status: 'Active',
        joinDate: dayjs().format('YYYY-MM-DD')
    });

    const [editEmp, setEditEmp] = useState({
        id: null,
        name: '',
        entitlement: 30,
        type: 'Full-Time',
        workPattern: '5-day',
        status: 'Active',
        joinDate: ''
    });

    const workPatterns = ['5-day', 'Custom'];
    const statuses = ['Active', 'Inactive'];

    const handleAddEmployee = () => {
        addEmployee(newEmp.name, newEmp.entitlement, newEmp.type, newEmp.workPattern, newEmp.joinDate, newEmp.status);
        setNewEmp({
            name: '',
            entitlement: 30,
            type: 'Full-Time',
            workPattern: '5-day',
            status: 'Active',
            joinDate: dayjs().format('YYYY-MM-DD')
        });
        setOpenAdd(false);
    };

    const handleEditEmployee = () => {
        updateEmployee(editEmp.id, {
            name: editEmp.name,
            entitlement: parseFloat(editEmp.entitlement),
            type: editEmp.type,
            workPattern: editEmp.workPattern,
            status: editEmp.status,
            joinDate: editEmp.joinDate
        });
        setOpenEdit(false);
    };

    const openEditDialog = (emp) => {
        setEditEmp({
            id: emp.id,
            name: emp.name,
            entitlement: emp.entitlement,
            type: emp.type,
            workPattern: emp.workPattern,
            status: emp.status || 'Active',
            joinDate: emp.joinDate
        });
        setOpenEdit(true);
    };

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>Employee Management</Typography>
                <Typography variant="body2" color="textSecondary">Manage your team and entitlements</Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 4 }}>
                <Button variant="contained" startIcon={<Add />} onClick={() => setOpenAdd(true)} sx={{ borderRadius: '12px', px: 3 }}>
                    Add Employee
                </Button>
            </Box>

            <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
                <TableContainer>
                    <Table>
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Join Date</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Leave Entitlement</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Used</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Remaining</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {(Array.isArray(employees) ? employees : []).map(emp => (
                                <TableRow key={emp.id} hover>
                                    <TableCell>
                                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                            {emp.name}
                                        </Typography>
                                        <Chip
                                            label={emp.role}
                                            size="small"
                                            variant="outlined"
                                            sx={{ mt: 0.5, fontWeight: 600 }}
                                            color={emp.role === 'Admin' ? 'primary' : 'default'}
                                        />
                                    </TableCell>
                                    <TableCell>
                                        <Chip
                                            label={emp.status || 'Active'}
                                            size="small"
                                            color={(emp.status === 'Active' || !emp.status) ? 'success' : 'error'}
                                            sx={{ fontWeight: 600 }}
                                        />
                                    </TableCell>
                                    <TableCell>{dayjs(emp.joinDate).format('DD/MM/YYYY')}</TableCell>
                                    <TableCell>{emp.entitlement} days</TableCell>
                                    <TableCell>{emp.used} days</TableCell>
                                    <TableCell>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 700,
                                                color: emp.entitlement - emp.used > 5 ? 'success.main' : 'warning.main'
                                            }}
                                        >
                                            {Number((emp.entitlement - emp.used).toFixed(2))} days
                                        </Typography>
                                    </TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" onClick={() => openEditDialog(emp)}>
                                            <Edit fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            size="small"
                                            color="error"
                                            onClick={() => {
                                                if (window.confirm(`Delete ${emp.name}? This will also remove all their leave records.`)) {
                                                    removeEmployee(emp.id);
                                                }
                                            }}
                                        >
                                            <Delete fontSize="small" />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* Add Employee Dialog */}
            <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Add New Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Name" margin="normal"
                        value={newEmp.name}
                        onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Status" margin="normal"
                        value={newEmp.status}
                        onChange={(e) => setNewEmp({ ...newEmp, status: e.target.value })}
                    >
                        {(Array.isArray(statuses) ? statuses : []).map(status => (
                            <MenuItem key={status} value={status}>{status}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth label="Join Date" margin="normal" type="date"
                        InputLabelProps={{ shrink: true }}
                        value={newEmp.joinDate}
                        onChange={(e) => setNewEmp({ ...newEmp, joinDate: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Employee Type" margin="normal"
                        value={newEmp.type}
                        onChange={(e) => setNewEmp({ ...newEmp, type: e.target.value })}
                    >
                        <MenuItem value="Full-Time">Full-Time (Mon-Fri)</MenuItem>
                        <MenuItem value="Outsource">Outsource (Calendar Wise)</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth label="Annual Leave Entitlement" margin="normal" type="number"
                        inputProps={{ step: "0.01" }}
                        value={newEmp.entitlement}
                        onChange={(e) => setNewEmp({ ...newEmp, entitlement: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleAddEmployee}>Add</Button>
                </DialogActions>
            </Dialog>

            {/* Edit Employee Dialog */}
            <Dialog open={openEdit} onClose={() => setOpenEdit(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Edit Employee</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Name" margin="normal"
                        value={editEmp.name}
                        onChange={(e) => setEditEmp({ ...editEmp, name: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Status" margin="normal"
                        value={editEmp.status}
                        onChange={(e) => setEditEmp({ ...editEmp, status: e.target.value })}
                    >
                        {(Array.isArray(statuses) ? statuses : []).map(status => (
                            <MenuItem key={status} value={status}>{status}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        fullWidth label="Join Date" margin="normal" type="date"
                        InputLabelProps={{ shrink: true }}
                        value={editEmp.joinDate}
                        onChange={(e) => setEditEmp({ ...editEmp, joinDate: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Employee Type" margin="normal"
                        value={editEmp.type}
                        onChange={(e) => setEditEmp({ ...editEmp, type: e.target.value })}
                    >
                        <MenuItem value="Full-Time">Full-Time (Mon-Fri)</MenuItem>
                        <MenuItem value="Outsource">Outsource (Calendar Wise)</MenuItem>
                    </TextField>
                    <TextField
                        fullWidth label="Annual Leave Entitlement" margin="normal" type="number"
                        inputProps={{ step: "0.01" }}
                        value={editEmp.entitlement}
                        onChange={(e) => setEditEmp({ ...editEmp, entitlement: e.target.value })}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleEditEmployee}>Save</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default EmployeeManagement;
