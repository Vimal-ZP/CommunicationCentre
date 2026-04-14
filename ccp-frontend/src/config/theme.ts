import { createTheme, ThemeOptions } from '@mui/material/styles';

const sharedTypography: ThemeOptions['typography'] = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h1: { fontWeight: 700, fontSize: '2.25rem', lineHeight: 1.2 },
  h2: { fontWeight: 700, fontSize: '1.875rem', lineHeight: 1.3 },
  h3: { fontWeight: 600, fontSize: '1.5rem', lineHeight: 1.3 },
  h4: { fontWeight: 600, fontSize: '1.25rem', lineHeight: 1.4 },
  h5: { fontWeight: 600, fontSize: '1rem', lineHeight: 1.5 },
  h6: { fontWeight: 600, fontSize: '0.875rem', lineHeight: 1.5 },
  subtitle1: { fontWeight: 500, fontSize: '1rem' },
  subtitle2: { fontWeight: 500, fontSize: '0.875rem' },
  body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
  body2: { fontSize: '0.8125rem', lineHeight: 1.6 },
  button: { fontWeight: 600, textTransform: 'none' },
};

const sharedComponents: ThemeOptions['components'] = {
  MuiButton: {
    styleOverrides: {
      root: {
        borderRadius: 8,
        padding: '8px 20px',
        boxShadow: 'none',
        '&:hover': { boxShadow: 'none' },
      },
      sizeSmall: { padding: '4px 12px', fontSize: '0.8125rem' },
    },
  },
  MuiCard: {
    styleOverrides: {
      root: { borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)' },
    },
  },
  MuiPaper: {
    styleOverrides: {
      root: { borderRadius: 12 },
    },
  },
  MuiTextField: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: { '& .MuiOutlinedInput-root': { borderRadius: 8 } },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: { borderRadius: 6, fontWeight: 500 },
    },
  },
  MuiTableHead: {
    styleOverrides: {
      root: {
        '& .MuiTableCell-head': {
          fontWeight: 600,
          fontSize: '0.8125rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
        },
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: { borderRadius: 16 },
    },
  },
};

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1976d2', light: '#42a5f5', dark: '#1565c0' },
    secondary: { main: '#9c27b0', light: '#ba68c8', dark: '#7b1fa2' },
    background: { default: '#f5f7fa', paper: '#ffffff' },
    text: { primary: '#1a2027', secondary: '#5f6d7e' },
    divider: 'rgba(0, 0, 0, 0.08)',
    success: { main: '#2e7d32', light: '#4caf50' },
    error: { main: '#d32f2f', light: '#ef5350' },
    warning: { main: '#ed6c02', light: '#ff9800' },
    info: { main: '#0288d1', light: '#03a9f4' },
  },
  typography: sharedTypography,
  components: sharedComponents,
  shape: { borderRadius: 8 },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#42a5f5', light: '#64b5f6', dark: '#1976d2' },
    secondary: { main: '#ce93d8', light: '#e1bee7', dark: '#9c27b0' },
    background: { default: '#0a1929', paper: '#132f4c' },
    text: { primary: '#e3e8ef', secondary: '#94a3b8' },
    divider: 'rgba(255, 255, 255, 0.08)',
    success: { main: '#66bb6a', light: '#81c784' },
    error: { main: '#f44336', light: '#e57373' },
    warning: { main: '#ffa726', light: '#ffb74d' },
    info: { main: '#29b6f6', light: '#4fc3f7' },
  },
  typography: sharedTypography,
  components: {
    ...sharedComponents,
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.2), 0 1px 2px rgba(0,0,0,0.16)', border: '1px solid rgba(255,255,255,0.05)' },
      },
    },
  },
  shape: { borderRadius: 8 },
});
