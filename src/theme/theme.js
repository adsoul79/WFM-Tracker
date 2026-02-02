import { createTheme } from '@mui/material/styles';

const theme = createTheme({
    palette: {
        primary: {
            main: '#4F46E5', // Indigo
        },
        secondary: {
            main: '#9333EA', // Soft Purple
        },
        background: {
            default: '#F9FAFB',
            paper: '#FFFFFF',
        },
        text: {
            primary: '#111827',
            secondary: '#374151',
        },
        success: {
            main: '#16A34A',
        },
        warning: {
            main: '#F59E0B',
        },
        error: {
            main: '#DC2626',
        },
    },
    typography: {
        fontFamily: [
            'Segoe UI',
            'Arial',
            'sans-serif',
        ].join(','),
        h4: {
            fontWeight: 700,
        },
        h6: {
            fontWeight: 600,
        },
        button: {
            textTransform: 'none',
            fontWeight: 600,
        },
    },
    components: {
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    boxShadow: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
                },
            },
        },
        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                },
            },
        },
    },
});

export default theme;
