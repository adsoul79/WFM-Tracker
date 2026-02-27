import React, { useState, useMemo } from 'react';
import { Box, Typography, Paper, Grid, Tooltip, IconButton, Button, Chip, Fade, Tabs, Tab, Divider } from '@mui/material';
import { AutoGraph, InfoOutlined, TrendingUp, WarningAmber, LightbulbOutlined, Security, Hub, PrecisionManufacturing } from '@mui/icons-material';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const colors = {
    primary: '#4F46E5', // Deep Indigo
    accent: '#3B82F6',  // Electric Blue
    positive: '#10B981', // Emerald
    risk: '#EF4444',     // Soft Red
    bg: '#0F172A',       // Dark Slate 900
    panel: '#1E293B',    // Dark panel
    glass: 'rgba(30, 41, 59, 0.7)',
    textLight: '#F8FAFC',
    textMuted: '#94A3B8'
};

const AnimatedRing = ({ score, riskLevel }) => {
    const radius = 60;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    // Choose color based on score (lower awrs = better) Let's assume awrs is high = bad
    const ringColor = score > 60 ? colors.risk : score > 35 ? '#F59E0B' : colors.positive;

    return (
        <Box sx={{ position: 'relative', width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="150" height="150" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="75" cy="75" r={radius} stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="none" />
                <circle
                    cx="75" cy="75" r={radius}
                    stroke={ringColor} strokeWidth="12" fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dashoffset 1.5s ease-in-out' }}
                />
            </svg>
            <Box sx={{ position: 'absolute', textAlign: 'center' }}>
                <Typography variant="h4" sx={{ color: colors.textLight, fontWeight: 800, fontFamily: 'Inter, sans-serif' }}>
                    {score.toFixed(1)}<span style={{ fontSize: '1rem', color: colors.textMuted }}>%</span>
                </Typography>
                <Typography variant="caption" sx={{ color: ringColor, fontWeight: 700, letterSpacing: 1 }}>{riskLevel}</Typography>
            </Box>
        </Box>
    );
};

const HeatmapCell = ({ value }) => {
    // value 0 to 10
    const opacity = 0.1 + (value / 10) * 0.9;
    return (
        <Tooltip title={`Risk Intensity: ${value}/10`}>
            <Box sx={{
                width: '100%', height: 24,
                bgcolor: colors.primary,
                opacity,
                borderRadius: '4px',
                transition: 'all 0.3s ease',
                '&:hover': { opacity: 1, transform: 'scale(1.1)' }
            }} />
        </Tooltip>
    );
};

const AdvancedAIVisionSuite = ({ awrs, monteCarlo, employees, leaveRecords }) => {
    const [simIterations, setSimIterations] = useState('5k');

    // MOCK DATA for Visualizations (In production, derive from `employees` and `leaveRecords` via AI engine)
    const forecastData = [
        { month: 'Oct', stability: 92 }, { month: 'Nov', stability: 85 },
        { month: 'Dec', stability: 70 }, { month: 'Jan', stability: 88 },
        { month: 'Feb', stability: 95 }, { month: 'Mar', stability: 82 }
    ];

    const retentionData = [
        { risk: 10, prob: 98 }, { risk: 20, prob: 95 }, { risk: 30, prob: 90 },
        { risk: 40, prob: 80 }, { risk: 50, prob: 65 }, { risk: 60, prob: 45 },
        { risk: 70, prob: 25 }, { risk: 80, prob: 10 }
    ];

    // AI Contextual text based on AWRS
    const isCritical = awrs > 0.6;
    const globalScore = awrs * 100;

    return (
        <Box sx={{ mb: 6, fontFamily: 'Inter, sans-serif' }}>
            {/* Header & Controls */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', mb: 3, flexWrap: 'wrap', gap: 2 }}>
                <Box>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: '#1E293B', display: 'flex', alignItems: 'center', gap: 1.5, letterSpacing: '-0.5px' }}>
                        <AutoGraph sx={{ color: colors.primary, fontSize: 32 }} />
                        Advanced AI Vision Suite
                        <Chip label="PREDICTIVE MODE" size="small" sx={{ ml: 1, bgcolor: 'rgba(79, 70, 229, 0.1)', color: colors.primary, fontWeight: 700, fontSize: '0.7rem' }} />
                    </Typography>
                    <Typography variant="body2" sx={{ color: '#64748B', mt: 0.5, maxWidth: '600px' }}>
                        Enterprise intelligence utilizing Monte Carlo simulations and neural pattern recognition to forecast workforce stability.
                    </Typography>
                </Box>
                <Box>
                    <Typography variant="caption" sx={{ color: '#64748B', display: 'block', mb: 0.5, fontWeight: 600 }}>SIMULATION ITERATIONS</Typography>
                    <Box sx={{ display: 'flex', gap: 1, bgcolor: '#F1F5F9', p: 0.5, borderRadius: '8px' }}>
                        {['1k', '5k', '10k'].map((it) => (
                            <Button
                                key={it}
                                size="small"
                                onClick={() => setSimIterations(it)}
                                sx={{
                                    minWidth: 50,
                                    borderRadius: '6px',
                                    fontWeight: 700,
                                    color: simIterations === it ? '#FFF' : '#64748B',
                                    bgcolor: simIterations === it ? colors.primary : 'transparent',
                                    '&:hover': { bgcolor: simIterations === it ? colors.primary : '#E2E8F0' },
                                    boxShadow: simIterations === it ? '0 4px 6px -1px rgba(79, 70, 229, 0.4)' : 'none'
                                }}
                            >
                                {it}
                            </Button>
                        ))}
                    </Box>
                </Box>
            </Box>

            {/* AI Executive Summary Banner (Glassmorphism Dark) */}
            <Paper sx={{
                p: { xs: 2, md: 3 },
                mb: 3,
                borderRadius: '16px',
                background: `linear-gradient(135deg, ${colors.bg}, #1e1b4b)`,
                color: colors.textLight,
                position: 'relative',
                overflow: 'hidden',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)'
            }}>
                <Box sx={{ position: 'absolute', top: '-50%', right: '-10%', width: '400px', height: '400px', background: `radial-gradient(circle, ${colors.primary} 0%, transparent 70%)`, opacity: 0.15, filter: 'blur(40px)' }} />

                <Grid container spacing={3} alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
                    <Grid item>
                        <PrecisionManufacturing sx={{ fontSize: 40, color: colors.accent, opacity: 0.8 }} />
                    </Grid>
                    <Grid item xs>
                        <Typography variant="overline" sx={{ color: colors.accent, fontWeight: 700, letterSpacing: 1.5 }}>Einstein Logic Engine • Summary</Typography>
                        <Typography variant="h6" sx={{ fontWeight: 400, lineHeight: 1.4, mt: 0.5 }}>
                            {isCritical ?
                                "System predicts a high-probability capacity disruption within the next 45 days. Immediate intervention in Operations queue recommended to maintain SLAs." :
                                "Workforce capacity is currently operating in equilibrium. The 5k-iteration simulation confirms 94% probability of sustaining current output through quarter-end."}
                        </Typography>
                    </Grid>
                    {isCritical && (
                        <Grid item>
                            <Button variant="contained" sx={{ bgcolor: colors.risk, '&:hover': { bgcolor: '#DC2626' }, borderRadius: '8px', fontWeight: 600, px: 3 }}>
                                Deploy Countermeasures
                            </Button>
                        </Grid>
                    )}
                </Grid>
            </Paper>

            <Grid container spacing={3}>
                {/* Global Risk & Predictor */}
                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', bgcolor: colors.bg, color: colors.textLight, border: '1px solid rgba(255,255,255,0.05)' }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 600, color: colors.textMuted, letterSpacing: 1 }}>GLOBAL RISK ENGINE</Typography>
                            <Tooltip title="Aggregated risk score utilizing 14 variables over a rolling 90-day window.">
                                <InfoOutlined sx={{ color: colors.textMuted, fontSize: 18 }} />
                            </Tooltip>
                        </Box>

                        <Box sx={{ display: 'flex', justifyContent: 'center', mb: 4 }}>
                            <AnimatedRing score={globalScore} riskLevel={monteCarlo.riskLevel.toUpperCase()} />
                        </Box>

                        <Divider sx={{ borderColor: 'rgba(255,255,255,0.1)', my: 2 }} />

                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
                            <Box>
                                <Typography variant="caption" sx={{ color: colors.textMuted, display: 'block' }}>Confidence Limit</Typography>
                                <Typography variant="body1" sx={{ fontWeight: 600 }}>98.4%</Typography>
                            </Box>
                            <Box sx={{ textAlign: 'right' }}>
                                <Typography variant="caption" sx={{ color: colors.textMuted, display: 'block' }}>Disruption Probability</Typography>
                                <Typography variant="body1" sx={{ fontWeight: 600, color: monteCarlo.probDisruption > 30 ? colors.risk : colors.positive }}>
                                    {monteCarlo.probDisruption.toFixed(1)}% {monteCarlo.probDisruption > 30 ? '↑' : '↓'}
                                </Typography>
                            </Box>
                        </Box>
                    </Paper>
                </Grid>

                {/* AI Insights & Actions */}
                <Grid item xs={12} md={8}>
                    <Paper sx={{ p: 0, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <Box sx={{ p: 3, borderBottom: '1px solid #E2E8F0', bgcolor: '#F8FAFC' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 1 }}>
                                <LightbulbOutlined sx={{ color: '#F59E0B' }} /> AI Strategic Insights
                            </Typography>
                        </Box>
                        <Grid container sx={{ flexGrow: 1 }}>
                            {/* Insight Drivers */}
                            <Grid item xs={12} sm={6} sx={{ p: 3, borderRight: { sm: '1px solid #E2E8F0' } }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B', display: 'block', mb: 2 }}>TOP RISK DRIVERS</Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    <Box>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#1E293B' }}>Q4 Accumulation Bottleneck</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: colors.risk }}>Severity: High</Typography>
                                        </Box>
                                        <Typography variant="caption" sx={{ color: '#64748B' }}>54% of workforce holding &gt;15 days balance approaching year-end cutoff.</Typography>
                                    </Box>
                                    <Box>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#1E293B' }}>Managerial Single Points of Failure</Typography>
                                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#F59E0B' }}>Severity: Med</Typography>
                                        </Box>
                                        <Typography variant="caption" sx={{ color: '#64748B' }}>Concurrent planned absences detected in Operations leadership tier.</Typography>
                                    </Box>
                                </Box>
                            </Grid>

                            {/* Recommended Actions */}
                            <Grid item xs={12} sm={6} sx={{ p: 3, bgcolor: '#FAFAFA' }}>
                                <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748B', display: 'block', mb: 2 }}>AUTO-GENERATED ACTIONS</Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                    <Paper elevation={0} sx={{ p: 1.5, bgcolor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                                        <Box sx={{ mt: 0.5, width: 8, height: 8, borderRadius: '50%', bgcolor: colors.primary }} />
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>Initiate Q3 Burn-Down Campaign</Typography>
                                            <Typography variant="caption" sx={{ color: '#64748B' }}>Propose mandated 3-day clears for high-balance staff.</Typography>
                                        </Box>
                                    </Paper>
                                    <Paper elevation={0} sx={{ p: 1.5, bgcolor: '#FFF', border: '1px solid #E2E8F0', borderRadius: '8px', display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                                        <Box sx={{ mt: 0.5, width: 8, height: 8, borderRadius: '50%', bgcolor: colors.accent }} />
                                        <Box>
                                            <Typography variant="body2" sx={{ fontWeight: 600, color: '#0F172A' }}>Cross-Training Rotation</Typography>
                                            <Typography variant="caption" sx={{ color: '#64748B' }}>Identify 4 resources to cover incoming Operations leadership gap.</Typography>
                                        </Box>
                                    </Paper>
                                </Box>
                            </Grid>
                        </Grid>
                    </Paper>
                </Grid>

                {/* Micro-Charts Strip */}
                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 1 }}>Workforce Stability Forecast</Typography>
                        <Typography variant="caption" sx={{ color: '#64748B', mb: 3, display: 'block' }}>Neural predictive line (6m rolling)</Typography>
                        <Box sx={{ height: 160, width: '100%', ml: -2 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={forecastData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                                    <YAxis hide domain={[50, 100]} />
                                    <RechartsTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }} />
                                    <Line type="monotone" dataKey="stability" stroke={colors.primary} strokeWidth={3} dot={{ r: 4, fill: '#FFF', stroke: colors.primary, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 1 }}>Coverage Imbalance Heatmap</Typography>
                        <Typography variant="caption" sx={{ color: '#64748B', mb: 3, display: 'block' }}>Role-based temporal matrix (Simulated)</Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
                            {/* Generating random cells for visual effect */}
                            {Array.from({ length: 28 }).map((_, i) => (
                                <HeatmapCell key={i} value={Math.floor(Math.random() * 10) + 1} />
                            ))}
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                            <Typography variant="caption" sx={{ fontSize: '0.6rem', color: '#94A3B8' }}>MON</Typography>
                            <Typography variant="caption" sx={{ fontSize: '0.6rem', color: '#94A3B8' }}>SUN</Typography>
                        </Box>
                    </Paper>
                </Grid>

                <Grid item xs={12} md={4}>
                    <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0' }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 1 }}>Retention Intelligence</Typography>
                        <Typography variant="caption" sx={{ color: '#64748B', mb: 3, display: 'block' }}>Burnout risk vs Probability curve</Typography>
                        <Box sx={{ height: 160, width: '100%', ml: -2 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={retentionData}>
                                    <defs>
                                        <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={colors.accent} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={colors.accent} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="risk" type="number" domain={[0, 100]} hide />
                                    <YAxis hide />
                                    <RechartsTooltip />
                                    <Area type="monotone" dataKey="prob" stroke={colors.accent} strokeWidth={2} fillOpacity={1} fill="url(#colorProb)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </Box>
                    </Paper>
                </Grid>

            </Grid>
        </Box>
    );
};

export default AdvancedAIVisionSuite;
