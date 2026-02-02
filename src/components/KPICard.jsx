import React from 'react';
import { Card, CardContent, Typography, Box, IconButton } from '@mui/material';
import { ArrowUpward, ArrowDownward, Remove } from '@mui/icons-material';

const KPICard = ({ title, value, subtitle, color, icon, trend, onClick, clickable = false }) => {
    const getTrendIcon = () => {
        if (!trend) return null;
        if (trend > 0) return <ArrowUpward sx={{ fontSize: 16, color: '#10B981' }} />;
        if (trend < 0) return <ArrowDownward sx={{ fontSize: 16, color: '#EF4444' }} />;
        return <Remove sx={{ fontSize: 16, color: '#6B7280' }} />;
    };

    const getTrendColor = () => {
        if (!trend) return 'textSecondary';
        if (trend > 0) return '#10B981';
        if (trend < 0) return '#EF4444';
        return '#6B7280';
    };

    return (
        <Card 
            sx={{ 
                height: '100%', 
                borderLeft: `4px solid ${color || '#4F46E5'}`,
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                cursor: clickable ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
                '&:hover': clickable ? {
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    transform: 'translateY(-2px)'
                } : {}
            }}
            onClick={clickable ? onClick : undefined}
        >
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box sx={{ flex: 1 }}>
                        <Typography variant="overline" color="textSecondary" sx={{ fontWeight: 600, letterSpacing: 1, fontSize: '0.7rem' }}>
                            {title}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
                            <Typography variant="h4" color="textPrimary" sx={{ fontWeight: 700 }}>
                                {value}
                            </Typography>
                            {trend !== undefined && (
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                    {getTrendIcon()}
                                    <Typography variant="caption" sx={{ color: getTrendColor(), fontWeight: 600 }}>
                                        {Math.abs(trend)}%
                                    </Typography>
                                </Box>
                            )}
                        </Box>
                        {subtitle && (
                            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5, fontSize: '0.85rem' }}>
                                {subtitle}
                            </Typography>
                        )}
                    </Box>
                    {icon && (
                        <Box sx={{ color: color || '#4F46E5', mt: 0.5 }}>
                            {icon}
                        </Box>
                    )}
                </Box>
            </CardContent>
        </Card>
    );
};

export default KPICard;
