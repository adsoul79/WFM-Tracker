import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ThemeProvider, createTheme, CssBaseline, Box, Container, Typography, AppBar, Toolbar, Tabs, Tab, Switch, FormControlLabel, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, TextField } from '@mui/material';
import Dashboard from './pages/Dashboard';
import Calendar from './pages/Calendar';
import TeamVisibility from './pages/TeamVisibility';
import Reports from './pages/Reports';
import EmployeeManagement from './pages/EmployeeManagement';
import LeaveTypes from './pages/LeaveTypes';
import UserManagement from './pages/UserManagement';
import LandingPage from './pages/LandingPage';
import Settings from './pages/Settings';
import Holidays from './pages/Holidays';
import { AppProvider, useAppContext } from './context/AppContext';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('App Critical Error:', error, errorInfo);
    }

    handleReset = () => {
        localStorage.clear();
        window.location.href = '/';
    };

    render() {
        if (this.state.hasError) {
            return (
                <Box sx={{
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    p: 4,
                    textAlign: 'center',
                    bgcolor: '#FEF2F2'
                }}>
                    <Typography variant="h4" color="error" gutterBottom sx={{ fontWeight: 800 }}>
                        Oops! Something went wrong.
                    </Typography>
                    <Typography variant="body1" color="textSecondary" sx={{ mb: 4, maxWidth: 600 }}>
                        The application encountered an unexpected error. This might be due to corrupted data in your browser.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                        <Button
                            variant="contained"
                            color="error"
                            onClick={this.handleReset}
                            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
                        >
                            Reset Application Data
                        </Button>
                        <Button
                            variant="outlined"
                            onClick={() => window.location.reload()}
                            sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700 }}
                        >
                            Try Refreshing
                        </Button>
                    </Box>
                    {this.state.error && (
                        <Typography variant="caption" sx={{ mt: 4, opacity: 0.5, fontFamily: 'monospace' }}>
                            {this.state.error.toString()}
                        </Typography>
                    )}
                </Box>
            );
        }

        return this.props.children;
    }
}

const theme = createTheme({
    palette: {
        primary: { main: '#4F46E5' },
        secondary: { main: '#7C3AED' },
        background: { default: '#f8fafc' },
    },
    typography: {
        fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    },
    shape: { borderRadius: 12 },
});

const Header = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { isAdminMode, logout, currentUser, isSuperUser } = useAppContext();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const tabs = [
        { label: 'Dashboard', value: '/' },
        { label: 'Calendar', value: '/calendar' },
        { label: 'Team Visibility', value: '/team-visibility' },
        ...(isAdminMode ? [
            { label: 'Reports', value: '/reports' },
        ] : []),
        ...(isSuperUser(currentUser) ? [
            { label: 'Settings', value: '/settings' },
        ] : []),
    ];

    return (
        <>
            <AppBar position="sticky" color="default" elevation={0} sx={{ bgcolor: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(8px)', borderBottom: '1px solid #e2e8f0', zIndex: (theme) => theme.zIndex.drawer + 1 }}>
                <Toolbar sx={{ flexWrap: 'wrap' }}>
                    <Box sx={{ flexGrow: 1, py: 1 }}>
                        <Typography variant="h6" color="primary" sx={{ fontWeight: 900, fontSize: '1.2rem', letterSpacing: '-0.5px' }}>
                            TAWASOL
                        </Typography>
                        <Typography variant="caption" color="textSecondary" sx={{ fontWeight: 600, display: 'block', mt: -0.5, opacity: 0.7 }}>
                            Workforce Intelligence Tracker
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Tabs
                            value={tabs.some(t => t.value === location.pathname) ? location.pathname : false}
                            onChange={(e, val) => navigate(val)}
                            variant="scrollable"
                            scrollButtons="auto"
                            sx={{
                                minHeight: 48,
                                '& .MuiTab-root': { fontWeight: 700, textTransform: 'none', fontSize: '0.9rem', px: 2 }
                            }}
                        >
                            {tabs.map(tab => (
                                <Tab key={tab.value} label={tab.label} value={tab.value} />
                            ))}
                        </Tabs>
                        <Box sx={{ ml: 2, display: 'flex', alignItems: 'center', borderLeft: '1px solid #e2e8f0', pl: 2, gap: 1 }}>
                            {currentUser && (
                                <Typography variant="caption" sx={{ fontWeight: 700, mr: 1, color: 'text.secondary', display: { xs: 'none', sm: 'block' } }}>
                                    Hi, {currentUser.username} {currentUser.role === 'Admin' ? '(Admin)' : ''}
                                </Typography>
                            )}
                            <Button size="small" variant="outlined" color="inherit" onClick={handleLogout} sx={{ borderRadius: '8px', textTransform: 'none', fontWeight: 700, opacity: 0.7 }}>
                                Logout
                            </Button>
                        </Box>
                    </Box>
                </Toolbar>
            </AppBar>

        </>
    );
};

const Footer = () => (
    <Box sx={{ py: 6, textAlign: 'center', borderTop: '1px solid #e2e8f0', mt: 'auto', bgcolor: 'white' }}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: '#64748b' }}>
            Built by Zayed Al Jeaidi 2026
        </Typography>
        <Typography variant="caption" sx={{ mt: 1, display: 'block', opacity: 0.8, fontWeight: 700, letterSpacing: '1px', color: '#64748b' }}>
            TAWASOL - WORKFORCE INTELLIGENCE TRACKER v1.0
        </Typography>
    </Box>
);

