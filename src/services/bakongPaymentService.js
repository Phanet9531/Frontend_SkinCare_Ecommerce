import apiClient from './api';

export const PENDING_BAKONG_STORAGE_KEY = 'skincare_pending_bakong_payment';

export const bakongPaymentService = {
  /**
   * Create (or reuse an existing active) dynamic Bakong KHQR payment for an order.
   */
  async createKhqr({ orderId = null, invoiceNumber = null, refresh = false }) {
    const res = await apiClient.post('/payments/bakong/khqr', {
      order_id: orderId || undefined,
      invoice_number: invoiceNumber || undefined,
      refresh: Boolean(refresh),
    });
    return res.data;
  },

  /**
   * Fetch stored payment details (safe for browser refresh restoration).
   */
  async getPaymentDetails(paymentId, invoiceNumber = null) {
    const res = await apiClient.get(`/payments/bakong/${paymentId}`, {
      params: invoiceNumber ? { invoice_number: invoiceNumber } : undefined,
    });
    return res.data;
  },

  /**
   * Poll backend to check & verify Bakong transaction status via Bakong Open API.
   */
  async checkStatus(paymentId, invoiceNumber = null, config = {}) {
    const res = await apiClient.get(`/payments/bakong/${paymentId}/status`, {
      params: invoiceNumber ? { invoice_number: invoiceNumber } : undefined,
      ...config,
    });
    return res.data;
  },

  /**
   * Explicit server-side verification by payment_id or md5 (with optional tx hash).
   */
  async verifyPayment({ paymentId = null, md5 = null, transactionHash = null, invoiceNumber = null }) {
    const res = await apiClient.post('/payments/bakong/verify', {
      payment_id: paymentId || undefined,
      md5: md5 || undefined,
      transaction_hash: transactionHash || undefined,
      invoice_number: invoiceNumber || undefined,
    });
    return res.data;
  },

  /**
   * Expire stale QR and generate a new dynamic KHQR for the same order.
   */
  async refreshKhqr(paymentId, invoiceNumber = null) {
    const res = await apiClient.post(`/payments/bakong/${paymentId}/refresh`, {
      invoice_number: invoiceNumber || undefined,
    });
    return res.data;
  },

  /**
   * Cancel a pending KHQR payment session.
   */
  async cancelPayment(paymentId, invoiceNumber = null) {
    const res = await apiClient.post(`/payments/bakong/${paymentId}/cancel`, {
      invoice_number: invoiceNumber || undefined,
    });
    return res.data;
  },

  /**
   * Retrieve authenticated customer's Bakong & order payment history.
   */
  async getPaymentHistory(page = 1) {
    const res = await apiClient.get('/customer/payments', {
      params: { page },
    });
    return res.data;
  },

  savePendingSession(meta) {
    try {
      localStorage.setItem(PENDING_BAKONG_STORAGE_KEY, JSON.stringify(meta));
    } catch {
      // Ignore storage quota exceptions
    }
  },

  loadPendingSession() {
    try {
      const raw = localStorage.getItem(PENDING_BAKONG_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  clearPendingSession() {
    try {
      localStorage.removeItem(PENDING_BAKONG_STORAGE_KEY);
    } catch {
      // Ignore
    }
  },
};

export default bakongPaymentService;
