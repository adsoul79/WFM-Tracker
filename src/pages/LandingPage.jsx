import React, { useState } from 'react';
import { Box, Typography, Paper, Button, Container, Fade, Chip, Divider, TextField } from '@mui/material';
import { LockOutlined, FiberManualRecord } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const LandingPage = () => {
    const { login } = useAppContext();
    const [isLoading, setIsLoading] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        if (!username || !password) {
            setError('Please enter both username and password');
            return;
        }
        setIsLoading(true);
        setError('');

        // Simulate a short network delay for better UX
        setTimeout(() => {
            const result = login(username, password);
            if (!result.success) {
                setError(result.message);
                setIsLoading(false);
            }
        }, 800);
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #e0e7ff 0%, #ede9fe 50%, #fae8ff 100%)',
                position: 'relative',
                overflow: 'hidden',
                p: 4
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', md: 'row' },
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: { xs: 8, md: 12, lg: 16 },
                    maxWidth: '1200px',
                    width: '100%',
                    zIndex: 1
                }}
            >
                {/* Left Section - Branding */}
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        textAlign: { xs: 'center', md: 'left' },
                        maxWidth: '480px'
                    }}
                >
                    <Chip
                        icon={<FiberManualRecord sx={{ fontSize: 8, color: '#6366f1 !important' }} />}
                        label="INTERNAL PLATFORM"
                        sx={{
                            mb: 3,
                            bgcolor: 'rgba(99, 102, 241, 0.1)',
                            color: '#6366f1',
                            fontWeight: 700,
                            fontSize: '0.7rem',
                            letterSpacing: '0.5px',
                            width: 'fit-content',
                            border: '1px solid rgba(99, 102, 241, 0.2)',
                            height: '28px',
                            mx: { xs: 'auto', md: 0 }
                        }}
                    />

                    <Typography
                        variant="h1"
                        sx={{
                            fontWeight: 900,
                            fontSize: { xs: '2.5rem', md: '3.5rem' },
                            color: '#0f172a',
                            mb: 1.5,
                            letterSpacing: '-1.5px',
                            lineHeight: 1.1
                        }}
                    >
                        TAWASOL
                    </Typography>

                    <Typography
                        variant="h6"
                        sx={{
                            color: '#64748b',
                            fontWeight: 400,
                            mb: 4,
                            fontSize: '1.2rem',
                            letterSpacing: '0.3px'
                        }}
                    >
                        Workforce Intelligence Tracker
                    </Typography>

                    <Typography
                        variant="body1"
                        sx={{
                            color: '#64748b',
                            fontStyle: 'italic',
                            lineHeight: 1.7,
                            fontSize: '1rem',
                            mb: 6
                        }}
                    >
                        "Intelligent leave management for the modern enterprise.<br />
                        Secure, seamless, and efficient."
                    </Typography>

                    <Box>
                        <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600, display: 'block', fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                            PROTECTED SYSTEM
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.65rem', fontWeight: 600 }}>
                            Authorized Personnel Only © 2026
                        </Typography>
                    </Box>
                </Box>

                {/* Right Section - Login Card */}
                <Box sx={{ width: '100%', maxWidth: '420px' }}>
                    <Fade in={true} timeout={1000}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: { xs: 4, sm: 6 },
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                borderRadius: '32px',
                                background: 'white',
                                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.08)',
                                border: '1px solid rgba(0, 0, 0, 0.02)'
                            }}
                        >
                            {/* Lock Icon */}
                            <Box
                                sx={{
                                    width: 56,
                                    height: 56,
                                    borderRadius: '16px',
                                    bgcolor: 'rgba(99, 102, 241, 0.1)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    mb: 3
                                }}
                            >
                                <LockOutlined sx={{ fontSize: 28, color: '#6366f1' }} />
                            </Box>

                            <Typography
                                variant="h5"
                                component="h1"
                                gutterBottom
                                sx={{
                                    fontWeight: 800,
                                    textAlign: 'center',
                                    color: '#0f172a',
                                    mb: 1
                                }}
                            >
                                Welcome back
                            </Typography>

                            <Box component="form" onSubmit={handleLogin} sx={{ width: '100%' }}>
                                <TextField
                                    fullWidth
                                    label="Username"
                                    variant="outlined"
                                    margin="normal"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="Enter your username"
                                    disabled={isLoading}
                                    sx={{
                                        '& .MuiOutlinedInput-root': {
                                            borderRadius: '12px',
                                        }
                                    }}
                                />
                                <TextField
                                    fullWidth
                                    label="Password"
                                    type="password"
                                    variant="outlined"
                                    margin="normal"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    disabled={isLoading}
                                    sx={{
                                        mb: 3,
                                        '& .MuiOutlinedInput-root': {
                                            borderRadius: '12px',
                                        }
                                    }}
                                />

                                {error && (
                                    <Typography color="error" variant="caption" sx={{ mb: 2, display: 'block', textAlign: 'center', fontWeight: 600 }}>
                                        {error}
                                    </Typography>
                                )}

                                <Button
                                    fullWidth
                                    size="large"
                                    type="submit"
                                    variant="contained"
                                    disabled={isLoading}
                                    sx={{
                                        py: 1.5,
                                        borderRadius: '12px',
                                        textTransform: 'none',
                                        fontSize: '1rem',
                                        fontWeight: 700,
                                        boxShadow: '0 4px 12px rgba(79, 70, 229, 0.2)',
                                        '&:hover': {
                                            boxShadow: '0 6px 16px rgba(79, 70, 229, 0.3)',
                                        }
                                    }}
                                >
                                    {isLoading ? 'Verifying...' : 'Sign In'}
                                </Button>
                            </Box>

                            {/* Footer */}
                            <Box sx={{ mt: 5, textAlign: 'center' }}>
                                <Chip
                                    icon={<FiberManualRecord sx={{ fontSize: 6, color: '#10b981 !important' }} />}
                                    label="SECURE CONNECTION"
                                    size="small"
                                    sx={{
                                        bgcolor: 'rgba(16, 185, 129, 0.1)',
                                        color: '#10b981',
                                        fontWeight: 700,
                                        fontSize: '0.65rem',
                                        letterSpacing: '0.5px',
                                        height: '24px',
                                        mb: 1.5
                                    }}
                                />
                                <Typography variant="caption" sx={{ color: '#64748b', fontSize: '0.75rem', display: 'block', fontWeight: 600 }}>
                                    Built with ❤️ by Zayed Al Jeaidi 2026
                                </Typography>
                            </Box>
                        </Paper>
                    </Fade>
                </Box>
            </Box>
        </Box>
    );
};

export default LandingPage;
