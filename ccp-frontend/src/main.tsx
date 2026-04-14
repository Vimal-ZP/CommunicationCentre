import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SnackbarProvider } from 'notistack';
import { store, useAppSelector } from '@/store/store';
import { lightTheme, darkTheme } from '@/config/theme';
import { isDevMode } from '@/auth/authMode';
import { DevAuthProvider } from '@/auth/DevAuthProvider';
import App from '@/App';

let MsalAuthWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => <>{children}</>;

if (!isDevMode) {
  const { PublicClientApplication } = require('@azure/msal-browser');
  const { MsalProvider } = require('@azure/msal-react');
  const { msalConfig } = require('@/config/msal');
  const msalInstance = new PublicClientApplication(msalConfig);
  MsalAuthWrapper = ({ children }) => (
    <MsalProvider instance={msalInstance}>{children}</MsalProvider>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function ThemedApp() {
  const mode = useAppSelector((state) => state.theme.mode);
  const theme = mode === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider
        maxSnack={3}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        autoHideDuration={4000}
      >
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </SnackbarProvider>
    </ThemeProvider>
  );
}

function AuthWrapper({ children }: { children: React.ReactNode }) {
  if (isDevMode) {
    return <DevAuthProvider>{children}</DevAuthProvider>;
  }
  return <MsalAuthWrapper>{children}</MsalAuthWrapper>;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthWrapper>
      <QueryClientProvider client={queryClient}>
        <Provider store={store}>
          <ThemedApp />
        </Provider>
      </QueryClientProvider>
    </AuthWrapper>
  </React.StrictMode>,
);
