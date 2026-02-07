import React, { useMemo, useState, useEffect } from 'react';
import { Paper, Typography, Box, Chip, Fade, LinearProgress, Stack, Grow } from '@mui/material';
import { AutoAwesome, Bolt, Psychology, TrendingUp, WarningAmber, ShieldOutlined, Memory } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';
import dayjs from 'dayjs';

const AICortex = () => {
    const { employees, leaveRecords, isHoliday } = useAppContext();
    const [thinking, setThinking] = useState(true);
    const [insightIndex, setInsightIndex] = useState(0);

    // AI Simulation Effect
    useEffect(() => {
        const timer = setTimeout(() => setThinking(false), 1500);
        return () => clearTimeout(timer);
    }, [leaveRecords]); // Re-think when data changes

    // Cycle through insights
    useEffect(() => {
        const interval = setInterval(() => {
            setInsightIndex(prev => (prev + 1) % 3);
        }, 8000);
        return () => clearInterval(interval);
    }, []);

    const analysis = useMemo(() => {
        const today = dayjs();
        const next30Days = today.add(30, 'days');

        // 1. Coverage Prediction
        const activeEmployees = employees.filter(e => e.status === 'Active');
        const teamSize = activeEmployees.length;

        let lowestCoverageDay = { date: null, count: teamSize };
        let highRiskCount = 0;
        let conflictDates = [];

        // Scan next 30 days
        for (let d = 0; d < 30; d++) {
            const current = today.add(d, 'day');
            if (current.day() === 0 || current.day() === 6) continue; // Skip weekends

            const away = leaveRecords.filter(l => {
                const start = dayjs(l.startDate);
                const end = dayjs(l.endDate);
                return current.isSameOrAfter(start, 'day') && current.isSameOrBefore(end, 'day');
            }).length;

            if ((teamSize - away) < lowestCoverageDay.count) {
                lowestCoverageDay = { date: current, count: teamSize - away };
            }
        }

        // 2. Burnout Risk Modeling
        const burnoutCandidates = employees.filter(e => {
            const usage = (e.used / e.entitlement) * 100;
            return usage > 80;
        });

        // 3. Pattern Recognition (Micro-absences)
        const microAbsences = employees.filter(e => {
            const shortLeaves = leaveRecords.filter(l => {
                return String(l.employeeId) === String(e.id) &&
                    dayjs(l.startDate).isSame(dayjs(l.endDate), 'day');
            }).length;
            return shortLeaves > 3;
        });

        // 4. Generative Briefing Construction
        const hour = new Date().getHours();
        const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

        const briefings = [
            `I've analyzed the next 30 days. Coverage is projected to hit a low of ${Math.round((lowestCoverageDay.count / teamSize) * 100)}% on ${lowestCoverageDay.date?.format('MMM D')}. Recommend restricting further approvals for this week.`,
            `${burnoutCandidates.length} employees are showing signs of entitlement exhaustion (>80% used). Consider scheduling well-being check-ins before Q4.`,
            `Pattern Alert: ${microAbsences.length} staff members have frequent 1-day absences. This pattern often precedes long-term sick leave.`
        ];

        return {
            briefings,
            burnoutCount: burnoutCandidates.length,
            microPatternCount: microAbsences.length,
            lowestCoverage: Math.round((lowestCoverageDay.count / teamSize) * 100),
            projectedLowDate: lowestCoverageDay.date
        };
    }, [employees, leaveRecords]);

    return (
        <Paper
            elevation={0}
            sx={{
                p: 3,
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #1a1c2e 0%, #121212 100%)',
                color: 'white',
                position: 'relative',
                overflow: 'hidden',
                minHeight: '220px',
                border: '1px solid rgba(255,255,255,0.1)'
            }}
        >
            {/* Neural Background Effect */}
            <Box sx={{
                position: 'absolute',
                top: '-50%',
                right: '-20%',
                width: '300px',
                height: '300px',
                background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(0,0,0,0) 70%)',
                borderRadius: '50%',
                animation: 'pulse 4s infinite ease-in-out',
                zIndex: 0
            }} />

            {/* Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, position: 'relative', zIndex: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{
                        p: 0.8,
                        borderRadius: '12px',
                        bgcolor: 'rgba(99,102,241,0.2)',
                        display: 'flex',
                        color: '#818cf8'
                    }}>
                        <Psychology fontSize="small" />
                    </Box>
                    <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#e0e7ff', letterSpacing: '0.5px' }}>
                            TAWASOL CORTEX
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#6366f1', display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            {thinking ? (
                                <>
                                    <Bolt sx={{ fontSize: 10, animation: 'pulse 1s infinite' }} />
                                    ANALYZING NEURAL PATTERNS...
                                </>
                            ) : (
                                <>
                                    <AutoAwesome sx={{ fontSize: 10 }} />
                                    PREDICTIVE MODEL ACTIVE
                                </>
                            )}
                        </Typography>
                    </Box>
                </Box>

                {thinking && <LinearProgress sx={{ width: 60, borderRadius: 2, height: 4, bgcolor: 'rgba(255,255,255,0.1)' }} />}
            </Box>

            {/* Main Insight Feed */}
            <Box sx={{ position: 'relative', zIndex: 2, minHeight: '80px' }}>
                <Fade in={!thinking} timeout={800}>
                    <Typography
                        variant="h6"
                        sx={{
                            fontWeight: 500,
                            lineHeight: 1.6,
                            fontSize: '1.1rem',
                            background: 'linear-gradient(90deg, #ffffff 0%, #a5b4fc 100%)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            mb: 2
                        }}
                    >
                        "{analysis.briefings[insightIndex]}"
                    </Typography>
                </Fade>

                {/* Progress Indicators */}
                <Stack direction="row" spacing={0.5} sx={{ width: '100%', maxWidth: '100px' }}>
                    {[0, 1, 2].map((i) => (
                        <Box
                            key={i}
                            sx={{
                                height: '2px',
                                flex: 1,
                                borderRadius: '2px',
                                bgcolor: i === insightIndex ? '#6366f1' : 'rgba(255,255,255,0.1)',
                                transition: 'all 0.3s ease'
                            }}
                        />
                    ))}
                </Stack>
            </Box>

            {/* Metric Chips */}
            <Stack direction="row" spacing={1} sx={{ mt: 4, position: 'relative', zIndex: 2 }}>
                <Chip
                    icon={<TrendingUp sx={{ fontSize: 14, color: '#4ade80 !important' }} />}
                    label="Productivity: Optimal"
                    size="small"
                    sx={{
                        bgcolor: 'rgba(74, 222, 128, 0.1)',
                        color: '#4ade80',
                        fontSize: '0.7rem',
                        border: '1px solid rgba(74, 222, 128, 0.2)'
                    }}
                />

                {analysis.burnoutCount > 0 && (
                    <Chip
                        icon={<WarningAmber sx={{ fontSize: 14, color: '#fbbf24 !important' }} />}
                        label={`${analysis.burnoutCount} Fatigue Risks`}
                        size="small"
                        sx={{
                            bgcolor: 'rgba(251, 191, 36, 0.1)',
                            color: '#fbbf24',
                            fontSize: '0.7rem',
                            border: '1px solid rgba(251, 191, 36, 0.2)'
                        }}
                    />
                )}

                {analysis.lowestCoverage < 70 && (
                    <Chip
                        icon={<ShieldOutlined sx={{ fontSize: 14, color: '#f87171 !important' }} />}
                        label={`Low Coverage: ${analysis.projectedLowDate?.format('DD MMM')}`}
                        size="small"
                        sx={{
                            bgcolor: 'rgba(248, 113, 113, 0.1)',
                            color: '#f87171',
                            fontSize: '0.7rem',
                            border: '1px solid rgba(248, 113, 113, 0.2)'
                        }}
                    />
                )}
            </Stack>

            <style>
                {`
                    @keyframes pulse {
                        0% { opacity: 0.8; transform: scale(1); }
                        50% { opacity: 0.4; transform: scale(1.1); }
                        100% { opacity: 0.8; transform: scale(1); }
                    }
                `}
            </style>
        </Paper>
    );
};

export default AICortex;
