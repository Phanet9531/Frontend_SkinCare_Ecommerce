import apiClient, { getBackendOrigin, getGoogleAuthOrigin } from './api.js';
import { cacheCustomer, clearSession, getCachedCustomer, getToken, saveSession } from './customerSession.js';

let pendingProfile;

export const authService = {
  /**
   * Register a new customer
   * @param {{ name: string, email: string, password: string, password_confirmation: string, phone?: string }} data
   */
  async register(data) {
    const res = await apiClient.post('/customer/register', data);
    saveSession(res.data);
    return res.data;
  },

  /**
   * Login customer
   * @param {{ email: string, password: string }} data
   */
  async login(data) {
    const res = await apiClient.post('/customer/login', data);
    saveSession(res.data);
    return res.data;
  },

  /**
   * Build the backend Google OAuth 2.0 redirect URL.
   * @param {string} redirectTo Relative frontend route after login
   */
  getGoogleRedirectUrl(redirectTo = '/account/profile') {
    const safeRedirect =
      typeof redirectTo === 'string' && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
        ? redirectTo
        : '/account/profile';

    const params = new URLSearchParams({
      redirect_to: safeRedirect,
    });

    if (typeof window !== 'undefined' && window.location?.origin) {
      const basePath = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
      params.set('frontend_origin', `${window.location.origin}${basePath}`);
    }

    return `${getGoogleAuthOrigin()}/api/auth/google/redirect?${params.toString()}`;
  },

  /**
   * Exchange single-use Google callback code for Sanctum session token & customer profile.
   * @param {string} code
   */
  async exchangeGoogleCode(code) {
    const res = await apiClient.post(`${getBackendOrigin()}/api/auth/google/exchange`, { code });
    saveSession(res.data);
    return res.data;
  },

  /**
   * Retrieve public Google OAuth Client ID for Google One Tap.
   */
  async getGoogleClientConfig() {
    const res = await apiClient.get(`${getBackendOrigin()}/api/auth/google/config`);
    return res.data;
  },

  /**
   * Authenticate with Google One Tap credential JWT via backend verification.
   * @param {string} credential
   */
  async loginWithGoogleOneTap(credential) {
    const res = await apiClient.post(`${getBackendOrigin()}/api/auth/google/one-tap`, { credential });
    saveSession(res.data);
    return res.data;
  },

  /**
   * Request password reset instructions
   * @param {{ email: string }} data
   */
  async forgotPassword(data) {
    const res = await apiClient.post('/customer/forgot-password', data);
    return res.data;
  },

  /**
   * Reset password with token
   * @param {{ email: string, token: string, password: string, password_confirmation: string }} data
   */
  async resetPassword(data) {
    const res = await apiClient.post('/customer/reset-password', data);
    saveSession(res.data);
    return res.data;
  },

  /**
   * Logout customer
   */
  async logout() {
    const token = getToken();
    if (!token) return;
    try {
      await apiClient.post('/customer/logout');
    } finally {
      clearSession(token);
    }
  },

  /**
   * Get current authenticated customer profile
   */
  getProfile() {
    const token = getToken();
    if (pendingProfile?.token === token) return pendingProfile.request;

    const request = apiClient.get('/customer/profile').then(({ data }) => {
      cacheCustomer(token, data?.customer || data?.data?.customer || data?.data);
      return data;
    }).finally(() => {
      if (pendingProfile?.request === request) pendingProfile = null;
    });
    pendingProfile = { token, request };
    return request;
  },

  /**
   * Update profile details
   */
  async updateProfile(data) {
    const token = getToken();
    const res = await apiClient.put('/customer/profile', data);
    const customer = res.data?.customer || res.data?.data?.customer || res.data?.data;
    cacheCustomer(token, customer);
    return res.data;
  },

  /**
   * Update password with current password verification
   * @param {{ current_password?: string, password: string, password_confirmation: string }} data
   */
  async updatePassword(data) {
    const res = await apiClient.put('/customer/password', data);
    return res.data;
  },

  /**
   * Retrieve cached customer session from localStorage
   */
  getCurrentUser: getCachedCustomer,

  /**
   * Check if token exists
   */
  hasToken() {
    return Boolean(getToken());
  },
};

export default authService;
