import React, { useState } from 'react';
import {
  Box,
  Button,
  Typography,
  Paper,
  useTheme,
  TextField,
  MenuItem,
  Chip,
  Divider,
} from '@mui/material';
import { Navigate } from 'react-router-dom';
import LoginIcon from '@mui/icons-material/Login';
import DeveloperModeIcon from '@mui/icons-material/DeveloperMode';
import { useAuth } from '@/hooks/useAuth';
import { isDevMode } from '@/auth/authMode';

export default function LoginPage() {
  const theme = useTheme();
  const { isAuthenticated, isLoading, login, loginDev } = useAuth();

  const [name, setName] = useState('Admin User');
  const [email, setEmail] = useState('admin@ccp.local');
  const [role, setRole] = useState('admin');

  if (isAuthenticated) return <Navigate to="/" replace />;

  const handleDevLogin = () => {
    if (loginDev) {
      loginDev(name, email, role);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 50%, ${theme.palette.secondary.main} 100%)`,
        p: 2,
      }}
    >
      <Paper
        elevation={8}
        sx={{
          p: 6,
          maxWidth: 440,
          width: '100%',
          textAlign: 'center',
          borderRadius: 4,
        }}
      >
        <Box
          sx={{
            width: 64,
            height: 64,
            borderRadius: 3,
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.light} 100%)`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mx: 'auto',
            mb: 3,
          }}
        >
          <Typography variant="h4" sx={{ color: '#fff', fontWeight: 800 }}>
            C
          </Typography>
        </Box>

        <Typography variant="h4" fontWeight={700} gutterBottom>
          CCP Admin
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          Communication Centre Platform
        </Typography>

        {isDevMode ? (
          <>
            <Chip
              icon={<DeveloperModeIcon />}
              label="Development Mode"
              color="warning"
              variant="outlined"
              size="small"
              sx={{ mb: 3 }}
            />

            <TextField
              fullWidth
              label="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              size="small"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              size="small"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              size="small"
              sx={{ mb: 3 }}
            >
              <MenuItem value="admin">Admin</MenuItem>
              <MenuItem value="developer">Developer</MenuItem>
              <MenuItem value="template_manager">Template Manager</MenuItem>
              <MenuItem value="viewer">Viewer</MenuItem>
            </TextField>

            <Button
              variant="contained"
              size="large"
              fullWidth
              startIcon={<LoginIcon />}
              onClick={handleDevLogin}
              sx={{
                py: 1.5,
                fontSize: '1rem',
                borderRadius: 2,
                textTransform: 'none',
                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
                },
              }}
            >
              Sign In (Dev Mode)
            </Button>

            <Divider sx={{ my: 3 }} />
            <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.7 }}>
              Azure AD is not configured. Set <code>VITE_AZURE_CLIENT_ID</code> and{' '}
              <code>VITE_AZURE_TENANT_ID</code> in <code>.env</code> to enable SSO.
            </Typography>
          </>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 4, lineHeight: 1.7 }}>
              Sign in with your organization's Azure Active Directory account to access the admin
              portal.
            </Typography>

            <Button
              variant="contained"
              size="large"
              fullWidth
              startIcon={<LoginIcon />}
              onClick={() => login()}
              disabled={isLoading}
              sx={{
                py: 1.5,
                fontSize: '1rem',
                borderRadius: 2,
                textTransform: 'none',
                background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                '&:hover': {
                  background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.main} 100%)`,
                },
              }}
            >
              {isLoading ? 'Signing in...' : 'Sign in with Azure AD'}
            </Button>

            <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 4 }}>
              Protected by Microsoft Azure Active Directory
            </Typography>
          </>
        )}
      </Paper>
    </Box>
  );
}
