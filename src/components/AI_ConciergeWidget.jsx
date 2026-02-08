import React, { useState } from 'react';
import { Paper, Typography, Box, Button, TextField, InputAdornment } from '@mui/material';
import { AutoAwesome, Send } from '@mui/icons-material';

const AI_ConciergeWidget = () => {
    const [input, setInput] = useState('');

    const handleSend = () => {
        if (!input.trim()) return;
        alert(`Cortex Concierge Response:\n\n"I've analyzed your query: '${input}'. I'm currently in 'Insight Mode'. For direct leave booking, please use the Employee Cards below, or ask me again in the v4 release!"`);
        setInput('');
    };

    return (
        <Paper sx={{ p: 3, borderRadius: '16px', height: '100%', position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #4F46E5 0%, #312E81 100%)', color: 'white' }}>
            <Box sx={{ position: 'relative', zIndex: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <AutoAwesome sx={{ color: '#A5B4FC' }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>Smart Concierge</Typography>
                </Box>

                <Typography variant="body2" sx={{ mb: 3, color: '#C7D2FE' }}>
                    Ask Cortex to draft requests, check policies, or analyze trends instantly.
                </Typography>

                <TextField
                    fullWidth
                    placeholder="e.g., 'Book leave for next Tuesday'..."
                    variant="outlined"
                    size="small"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    InputProps={{
                        startAdornment: <InputAdornment position="start"><span style={{ fontSize: '1.2rem' }}>✨</span></InputAdornment>,
                        endAdornment: (
                            <InputAdornment position="end">
                                <Button
                                    size="small"
                                    onClick={handleSend}
                                    sx={{ minWidth: 'auto', color: 'white' }}
                                >
                                    <Send fontSize="small" />
                                </Button>
                            </InputAdornment>
                        ),
                        sx: {
                            bgcolor: 'rgba(255,255,255,0.1)',
                            color: 'white',
                            borderRadius: '8px',
                            '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                            '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.4) !important' },
                            '&.Mui-focused fieldset': { borderColor: '#A5B4FC !important' }
                        }
                    }}
                    sx={{
                        input: { color: 'white', '&::placeholder': { color: '#A5B4FC', opacity: 1 } }
                    }}
                />
            </Box>
        </Paper>
    );
};

export default AI_ConciergeWidget;
