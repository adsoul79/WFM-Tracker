import React, { useState } from 'react';
import { Box, Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, Chip, IconButton, FormControlLabel, Checkbox } from '@mui/material';
import { Edit, Delete, Add, Person, Security } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const UserManagement = () => {
    const { users, addUser, updateUser, deleteUser } = useAppContext();
    const [openAdd, setOpenAdd] = useState(false);
    const [openEdit, setOpenEdit] = useState(false);

    const [newUser, setNewUser] = useState({
        username: '',
        password: '',
        name: '',
        role: 'User',
        mustChangePassword: false
    });

    const [editUser, setEditUser] = useState({
        id: '',
        username: '',
        password: '',
        name: '',
        role: 'User',
        mustChangePassword: false
    });

    const roles = ['Admin', 'User'];

    const handleAddUser = () => {
        if (!newUser.username || !newUser.password || !newUser.name) {
            alert('Please fill in all fields');
            return;
        }
        addUser(newUser);
        setNewUser({ username: '', password: '', name: '', role: 'User', mustChangePassword: false });
        setOpenAdd(false);
    };

    const handleEditUser = () => {
        updateUser(editUser.id, editUser);
        setOpenEdit(false);
    };

    const openEditDialog = (user) => {
        setEditUser({ ...user });
        setOpenEdit(true);
    };

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>User Management</Typography>
                <Typography variant="body2" color="textSecondary">Manage system users, passwords, and access roles</Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 4 }}>
                <Button variant="contained" startIcon={<Add />} onClick={() => setOpenAdd(true)} sx={{ borderRadius: '12px', px: 3 }}>
                    Create User
                </Button>
            </Box>

            <Paper sx={{ borderRadius: '16px', overflow: 'hidden' }}>
                <TableContainer>
                    <Table>
                        <TableHead sx={{ bgcolor: '#f8fafc' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Username</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Role</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {(Array.isArray(users) ? users : []).map(user => (
                                <TableRow key={user.id} hover>
                                    <TableCell>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                            <Person sx={{ color: 'primary.main' }} />
                                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                                {user.name}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell>{user.username}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={user.role}
                                            size="small"
                                            color={user.role === 'Admin' ? 'primary' : 'default'}
                                            icon={<Security sx={{ fontSize: '14px !important' }} />}
                                            sx={{ fontWeight: 600 }}
                                        />
                                    </TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" onClick={() => openEditDialog(user)}>
                                            <Edit fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            size="small"
                                            color="error"
                                            onClick={() => {
                                                if (window.confirm(`Delete user ${user.username}?`)) {
                                                    deleteUser(user.id);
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

            {/* Add User Dialog */}
            <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Create New User</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Full Name" margin="normal"
                        value={newUser.name}
                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Username" margin="normal"
                        value={newUser.username}
                        onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Password" margin="normal" type="password"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    />
                    <TextField
                        select fullWidth label="Access Type (Role)" margin="normal"
                        value={newUser.role}
                        onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                    >
                        {(Array.isArray(roles) ? roles : []).map(role => (
                            <MenuItem key={role} value={role}>{role}</MenuItem>
                        ))}
                    </TextField>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={newUser.mustChangePassword || false}
                                onChange={(e) => setNewUser({ ...newUser, mustChangePassword: e.target.checked })}
                                color="primary"
                            />
                        }
                        label="Require password change on next login"
                        sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleAddUser}>Create</Button>
                </DialogActions>
            </Dialog>

            {/* Edit User Dialog */}
            <Dialog open={openEdit} onClose={() => setOpenEdit(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Edit User</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Full Name" margin="normal"
                        value={editUser.name}
                        onChange={(e) => setEditUser({ ...editUser, name: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Username" margin="normal"
                        value={editUser.username}
                        onChange={(e) => setEditUser({ ...editUser, username: e.target.value })}
                    />
                    <TextField
                        fullWidth label="New Password (optional)" margin="normal" type="password"
                        placeholder="Leave blank to keep current"
                        onChange={(e) => {
                            if (e.target.value) setEditUser({ ...editUser, password: e.target.value });
                        }}
                    />
                    <TextField
                        select fullWidth label="Access Type (Role)" margin="normal"
                        value={editUser.role}
                        onChange={(e) => setEditUser({ ...editUser, role: e.target.value })}
                    >
                        {(Array.isArray(roles) ? roles : []).map(role => (
                            <MenuItem key={role} value={role}>{role}</MenuItem>
                        ))}
                    </TextField>
                    <FormControlLabel
                        control={
                            <Checkbox
                                checked={editUser.mustChangePassword || false}
                                onChange={(e) => setEditUser({ ...editUser, mustChangePassword: e.target.checked })}
                                color="primary"
                            />
                        }
                        label="Require password change on next login"
                        sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleEditUser}>Save Changes</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default UserManagement;
