import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import { getToken, TOKEN_KEY } from '../services/customerSession';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(() => authService.getCurrentUser());
  const [token, setToken] = useState(getToken);
  const [isLoading, setIsLoading] = useState(Boolean(token));
  const { showToast } = useToast();

  const refreshProfile = useCallback(async () => {
    const currentToken = getToken();
    if (!currentToken) return null;
    try {
      const res = await authService.getProfile();
      const cust = res?.customer || res?.data?.customer || res?.data;
      if (currentToken !== getToken() || !cust?.id) return null;
      setCustomer(cust);
      return cust;
    } catch {
      // Only an explicit rejection of this token should sign the customer out.
      // Timeouts, rate limits and temporary outages leave the cached session intact.
      return null;
    } finally {
      if (currentToken === getToken()) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    const syncSession = (event) => {
      if (event.storageArea !== localStorage || (event.key !== TOKEN_KEY && event.key !== null)) return;
      const nextToken = getToken();
      setToken(nextToken);
      setCustomer(authService.getCurrentUser());
      setIsLoading(Boolean(nextToken));
      if (nextToken) refreshProfile();
    };
    window.addEventListener('storage', syncSession);
    window.addEventListener('online', refreshProfile);
    return () => {
      window.removeEventListener('storage', syncSession);
      window.removeEventListener('online', refreshProfile);
    };
  }, [refreshProfile]);

  // Listen for unauthorized events triggered by API interceptor
  useEffect(() => {
    const handleUnauthorized = () => {
      setCustomer(null);
      setToken(null);
      setIsLoading(false);
      showToast('Your session has expired. Please sign in again.', 'warning');
    };

    window.addEventListener('skincare:auth-unauthorized', handleUnauthorized);
    return () => window.removeEventListener('skincare:auth-unauthorized', handleUnauthorized);
  }, [showToast]);

  const applyLogin = useCallback((res) => {
    const newToken = res.token || res.data?.token;
    const newCustomer = res.customer || res.data?.customer || res.data;
    if (!newToken || newToken !== getToken()) return;
    setToken(newToken);
    setCustomer(newCustomer);
    setIsLoading(false);
    window.dispatchEvent(new Event('skincare:auth-login'));
    return newCustomer;
  }, []);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const newCustomer = applyLogin(res);
    showToast(`Welcome back, ${newCustomer?.name || 'Customer'}!`, 'success');
    return res;
  };

  const register = async (data) => {
    const res = await authService.register(data);
    const newCustomer = applyLogin(res);
    showToast(`Welcome to SkinCare Luxury Boutique, ${newCustomer?.name}!`, 'success');
    return res;
  };

  const completeGoogleLogin = useCallback(async (code) => {
    const res = await authService.exchangeGoogleCode(code);
    const newCustomer = applyLogin(res);
    showToast(`Welcome, ${newCustomer?.name || 'Valued Client'}!`, 'success');
    return res;
  }, [applyLogin, showToast]);

  const completeGoogleOneTap = useCallback(async (credential) => {
    const res = await authService.loginWithGoogleOneTap(credential);
    const newCustomer = applyLogin(res);
    showToast(`Welcome, ${newCustomer?.name || 'Valued Client'}!`, 'success');
    return res;
  }, [applyLogin, showToast]);

  const forgotPassword = async (data) => {
    const res = await authService.forgotPassword(data);
    return res;
  };

  const resetPassword = async (data) => {
    const res = await authService.resetPassword(data);
    applyLogin(res);
    showToast('Your password has been successfully reset.', 'success');
    return res;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Proceed even if backend request fails
    }
    if (getToken()) return;
    window.google?.accounts?.id?.disableAutoSelect?.();
    setCustomer(null);
    setToken(null);
    setIsLoading(false);
    showToast('You have been logged out safely.', 'info');
  };

  const updateCustomerState = (updatedCustomer) => {
    if (token && token === getToken()) setCustomer(updatedCustomer);
  };

  return (
    <AuthContext.Provider
      value={{
        customer,
        token,
        isAuthenticated: Boolean(token && customer),
        isLoading,
        login,
        register,
        completeGoogleLogin,
        completeGoogleOneTap,
        forgotPassword,
        resetPassword,
        logout,
        refreshProfile,
        updateCustomerState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
