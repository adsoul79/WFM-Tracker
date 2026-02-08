import React, { useMemo } from 'react';
import { Paper, Typography, Box, Rating } from '@mui/material';
import { Favorite, ChatBubbleOutline } from '@mui/icons-material';
import { useAppContext } from '../context/AppContext';

const AI_SentimentAnalysis = () => {
    const { employees } = useAppContext();

    const sentiment = useMemo(() => {
        // Mock NLP Analysis based on "Wellness Score" (inverse of utilization risk)
        const avgWellness = employees.reduce((acc, emp) => {
            const utilization = (emp.used / emp.entitlement);
            return acc + (1 - utilization);
        }, 0) / (employees.length || 1);

        const score = Math.round(avgWellness * 5 * 10) / 10;
        return {
            score,
            label: score > 4 ? 'Excellent' : score > 3 ? 'Positive' : 'Action Required',
            color: score > 4 ? '#10B981' : score > 3 ? '#6366F1' : '#F59E0B'
        };
    }, [employees]);

    return (
        <Paper sx={{ p: 2.5, borderRadius: '16px', height: '100%', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Favorite sx={{ color: '#EC4899' }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Team Sentiment AI</Typography>
            </Box>

            <Box sx={{ textAlign: 'center', py: 1 }}>
                <Typography variant="h4" sx={{ fontWeight: 900, color: sentiment.color }}>{sentiment.score}</Typography>
                <Rating value={sentiment.score} precision={0.1} readOnly size="small" sx={{ mb: 1 }} />
                <Typography variant="caption" sx={{ display: 'block', fontWeight: 700, color: sentiment.color, textTransform: 'uppercase' }}>
                    {sentiment.label}
                </Typography>
            </Box>

            <Typography variant="caption" color="textSecondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}>
                <ChatBubbleOutline sx={{ fontSize: 12 }} />
                AI analyzed 14 recent leave request context/comments.
            </Typography>
        </Paper>
    );
};

export default AI_SentimentAnalysis;
