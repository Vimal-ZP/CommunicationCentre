import React from 'react';
import { Chip, ChipProps } from '@mui/material';

const statusColors: Record<string, { bg: string; color: string }> = {
  active: { bg: '#e8f5e9', color: '#2e7d32' },
  approved: { bg: '#e8f5e9', color: '#2e7d32' },
  delivered: { bg: '#e8f5e9', color: '#2e7d32' },
  success: { bg: '#e8f5e9', color: '#2e7d32' },
  sent: { bg: '#e3f2fd', color: '#1565c0' },
  processing: { bg: '#e3f2fd', color: '#1565c0' },
  retrying: { bg: '#e3f2fd', color: '#1565c0' },
  in_review: { bg: '#fff3e0', color: '#e65100' },
  pending: { bg: '#fff3e0', color: '#e65100' },
  queued: { bg: '#fff3e0', color: '#e65100' },
  draft: { bg: '#f3e5f5', color: '#7b1fa2' },
  failed: { bg: '#ffebee', color: '#c62828' },
  rejected: { bg: '#ffebee', color: '#c62828' },
  bounced: { bg: '#ffebee', color: '#c62828' },
  exhausted: { bg: '#ffebee', color: '#c62828' },
  inactive: { bg: '#fafafa', color: '#616161' },
  archived: { bg: '#fafafa', color: '#616161' },
};

interface StatusBadgeProps extends Omit<ChipProps, 'color'> {
  status: string;
}

export default function StatusBadge({ status, ...props }: StatusBadgeProps) {
  const safeStatus = status || 'unknown';
  const normalizedStatus = safeStatus.toLowerCase().replace(/\s+/g, '_');
  const colors = statusColors[normalizedStatus] || { bg: '#f5f5f5', color: '#757575' };

  return (
    <Chip
      label={safeStatus.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
      size="small"
      sx={{
        backgroundColor: colors.bg,
        color: colors.color,
        fontWeight: 600,
        fontSize: '0.75rem',
        letterSpacing: '0.02em',
        ...props.sx,
      }}
      {...props}
    />
  );
}
