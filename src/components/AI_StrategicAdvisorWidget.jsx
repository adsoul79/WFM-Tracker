import React, { useMemo } from 'react';
import { Paper, Typography, Box, Button } from '@mui/material';
import { Lightbulb, ArrowForward, Stars } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AI_StrategicAdvisorWidget = () => {
    const { employees, leaveRecords } = useAppContext();

    const advice = useMemo(() => {
        const today = dayjs();
        const nextMonth = today.add(1, 'month');

        // Logic 1: Burnout Risk Prevention
        const highUtilizationEmps = employees.filter(e => (e.used / e.entitlement) > 0.75).length;
        if (highUtilizationEmps > employees.length * 0.3) {
            return {
                title: 'Burnout Mitigation',
                text: 'High utilization detected in 30% of staff. Recommend staggered wellness breaks for Q3.',
                impact: 'High'
            };
        }

        // Logic 2: Q4 Congestion Prevention
        const q4Start = dayjs().month(9).date(1); // Oct 1
        const lowUsageEmps = employees.filter(e => (e.used / e.entitlement) < 0.3).length;
        if (today.isBefore(q4Start) && lowUsageEmps > employees.length * 0.5) {
            return {
                title: 'Q4 Congestion Risk',
                text: 'Low annual leave uptake detected. Recommend "Use it or Lose it" push to avoid year-end caps.',
                impact: 'Medium'
            };
        }

        // Logic 3: Coverage Stability
        return {
            title: 'Operational Stability',
            text: 'Workforce availability is optimal for upcoming project cycles. Maintain current leave rotation.',
            impact: 'Low'
        };
    }, [employees, leaveRecords]);

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #1E293B 0%, #0F172A 100%)', color: 'white' }}>
            <Box sx={{ position: 'absolute', top: -10, right: -10, opacity: 0.1 }}>
                <Stars sx={{ fontSize: 120 }} />
            </Box>

            <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <Box sx={{ p: 1, borderRadius: '8px', bgcolor: 'rgba(255, 255, 255, 0.1)', color: '#FCD34D' }}>
                        <Lightbulb />
                    </Box>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>Strategic Advisor</Typography>
                </Box>

                <Typography variant="subtitle2" sx={{ color: '#FCD34D', fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    {advice.title}
                </Typography>

                <Typography variant="body2" sx={{ color: '#94A3B8', mb: 3, lineHeight: 1.6, minHeight: 60 }}>
                    {advice.text}
                </Typography>

                <Button
                    variant="outlined"
                    fullWidth
                    onClick={() => alert(`Cortex Strategic Roadmap [Q1-Q2]:\n\n1. Burnout Prevention Protocol (Active)\n2. Talent Retention Analysis (Beta)\n3. Automated Coverage Balancing (Development)\n4. Predictive Hiring Forecasting (Planned)`)}
                    endIcon={<ArrowForward />}
                    sx={{
                        textTransform: 'none',
                        fontWeight: 700,
                        borderRadius: '10px',
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                        color: 'white',
                        '&:hover': {
                            borderColor: 'white',
                            bgcolor: 'rgba(255, 255, 255, 0.05)'
                        }
                    }}
                >
                    View Strategic Roadmap
                </Button>
            </Box>
        </Paper>
    );
};

export default AI_StrategicAdvisorWidget;
