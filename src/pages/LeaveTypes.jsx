import React, { useState } from 'react';
import { Box, Typography, Paper, Grid, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, IconButton, Switch, FormControlLabel, Chip } from '@mui/material';
import { Edit, Delete, Add } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const LeaveTypes = () => {
    const { leaveTypes, addLeaveType, updateLeaveType, removeLeaveType } = useAppContext();
    const [openAdd, setOpenAdd] = useState(false);
    const [openEdit, setOpenEdit] = useState(false);
    const [selectedType, setSelectedType] = useState(null);

    const [newType, setNewType] = useState({
        name: '',
        code: '',
        color: '#F59E0B',
        isPaid: true,
        deductionValue: 1.0
    });

    const [editType, setEditType] = useState({
        id: null,
        name: '',
        code: '',
        color: '#F59E0B',
        isPaid: true,
        deductionValue: 1.0
    });

    const handleAdd = () => {
        if (!newType.name || !newType.code) {
            alert('Please fill in both Name and Code fields');
            return;
        }

        // Check if code already exists
        const codeExists = leaveTypes.some(lt => lt.code.toLowerCase() === newType.code.toLowerCase());
        if (codeExists) {
            alert(`Leave type with code "${newType.code}" already exists. Please use a different code.`);
            return;
        }

        addLeaveType(newType.name, newType.code, newType.color, newType.isPaid, newType.isDeductible, newType.deductionValue);
        setNewType({ name: '', code: '', color: '#F59E0B', isPaid: true, deductionValue: 1.0 });
        setOpenAdd(false);
    };

    const handleEdit = () => {
        updateLeaveType(editType.id, {
            name: editType.name,
            code: editType.code,
            color: editType.color,
            isPaid: editType.isPaid,
            isDeductible: editType.isDeductible
        });
        setOpenEdit(false);
    };

    const openEditDialog = (type) => {
        setEditType({ ...type });
        setOpenEdit(true);
    };

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800 }}>Leave Types Configuration</Typography>
                <Typography variant="body2" color="textSecondary">Customize leave categories and policies</Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 4 }}>
                <Button variant="contained" startIcon={<Add />} onClick={() => setOpenAdd(true)} sx={{ borderRadius: '12px', px: 3 }}>
                    Add Leave Type
                </Button>
            </Box>

            <Grid container spacing={3}>
                {(Array.isArray(leaveTypes) ? leaveTypes : []).map(type => (
                    <Grid item xs={12} sm={6} md={4} key={type.code}>
                        <Paper sx={{ p: 3, borderRadius: '16px', borderTop: `4px solid ${type.color}` }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <Box>
                                    <Typography variant="h6" sx={{ fontWeight: 700 }}>{type.name}</Typography>
                                    <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600 }}>CODE: {type.code}</Typography>
                                </Box>
                                <Box>
                                    <IconButton size="small" onClick={() => openEditDialog(type)}>
                                        <Edit fontSize="small" />
                                    </IconButton>
                                    <IconButton size="small" color="error" onClick={() => {
                                        if (window.confirm(`Delete leave type ${type.name}?`)) removeLeaveType(type.id);
                                    }}>
                                        <Delete fontSize="small" />
                                    </IconButton>
                                </Box>
                            </Box>
                            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                                <Chip
                                    label={type.isPaid ? 'Paid Leave' : 'Unpaid Leave'}
                                    size="small"
                                    color={type.isPaid ? 'success' : 'default'}
                                    sx={{ fontWeight: 600 }}
                                />
                                <Box sx={{ width: 24, height: 24, borderRadius: '50%', bgcolor: type.color, border: '1px solid #ddd' }} />
                            </Box>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            {/* Add Dialog */}
            <Dialog open={openAdd} onClose={() => setOpenAdd(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Add Leave Type</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Name" margin="normal"
                        value={newType.name} onChange={(e) => setNewType({ ...newType, name: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Code" margin="normal"
                        value={newType.code} onChange={(e) => setNewType({ ...newType, code: e.target.value })}
                    />
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={6}>
                            <TextField
                                fullWidth label="Color (Hex)"
                                value={newType.color} onChange={(e) => setNewType({ ...newType, color: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={3} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <input
                                type="color"
                                value={newType.color}
                                onChange={(e) => setNewType({ ...newType, color: e.target.value })}
                                style={{
                                    width: '100%',
                                    height: 40,
                                    border: '1px solid #ddd',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            />
                        </Grid>
                        <Grid item xs={3} sx={{ display: 'flex', alignItems: 'center' }}>
                            <Box sx={{ width: '100%', height: 40, borderRadius: 1, bgcolor: newType.color, border: '1px solid #ddd' }} />
                        </Grid>
                    </Grid>
                    <FormControlLabel
                        control={<Switch checked={newType.isPaid} onChange={(e) => setNewType({ ...newType, isPaid: e.target.checked })} />}
                        label="Paid Leave"
                        sx={{ mt: 2 }}
                    />
                    <TextField
                        select
                        fullWidth
                        label="Deduct from Balance?"
                        margin="normal"
                        value={newType.isDeductible ? 'yes' : 'no'}
                        onChange={(e) => setNewType({
                            ...newType,
                            isDeductible: e.target.value === 'yes',
                            deductionValue: e.target.value === 'yes' ? 1.0 : 0
                        })}
                    >
                        <MenuItem value="yes">Yes (Count from balance)</MenuItem>
                        <MenuItem value="no">No (Don't count from balance)</MenuItem>
                    </TextField>
                    {newType.isDeductible && (
                        <TextField
                            fullWidth
                            label="Deduction Multiplier"
                            margin="normal"
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                            value={newType.deductionValue}
                            onChange={(e) => setNewType({ ...newType, deductionValue: e.target.value })}
                            helperText="Standard is 1.0. Use 0.45 for Half Day."
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenAdd(false)}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleAdd}
                        disabled={!newType.name || !newType.code}
                    >
                        Add
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Edit Dialog */}
            <Dialog open={openEdit} onClose={() => setOpenEdit(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Edit Leave Type</DialogTitle>
                <DialogContent sx={{ pt: 2 }}>
                    <TextField
                        fullWidth label="Name" margin="normal"
                        value={editType.name} onChange={(e) => setEditType({ ...editType, name: e.target.value })}
                    />
                    <TextField
                        fullWidth label="Code" margin="normal"
                        value={editType.code} onChange={(e) => setEditType({ ...editType, code: e.target.value })}
                    />
                    <Grid container spacing={2} sx={{ mt: 1 }}>
                        <Grid item xs={6}>
                            <TextField
                                fullWidth label="Color (Hex)"
                                value={editType.color} onChange={(e) => setEditType({ ...editType, color: e.target.value })}
                            />
                        </Grid>
                        <Grid item xs={3} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <input
                                type="color"
                                value={editType.color}
                                onChange={(e) => setEditType({ ...editType, color: e.target.value })}
                                style={{
                                    width: '100%',
                                    height: 40,
                                    border: '1px solid #ddd',
                                    borderRadius: '4px',
                                    cursor: 'pointer'
                                }}
                            />
                        </Grid>
                        <Grid item xs={3} sx={{ display: 'flex', alignItems: 'center' }}>
                            <Box sx={{ width: '100%', height: 40, borderRadius: 1, bgcolor: editType.color, border: '1px solid #ddd' }} />
                        </Grid>
                    </Grid>
                    <FormControlLabel
                        control={<Switch checked={editType.isPaid} onChange={(e) => setEditType({ ...editType, isPaid: e.target.checked })} />}
                        label="Paid Leave"
                        sx={{ mt: 2 }}
                    />
                    <TextField
                        select
                        fullWidth
                        label="Deduct from Balance?"
                        margin="normal"
                        value={editType.isDeductible ? 'yes' : 'no'}
                        onChange={(e) => setEditType({
                            ...editType,
                            isDeductible: e.target.value === 'yes',
                            deductionValue: e.target.value === 'yes' ? (editType.deductionValue || 1.0) : 0
                        })}
                    >
                        <MenuItem value="yes">Yes (Count from balance)</MenuItem>
                        <MenuItem value="no">No (Don't count from balance)</MenuItem>
                    </TextField>
                    {editType.isDeductible && (
                        <TextField
                            fullWidth
                            label="Deduction Multiplier"
                            margin="normal"
                            type="number"
                            inputProps={{ step: "0.01", min: "0" }}
                            value={editType.deductionValue !== undefined ? editType.deductionValue : 1}
                            onChange={(e) => setEditType({ ...editType, deductionValue: e.target.value })}
                            helperText="Standard is 1.0. Use 0.45 for Half Day."
                        />
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenEdit(false)}>Cancel</Button>
                    <Button variant="contained" onClick={handleEdit}>Save</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default LeaveTypes;
