import React from 'react';
import { Box, Skeleton } from '@mui/material';

const SkeletonLoader = ({ variant = 'default' }) => {
    if (variant === 'card') {
        return (
            <Box>
                <Skeleton variant="rectangular" height={200} sx={{ borderRadius: '12px', mb: 2 }} />
                <Skeleton variant="text" width="60%" height={32} />
                <Skeleton variant="text" width="40%" />
            </Box>
        );
    }

    if (variant === 'kpi') {
        return (
            <Box>
                <Skeleton variant="text" width="40%" height={24} />
                <Skeleton variant="text" width="60%" height={48} sx={{ mt: 1 }} />
                <Skeleton variant="text" width="50%" height={20} />
            </Box>
        );
    }

    return (
        <Box>
            <Skeleton variant="rectangular" height={400} sx={{ borderRadius: '12px' }} />
        </Box>
    );
};

export default SkeletonLoader;
