import React from 'react';
import { Paper, Box, Typography, Button, Grid } from '@mui/material';
import { Add, FileDownload, Map, Settings } from '@mui/icons-material';

const ManagerQuickActions = ({ onAddLeave, onExport, onCoverageMap, onSettings, isAdminMode }) => {
    const actions = [
        {
            label: 'Add Leave',
            icon: <Add />,
            color: '#4F46E5',
            onClick: onAddLeave,
            available: isAdminMode
        },
        {
            label: 'Export Report',
            icon: <FileDownload />,
            color: '#10B981',
            onClick: onExport,
            available: isAdminMode
        },
        {
            label: 'Policy Settings',
            icon: <Settings />,
            color: '#F59E0B',
            onClick: onSettings,
            available: isAdminMode
        }
    ].filter(action => action.available);

    return (
        <Paper sx={{ p: 3, borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                Quick Actions
            </Typography>
            <Grid container spacing={2}>
                {actions.map((action, index) => (
                    <Grid item xs={6} sm={3} key={index}>
                        <Button
                            fullWidth
                            variant="outlined"
                            startIcon={action.icon}
                            onClick={action.onClick}
                            sx={{
                                borderRadius: '8px',
                                textTransform: 'none',
                                fontWeight: 600,
                                py: 1.5,
                                borderColor: action.color,
                                color: action.color,
                                '&:hover': {
                                    borderColor: action.color,
                                    bgcolor: `${action.color}10`,
                                    transform: 'translateY(-2px)',
                                    boxShadow: `0 4px 12px ${action.color}30`
                                },
                                transition: 'all 0.2s ease'
                            }}
                        >
                            {action.label}
                        </Button>
                    </Grid>
                ))}
            </Grid>
        </Paper>
    );
};

export default ManagerQuickActions;
