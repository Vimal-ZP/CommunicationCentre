import React from 'react';
import { Card, CardContent, Typography, Box, Skeleton } from '@mui/material';
import { SvgIconComponent } from '@mui/icons-material';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: SvgIconComponent;
  color?: string;
  isLoading?: boolean;
}

export default function StatsCard({ title, value, subtitle, icon: Icon, color = '#1976d2', isLoading }: StatsCardProps) {
  return (
    <Card sx={{ height: '100%', position: 'relative', overflow: 'visible' }}>
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="body2" color="text.secondary" fontWeight={500} gutterBottom>
              {title}
            </Typography>
            {isLoading ? (
              <Skeleton width={100} height={40} />
            ) : (
              <Typography variant="h4" fontWeight={700} sx={{ mb: 0.5 }}>
                {value}
              </Typography>
            )}
            {subtitle && (
              <Typography variant="caption" color="text.secondary">
                {subtitle}
              </Typography>
            )}
          </Box>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: `${color}14`,
              color,
              flexShrink: 0,
            }}
          >
            <Icon fontSize="medium" />
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
