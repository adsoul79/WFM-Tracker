import React from 'react';
import { Box, Typography, Button, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { Assessment } from '@mui/icons-material';

const Analytics = () => {
    const navigate = useNavigate();

    return (
        <Box sx={{
            height: '60vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center'
        }}>
            <Paper sx={{ p: 6, borderRadius: '24px', maxWidth: 600, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
                <Assessment sx={{ fontSize: 80, color: '#4F46E5', mb: 3, opacity: 0.8 }} />
                <Typography variant="h4" sx={{ fontWeight: 900, mb: 2 }}>Intelligence Hub Consolidated</Typography>
                <Typography variant="body1" color="textSecondary" sx={{ mb: 4, lineHeight: 1.7 }}>
                    As part of the system audit and enterprise upgrade, all advanced analytics, trends, risk assessments, and executive summaries have been consolidated into the new **Intelligence Reports** module.
                </Typography>
                <Button
                    variant="contained"
                    size="large"
                    onClick={() => navigate('/reports')}
                    sx={{
                        borderRadius: '12px',
                        px: 4,
                        py: 1.5,
                        fontWeight: 700,
                        textTransform: 'none',
                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)'
                    }}
                >
                    Open Intelligence Reports
                </Button>
            </Paper>
        </Box>
    );
};

export default Analytics;
