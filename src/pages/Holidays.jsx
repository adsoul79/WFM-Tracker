import React, { useState } from 'react';
import { Box, Typography, Paper, TextField, Button, Divider, Chip, Grid, Card, CardContent } from '@mui/material';
import { CalendarToday, Add, Delete, EventAvailable } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const Holidays = () => {
    const { publicHolidays, addHoliday, updateHoliday, removeHoliday } = useAppContext();
    const [newHoliday, setNewHoliday] = useState({ name: '', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') });

    const sortedHolidays = [...(publicHolidays || [])].sort((a, b) => dayjs(a.startDate).diff(dayjs(b.startDate)));

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800, mb: 1 }}>Holiday Management</Typography>
                <Typography variant="body1" color="textSecondary" sx={{ opacity: 0.8 }}>
                    Configure UAE Public Holidays for accurate leave entitlement calculations.
                </Typography>
            </Box>

            <Grid container spacing={4}>
                {/* Add New Holiday Panel */}
                <Grid item xs={12} md={5}>
                    <Paper sx={{ p: 4, borderRadius: '24px', position: 'sticky', top: 100 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
                            <Add color="primary" /> Add New Holiday
                        </Typography>

                        <TextField
                            fullWidth
                            label="Holiday Name"
                            value={newHoliday.name}
                            onChange={(e) => setNewHoliday({ ...newHoliday, name: e.target.value })}
                            sx={{ mb: 3 }}
                            placeholder="e.g., Eid Al Fitr"
                        />

                        <Grid container spacing={2} sx={{ mb: 3 }}>
                            <Grid item xs={6}>
                                <TextField
                                    fullWidth
                                    label="Start Date"
                                    type="date"
                                    InputLabelProps={{ shrink: true }}
                                    value={newHoliday.startDate}
                                    onChange={(e) => setNewHoliday({ ...newHoliday, startDate: e.target.value })}
                                />
                            </Grid>
                            <Grid item xs={6}>
                                <TextField
                                    fullWidth
                                    label="End Date"
                                    type="date"
                                    InputLabelProps={{ shrink: true }}
                                    value={newHoliday.endDate}
                                    onChange={(e) => setNewHoliday({ ...newHoliday, endDate: e.target.value })}
                                />
                            </Grid>
                        </Grid>

                        <Button
                            variant="contained"
                            fullWidth
                            disabled={!newHoliday.name}
                            onClick={() => {
                                addHoliday(newHoliday.name, newHoliday.startDate, newHoliday.endDate);
                                setNewHoliday({ name: '', startDate: dayjs().format('YYYY-MM-DD'), endDate: dayjs().format('YYYY-MM-DD') });
                            }}
                            sx={{
                                borderRadius: '12px',
                                py: 1.5,
                                textTransform: 'none',
                                fontWeight: 800,
                                boxShadow: '0 10px 15px -3px rgba(79, 70, 229, 0.3)'
                            }}
                        >
                            Confirm Holiday Addition
                        </Button>
                    </Paper>
                </Grid>

                {/* Holidays List */}
                <Grid item xs={12} md={7}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {sortedHolidays.length === 0 ? (
                            <Paper sx={{ p: 6, textAlign: 'center', borderRadius: '24px', bgcolor: '#F8FAFC' }}>
                                <CalendarToday sx={{ fontSize: 48, color: 'text.disabled', mb: 2 }} />
                                <Typography color="textSecondary">No public holidays configured for 2026.</Typography>
                            </Paper>
                        ) : (
                            sortedHolidays.map(holiday => {
                                const days = dayjs(holiday.endDate).diff(dayjs(holiday.startDate), 'day') + 1;
                                return (
                                    <Paper
                                        key={holiday.id}
                                        sx={{
                                            p: 3,
                                            borderRadius: '20px',
                                            border: '1px solid #e2e8f0',
                                            transition: 'all 0.2s',
                                            '&:hover': { borderColor: 'primary.light', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }
                                        }}
                                    >
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                                            <Box>
                                                <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main' }}>{holiday.name}</Typography>
                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                                                    <EventAvailable sx={{ fontSize: 16, color: 'text.secondary' }} />
                                                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase' }}>
                                                        {dayjs(holiday.startDate).format('DD MMM')} — {dayjs(holiday.endDate).format('DD MMM YYYY')}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                            <Chip
                                                label={`${days} day${days > 1 ? 's' : ''}`}
                                                size="small"
                                                sx={{
                                                    fontWeight: 800,
                                                    bgcolor: 'rgba(79, 70, 229, 0.05)',
                                                    color: 'primary.main',
                                                    borderRadius: '8px'
                                                }}
                                            />
                                        </Box>

                                        <Divider sx={{ my: 2, borderStyle: 'dashed' }} />

                                        <Grid container spacing={2} sx={{ mb: 2 }}>
                                            <Grid item xs={6}>
                                                <TextField
                                                    label="Edit Start" type="date" size="small" fullWidth
                                                    InputLabelProps={{ shrink: true }}
                                                    value={holiday.startDate}
                                                    onChange={(e) => updateHoliday(holiday.id, { startDate: e.target.value })}
                                                    variant="outlined"
                                                />
                                            </Grid>
                                            <Grid item xs={6}>
                                                <TextField
                                                    label="Edit End" type="date" size="small" fullWidth
                                                    InputLabelProps={{ shrink: true }}
                                                    value={holiday.endDate}
                                                    onChange={(e) => updateHoliday(holiday.id, { endDate: e.target.value })}
                                                    variant="outlined"
                                                />
                                            </Grid>
                                        </Grid>

                                        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                            <Button
                                                size="small"
                                                color="error"
                                                startIcon={<Delete />}
                                                onClick={() => {
                                                    if (window.confirm(`Delete holiday "${holiday.name}"?`)) removeHoliday(holiday.id);
                                                }}
                                                sx={{ textTransform: 'none', fontWeight: 700 }}
                                            >
                                                Remove Holiday
                                            </Button>
                                        </Box>
                                    </Paper>
                                );
                            })
                        )}
                    </Box>
                </Grid>
            </Grid>
        </Box>
    );
};

export default Holidays;
