import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import apiClient from '../src/services/api.js';
import auth from '../src/services/authService.js';
import { getToken, saveSession } from '../src/services/customerSession.js';

const first = { token: 'first', customer: { id: 1, name: 'First' } };
const second = { token: 'second', customer: { id: 2, name: 'Second' } };

beforeEach(() => {
  const store = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => store.get(key) ?? null,
      setItem: (key, value) => store.set(key, value),
      removeItem: key => store.delete(key),
    },
  });
  globalThis.window = new EventTarget();
  saveSession(first);
});

function rejectRequest(config, status) {
  return Promise.reject(Object.assign(new Error('Request failed'), {
    config, response: { status, data: {} },
  }));
}

test('sign-in persists the customer and reuses the same token for profile checks', async () => {
  let requests = 0;
  apiClient.defaults.adapter = async config => {
    requests++;
    if (config.url === '/customer/login') {
      assert.equal(config.headers.Authorization, undefined);
      return { data: second };
    }
    assert.equal(config.headers.Authorization, 'Bearer second');
    return { data: { customer: second.customer } };
  };
  await auth.login({});
  await Promise.all([auth.getProfile(), auth.getProfile()]);
  assert.equal(requests, 2);
  assert.equal(getToken(), second.token);
  assert.deepEqual(auth.getCurrentUser(), second.customer);
});

test('a temporary failure, failed Google login or unrelated permission error keeps the session', async () => {
  for (const status of [429, 500]) {
    apiClient.defaults.adapter = config => rejectRequest(config, status);
    await assert.rejects(auth.getProfile());
  }
  apiClient.defaults.adapter = config => rejectRequest(config, 401);
  await assert.rejects(auth.loginWithGoogleOneTap('invalid'));
  await assert.rejects(apiClient.get('/store/settings'));
  apiClient.defaults.adapter = config => rejectRequest(config, 403);
  await assert.rejects(apiClient.get('/customer/orders/1'));
  assert.equal(getToken(), first.token);
  assert.deepEqual(auth.getCurrentUser(), first.customer);
});

test('a failed local profile request retries against the same backend', async () => {
  const baseURL = 'http://127.0.0.1:8057/api/v1';
  const attempts = [];
  apiClient.defaults.adapter = async config => {
    attempts.push(config.baseURL);
    if (attempts.length === 1) throw Object.assign(new Error('Network Error'), { config });
    return { data: first };
  };
  await apiClient.get('/customer/profile', { baseURL });
  assert.deepEqual(attempts, [baseURL, baseURL]);
  assert.equal(getToken(), first.token);
});

test('an old profile response or late sign-out cannot change a newer session', async () => {
  for (const status of [200, 401, 403]) {
    saveSession(first);
    apiClient.defaults.adapter = async config => {
      saveSession(second);
      if (status !== 200) return rejectRequest(config, status);
      return { data: first };
    };
    if (status === 200) await auth.getProfile();
    else await assert.rejects(auth.getProfile());
    assert.equal(getToken(), second.token);
    assert.deepEqual(auth.getCurrentUser(), second.customer);
  }
  saveSession(first);
  apiClient.defaults.adapter = async () => {
    saveSession(second);
    return { data: {} };
  };
  await auth.logout();
  assert.equal(getToken(), second.token);
});

test('a revoked token or deactivated profile clears the session and notifies React', async () => {
  let events = 0;
  window.addEventListener('skincare:auth-unauthorized', () => events++);
  for (const status of [401, 403]) {
    saveSession(first);
    apiClient.defaults.adapter = config => rejectRequest(config, status);
    await assert.rejects(auth.getProfile());
    assert.equal(getToken(), null);
    assert.equal(auth.getCurrentUser(), null);
  }
  assert.equal(events, 2);
});

test('manual sign-out clears local credentials even when the server is unavailable', async () => {
  apiClient.defaults.adapter = config => rejectRequest(config, 500);
  await assert.rejects(auth.logout());
  assert.equal(getToken(), null);
  assert.equal(localStorage.getItem('skincare_customer_user'), null);
});
