import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import authService from '../../services/authService';

const DISMISSED_STORAGE_KEY = 'skincare_google_onetap_dismissed';
const EXCLUDED_ROUTES = ['/auth/google/callback', '/forgot-password', '/reset-password'];

let cachedClientId = null;

/**
 * Displays Google's native One Tap sign-in prompt in the corner for unauthenticated
 * (new/guest) visitors so they can create/sign in to an account in a single tap.
 */
export default function GoogleOneTapPrompt() {
  const { isAuthenticated, isLoading, completeGoogleOneTap } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const isPromptingRef = useRef(false);
  const isSigningInRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      window.google?.accounts?.id?.cancel?.();
      return;
    }

    if (isLoading || EXCLUDED_ROUTES.includes(location.pathname)) {
      return;
    }

    try {
      if (sessionStorage.getItem(DISMISSED_STORAGE_KEY) === '1') {
        return;
      }
    } catch {
      // Ignore storage access restrictions
    }

    if (isPromptingRef.current) {
      return;
    }

    let cancelled = false;
    let pollTimer = null;

    const handleCredentialResponse = async (response) => {
      const credential = response?.credential;
      if (!credential || isSigningInRef.current) return;

      isSigningInRef.current = true;
      try {
        await completeGoogleOneTap(credential);
        try {
          sessionStorage.removeItem(DISMISSED_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
      } catch (err) {
        const msg =
          err.response?.data?.message || 'Unable to sign in with Google One Tap right now.';
        showToast(msg, 'error');
      } finally {
        isSigningInRef.current = false;
      }
    };

    const resolveClientId = async () => {
      const envClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
      if (envClientId) {
        cachedClientId = envClientId;
        return envClientId;
      }
      if (cachedClientId) return cachedClientId;

      const cfg = await authService.getGoogleClientConfig();
      if (cfg?.configured && cfg?.client_id) {
        cachedClientId = cfg.client_id;
        return cfg.client_id;
      }
      return null;
    };

    const initAndPrompt = (clientId, attemptsLeft = 24) => {
      if (cancelled) return;

      const gisId = window.google?.accounts?.id;
      if (!gisId) {
        if (attemptsLeft > 0) {
          pollTimer = setTimeout(() => initAndPrompt(clientId, attemptsLeft - 1), 250);
        }
        return;
      }

      isPromptingRef.current = true;
      gisId.initialize({
        client_id: clientId,
        callback: handleCredentialResponse,
        auto_select: false,
        cancel_on_tap_outside: false,
        context: 'signup',
        itp_support: true,
        use_fedcm_for_prompt: true,
      });

      gisId.prompt((notification) => {
        if (notification?.isDismissedMoment?.()) {
          const reason = notification.getDismissedReason?.();
          if (reason !== 'credential_returned' && reason !== 'cancel_called') {
            try {
              sessionStorage.setItem(DISMISSED_STORAGE_KEY, '1');
            } catch {
              // Ignore storage error
            }
          }
        }
      });
    };

    resolveClientId()
      .then((clientId) => {
        if (!cancelled && clientId) {
          initAndPrompt(clientId);
        }
      })
      .catch(() => {
        // Silently skip One Tap if config endpoint is temporarily unreachable
      });

    return () => {
      cancelled = true;
      if (pollTimer) clearTimeout(pollTimer);
    };
  }, [isAuthenticated, isLoading, location.pathname, completeGoogleOneTap, showToast]);

  return null;
}