const AppContent = () => {
    const { isMasterAuthenticated, isLoading, isAdminMode, currentUser, changePassword, isSuperUser } = useAppContext();
    const [pwdDialogOpen, setPwdDialogOpen] = useState(false);
    const [newPwd, setNewPwd] = useState('');
    const [confirmPwd, setConfirmPwd] = useState('');
    const [pwdError, setPwdError] = useState('');

    const handlePwdChange = () => {
        if (!newPwd) {
            setPwdError('Password cannot be empty');
            return;
        }
        if (newPwd !== confirmPwd) {
            setPwdError('Passwords do not match');
            return;
        }
        changePassword(currentUser.id, newPwd);
        setNewPwd('');
        setConfirmPwd('');
        setPwdError('');
    };

    if (isLoading) {
        return (
            <Box sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!isMasterAuthenticated) {
        return <LandingPage />;
    }

    const mustChange = currentUser?.mustChangePassword;

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'background.default' }}>
            <Header />
            <Container maxWidth="xl" sx={{ mt: 4, mb: 4, flexGrow: 1 }}>
                <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/calendar" element={<Calendar />} />
                    <Route path="/team-visibility" element={<TeamVisibility />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/settings" element={isSuperUser(currentUser) ? <Settings /> : <Dashboard />} />
                    <Route path="/holidays" element={isSuperUser(currentUser) ? <Holidays /> : <Dashboard />} />
                    <Route path="/employees" element={isSuperUser(currentUser) ? <EmployeeManagement /> : <Dashboard />} />
                    <Route path="/users" element={isSuperUser(currentUser) ? <UserManagement /> : <Dashboard />} />
                    <Route path="/leave-types" element={isSuperUser(currentUser) ? <LeaveTypes /> : <Dashboard />} />
                    <Route path="*" element={<Dashboard />} />
                </Routes>
            </Container>
            <Footer />

            {/* Mandatory Password Change Dialog */}
            <Dialog open={!!mustChange} maxWidth="xs" fullWidth disableEscapeKeyDown>
                <DialogTitle sx={{ fontWeight: 800 }}>Update Password</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2, color: 'text.secondary' }}>
                        Your administrator requires you to change your password before proceeding.
                    </Typography>
                    <TextField
                        fullWidth
                        type="password"
                        label="New Password"
                        margin="normal"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                    />
                    <TextField
                        fullWidth
                        type="password"
                        label="Confirm New Password"
                        margin="normal"
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                    />
                    {pwdError && <Typography color="error" variant="caption" sx={{ mt: 1, display: 'block' }}>{pwdError}</Typography>}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button variant="contained" onClick={handlePwdChange} fullWidth sx={{ fontWeight: 700, borderRadius: '8px' }}>
                        Update Password & Continue
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

function App() {
    return (
        <ErrorBoundary>
            <ThemeProvider theme={theme}>
                <CssBaseline />
                <AppProvider>
                    <Router>
                        <AppContent />
                    </Router>
                </AppProvider>
            </ThemeProvider>
        </ErrorBoundary>
    );
}

export default App;
