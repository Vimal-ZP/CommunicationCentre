import React from 'react';
import { Box, Typography, Button, Breadcrumbs, Link as MuiLink } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import AddIcon from '@mui/icons-material/Add';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: Breadcrumb[];
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
  extra?: React.ReactNode;
}

export default function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  actionLabel,
  actionIcon = <AddIcon />,
  onAction,
  extra,
}: PageHeaderProps) {
  return (
    <Box sx={{ mb: 3 }}>
      {breadcrumbs && breadcrumbs.length > 0 && (
        <Breadcrumbs sx={{ mb: 1.5 }}>
          {breadcrumbs.map((crumb, idx) =>
            crumb.href ? (
              <MuiLink
                key={idx}
                component={RouterLink}
                to={crumb.href}
                underline="hover"
                color="inherit"
                fontSize="0.8125rem"
              >
                {crumb.label}
              </MuiLink>
            ) : (
              <Typography key={idx} color="text.primary" fontSize="0.8125rem" fontWeight={500}>
                {crumb.label}
              </Typography>
            ),
          )}
        </Breadcrumbs>
      )}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {extra}
          {actionLabel && onAction && (
            <Button variant="contained" startIcon={actionIcon} onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}
