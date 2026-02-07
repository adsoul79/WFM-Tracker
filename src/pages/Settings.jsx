import React from 'react';
import { Box, Typography, Grid, Paper, Card, CardContent, CardActionArea, Icon } from '@mui/material';
import { People, Person, ListAlt, ArrowForwardIos, CalendarToday } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

const Settings = () => {
    const navigate = useNavigate();

    const settingCards = [
        {
            title: 'Employee Management',
            description: 'Manage workforce details, join dates, and entitlements.',
            icon: <People sx={{ fontSize: 40, color: '#4F46E5' }} />,
            path: '/employees',
            count: 'Active Workforce'
        },
        {
            title: 'User Accounts',
            description: 'Control system access, roles, and password policies.',
            icon: <Person sx={{ fontSize: 40, color: '#7C3AED' }} />,
            path: '/users',
            count: 'System Access'
        },
        {
            title: 'Leave Types & Policy',
            description: 'Configure types, deduction values, and visual codes.',
            icon: <ListAlt sx={{ fontSize: 40, color: '#F59E0B' }} />,
            path: '/leave-types',
            count: 'Governance'
        },
        {
            title: 'Holidays Settings',
            description: 'Configure UAE Public Holidays for 2026 eligibility.',
            icon: <CalendarToday sx={{ fontSize: 40, color: '#10B981' }} />,
            path: '/holidays',
            count: 'Public Holidays'
        }
    ];

    return (
        <Box>
            <Box sx={{ pb: 4 }}>
                <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 800, mb: 1 }}>Administrative Hub</Typography>
                <Typography variant="body1" color="textSecondary" sx={{ opacity: 0.8 }}>
                    Centralized system configuration and team governance controls.
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {settingCards.map((card, index) => (
                    <Grid item xs={12} md={4} key={index}>
                        <Card
                            sx={{
                                borderRadius: '20px',
                                height: '100%',
                                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                border: '1px solid #e2e8f0',
                                '&:hover': {
                                    transform: 'translateY(-8px)',
                                    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0,0,0,0.04)',
                                    borderColor: 'primary.light'
                                }
                            }}
                        >
                            <CardActionArea
                                onClick={() => navigate(card.path)}
                                sx={{ height: '100%', p: 1 }}
                            >
                                <CardContent sx={{ p: 3 }}>
                                    <Box sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        width: 80,
                                        height: 80,
                                        borderRadius: '16px',
                                        bgcolor: 'rgba(79, 70, 229, 0.05)',
                                        mb: 3
                                    }}>
                                        {card.icon}
                                    </Box>

                                    <Typography variant="h6" sx={{ fontWeight: 800, mb: 1, display: 'flex', alignItems: 'center' }}>
                                        {card.title}
                                    </Typography>

                                    <Typography variant="body2" color="textSecondary" sx={{ mb: 4, lineHeight: 1.6, minHeight: 48 }}>
                                        {card.description}
                                    </Typography>

                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 'auto' }}>
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '1px' }}>
                                            {card.count}
                                        </Typography>
                                        <ArrowForwardIos sx={{ fontSize: 14, color: 'text.secondary' }} />
                                    </Box>
                                </CardContent>
                            </CardActionArea>
                        </Card>
                    </Grid>
                ))}
            </Grid>

            {/* System Information Footer */}
            <Paper sx={{ mt: 6, p: 4, borderRadius: '24px', bgcolor: '#F8FAFC', border: '1px dashed #cbd5e1' }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>System Governance Mode</Typography>
                <Typography variant="body2" color="textSecondary" sx={{ fontStyle: 'italic' }}>
                    Access to this hub is restricted to Super-User 'Zayed' only. All changes are logged for security and policy compliance.
                </Typography>
            </Paper>
        </Box>
    );
};

export default Settings;
