export const TOKEN_KEY = 'skincare_customer_token';
const PROFILE_KEY = 'skincare_customer_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export function getCachedCustomer() {
  if (!getToken()) return null;
  try {
    const customer = JSON.parse(localStorage.getItem(PROFILE_KEY));
    return customer?.id ? customer : null;
  } catch {
    return null;
  }
}

export function cacheCustomer(token, customer) {
  if (!token || token !== getToken() || !customer?.id) return;
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(customer));
  } catch {
    // A large avatar can exceed storage quota. The token still restores the profile.
    localStorage.removeItem(PROFILE_KEY);
  }
}

export function saveSession(payload) {
  const token = payload?.token || payload?.data?.token;
  const customer = payload?.customer || payload?.data?.customer || payload?.data;
  if (!token) return;
  localStorage.removeItem(PROFILE_KEY);
  localStorage.setItem(TOKEN_KEY, token);
  cacheCustomer(token, customer);
}

export function clearSession(token) {
  if (!token || token !== getToken()) return false;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(PROFILE_KEY);
  return true;
}
