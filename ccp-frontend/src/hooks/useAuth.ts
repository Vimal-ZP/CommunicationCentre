import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/store';
import { setUser, clearAuth, setLoading } from '@/store/slices/authSlice';
import { isDevMode } from '@/auth/authMode';
import { useDevAuth } from '@/auth/DevAuthProvider';

function useDevModeAuth() {
  const devAuth = useDevAuth();
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (devAuth.isAuthenticated && devAuth.user && !authState.user) {
      dispatch(setUser(devAuth.user));
    } else if (!devAuth.isAuthenticated) {
      dispatch(setLoading(false));
    }
  }, [devAuth.isAuthenticated, devAuth.user, authState.user, dispatch]);

  const logout = useCallback(() => {
    dispatch(clearAuth());
    devAuth.logout();
  }, [dispatch, devAuth]);

  return {
    user: devAuth.user,
    isAuthenticated: devAuth.isAuthenticated,
    isLoading: false,
    roles: devAuth.user?.roles || [],
    login: devAuth.login as unknown as () => Promise<void>,
    loginDev: devAuth.login,
    logout,
  };
}

function useMsalAuth() {
  // Dynamic imports so MSAL modules aren't required when in dev mode
  const { useMsal, useIsAuthenticated } = require('@azure/msal-react');
  const { InteractionStatus } = require('@azure/msal-browser');
  const { loginRequest } = require('@/config/msal');

  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const dispatch = useAppDispatch();
  const authState = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated && accounts.length > 0 && !authState.user) {
      const account = accounts[0];
      dispatch(
        setUser({
          id: account.localAccountId,
          email: account.username,
          name: account.name || account.username,
          roles: (account.idTokenClaims?.roles as string[]) || ['admin'],
          tenantId: account.tenantId,
        }),
      );
    } else if (!isAuthenticated && inProgress === InteractionStatus.None) {
      dispatch(setLoading(false));
    }
  }, [isAuthenticated, accounts, inProgress, authState.user, dispatch]);

  const login = useCallback(async () => {
    try {
      await instance.loginRedirect(loginRequest);
    } catch (error) {
      console.error('Login failed:', error);
    }
  }, [instance]);

  const logout = useCallback(async () => {
    try {
      dispatch(clearAuth());
      await instance.logoutRedirect({ postLogoutRedirectUri: '/' });
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }, [instance, dispatch]);

  return {
    user: authState.user,
    isAuthenticated,
    isLoading: inProgress !== InteractionStatus.None || authState.isLoading,
    roles: authState.roles,
    login,
    loginDev: undefined as unknown as (name: string, email: string, role: string) => void,
    logout,
  };
}

export function useAuth() {
  if (isDevMode) {
    return useDevModeAuth();
  }
  return useMsalAuth();
}
