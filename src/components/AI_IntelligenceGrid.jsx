import React from 'react';
import { Grid, Box, Typography, Button } from '@mui/material';
import AI_TrendPulseWidget from './AI_TrendPulseWidget';
import AI_CapacityForecasterWidget from './AI_CapacityForecasterWidget';
import AI_CultureSentinelWidget from './AI_CultureSentinelWidget';
import AI_PolicyComplianceWidget from './AI_PolicyComplianceWidget';
import AI_CoverageHeatmapWidget from './AI_CoverageHeatmapWidget';
import AI_StrategicAdvisorWidget from './AI_StrategicAdvisorWidget';
import AI_ConciergeWidget from './AI_ConciergeWidget';
import { AutoAwesome, Bolt } from '@mui/icons-material';

const AI_IntelligenceGrid = () => {
    const handleLiveInsights = () => {
        alert('Cortex Live Analysis: Fetching real-time workforce telemetry...\n\nStatus: 100% Sync Accuracy\nActive Streams: 12\nAnomaly Detection: Active');
    };

    return (
        <Box sx={{ mb: 4 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box sx={{
                        p: 1,
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)'
                    }}>
                        <AutoAwesome sx={{ color: 'white', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" sx={{ fontWeight: 900, letterSpacing: '-0.02em', color: '#0F172A', lineHeight: 1 }}>
                            Cortex <span style={{ color: '#4F46E5' }}>Intelligence Suite</span>
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748B', fontWeight: 600 }}>v3.5 - Advanced Trending Engine</Typography>
                    </Box>
                </Box>
                <Button
                    variant="contained"
                    size="small"
                    onClick={handleLiveInsights}
                    startIcon={<Bolt sx={{ fontSize: 16 }} />}
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: '8px',
                        bgcolor: '#4F46E5',
                        '&:hover': { bgcolor: '#4338CA' },
                        boxShadow: 'none',
                        px: 2
                    }}
                >
                    Live Insights
                </Button>
            </Box>

            <Grid container spacing={2}>
                {/* Single Row of 6 Widgets */}
                <Grid item xs={12} sm={6} md={2}>
                    <AI_TrendPulseWidget />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                    <AI_CapacityForecasterWidget />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                    <AI_CultureSentinelWidget />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                    <AI_PolicyComplianceWidget />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                    <AI_CoverageHeatmapWidget />
                </Grid>
                <Grid item xs={12} sm={6} md={2}>
                    <AI_StrategicAdvisorWidget />
                </Grid>

                {/* Interactive Layer */}
                <Grid item xs={12}>
                    <AI_ConciergeWidget />
                </Grid>
            </Grid>
        </Box>
    );
};

export default AI_IntelligenceGrid;
