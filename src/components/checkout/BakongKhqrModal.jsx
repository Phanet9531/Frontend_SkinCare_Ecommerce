import { useEffect, useState, useRef, useCallback } from 'react';
import bakongPaymentService from '../../services/bakongPaymentService';
import { khqrConfirmed } from '../../utils/paymentReceipt';
import KhqrCard from './KhqrCard';
import { useTranslation } from '../../i18n/LanguageContext';
import './BakongKhqrModal.css';
import {
  Clock,
  ChevronRight,
  LockKeyhole,
  ScanLine,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  Loader2,
} from 'lucide-react';

// The gateway has a daily request quota. Slow down over the scan window.
const POLL_DELAYS_MS = [15000, 25000, 40000, 60000];
const TERMINAL_STATUSES = new Set(['paid', 'completed', 'failed', 'expired', 'cancelled', 'refunded']);

function unconfirmedStatus(payment) {
  if (payment.status === 'expired') return 'expired';
  return TERMINAL_STATUSES.has(payment.status) ? 'failed' : 'pending';
}

function computeRemainingSeconds(paymentData) {
  if (!paymentData) return 0;
  if (paymentData.expires_at) {
    const diff = Math.floor((new Date(paymentData.expires_at).getTime() - Date.now()) / 1000);
    return Math.max(0, diff);
  }
  return Math.max(0, Number(paymentData.remaining_seconds || 0));
}

function formatTimer(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export default function BakongKhqrModal({
  order,
  initialPaymentId = null,
  onSuccess,
  onClose,
  onLeave,
}) {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const initialRequest = useRef(null);
  const [payment, setPayment] = useState(null);
  const [status, setStatus] = useState('loading');
  const [statusMessage, setStatusMessage] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [networkNotice, setNetworkNotice] = useState(null);
  const [pollingPausedForToken, setPollingPausedForToken] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [copiedQr, setCopiedQr] = useState(false);

  const pollTimeoutRef = useRef(null);
  const abortControllerRef = useRef(null);
  const isMountedRef = useRef(true);
  const hasCompletedRef = useRef(false);

  const invoiceNumber = order.invoice_number;

  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      modal.close();
      document.body.style.overflow = previous;
    };
  }, []);

  const finalizeSuccess = useCallback(
    (verifiedOrder, verifiedPayment) => {
      if (hasCompletedRef.current || !isMountedRef.current) return;
      hasCompletedRef.current = true;
      setStatus('paid');
      clearTimeout(pollTimeoutRef.current);
      onSuccess({ ...order, ...verifiedOrder, payment_status: 'paid' }, verifiedPayment);
    },
    [onSuccess, order]
  );

  // Initialize / restore payment session on mount (handles browser refresh gracefully)
  useEffect(() => {
    isMountedRef.current = true;
    let cancelled = false;

    const bootstrapSession = async () => {
      if (hasCompletedRef.current) return;
      try {
        // The dialog is keyed by order. Reuse its request when Strict Mode replays the effect.
        initialRequest.current ??= initialPaymentId
          ? bakongPaymentService.getPaymentDetails(initialPaymentId, invoiceNumber)
          : bakongPaymentService.createKhqr({ orderId: order.id, invoiceNumber });
        const res = await initialRequest.current;
        if (cancelled || hasCompletedRef.current) return;

        const restored = res?.payment;
        if (restored?.id) {
          setPayment(restored);
          setCountdown(computeRemainingSeconds(restored));
          if (khqrConfirmed(res, order, initialPaymentId)) {
            finalizeSuccess(res.order, restored);
            return;
          }
          // A pending code may be past its scan deadline while settlement is still being checked.
          setStatus(unconfirmedStatus(restored));
          if (res.retry_after > 0 && ['pending', 'processing'].includes(restored.status)) {
            setRetryAt(Date.now() + res.retry_after * 1000);
          }
          bakongPaymentService.savePendingSession({
            order,
            paymentId: restored.id,
            invoiceNumber,
            paymentType: 'qr',
          });
        } else {
          setStatus('failed');
        }
      } catch (err) {
        if (cancelled || hasCompletedRef.current) return;
        const msg =
          err.response?.data?.message ||
          err.userMessage ||
          'Unable to initialize Bakong KHQR session.';
        setStatus('failed');
        setStatusMessage(msg);
      }
    };

    bootstrapSession();

    return () => {
      cancelled = true;
      isMountedRef.current = false;
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [initialPaymentId, order, invoiceNumber, finalizeSuccess]);

  // Countdown ticker synced to expires_at
  useEffect(() => {
    if (!payment?.expires_at || retryAt || TERMINAL_STATUSES.has(status) || status === 'loading') {
      return;
    }

    const timer = setInterval(() => {
      const secs = computeRemainingSeconds(payment);
      setCountdown(secs);
      if (secs <= 0) {
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [payment, status, retryAt]);

  // Core polling function (stops on terminal status, handles network errors & delayed settlement)
  const runStatusCheck = useCallback(
    async ({ manual = false } = {}) => {
      if (!payment?.id || !isMountedRef.current || hasCompletedRef.current) return;

      if (abortControllerRef.current && !abortControllerRef.current.signal.aborted) return;
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (manual) setIsChecking(true);

      try {
        const res = await bakongPaymentService.checkStatus(payment.id, invoiceNumber, {
          signal: controller.signal,
          params: { invoice_number: invoiceNumber, automatic: manual ? 0 : 1 },
        });
        if (!isMountedRef.current || controller.signal.aborted) return;

        setNetworkNotice(null);

        if (res?.verified === true && khqrConfirmed(res, order, payment.id)) {
          finalizeSuccess(res.order, res.payment);
          return;
        }

        if (res?.error_code === 'bakong_rate_limited') {
          setRetryAt(Date.now() + Math.max(60, Number(res.retry_after) || 300) * 1000);
          return;
        }
        if (res?.network_error) {
          if (retryAt) setRetryAt(Date.now() + 60000);
          setNetworkNotice('khqr.retry');
          return;
        }
        setRetryAt(0);
        if (res?.status === 'expired') {
          setStatus('expired');
          return;
        }

        if (['failed', 'cancelled', 'refunded'].includes(res?.status)) {
          setStatus(res.status);
          setStatusMessage(res?.message || 'Payment could not be completed.');
          return;
        }

        if (res?.error_code === 'bakong_not_configured') {
          setPollingPausedForToken(true);
          setNetworkNotice('khqr.unavailable');
          return;
        }
        setPollingPausedForToken(false);

        if (manual) setNetworkNotice('khqr.not_yet');
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
        if (!isMountedRef.current) return;

        if (retryAt) setRetryAt(Date.now() + 60000);
        setNetworkNotice('khqr.retry');
      } finally {
        if (abortControllerRef.current === controller) abortControllerRef.current = null;
        if (isMountedRef.current && manual) {
          setIsChecking(false);
        }
      }
    },
    [payment, invoiceNumber, order, finalizeSuccess, retryAt]
  );

  // Automatic polling scheduler while payment is pending
  useEffect(() => {
    if (!payment?.id || status !== 'pending' || isCancelling || pollingPausedForToken || hasCompletedRef.current) {
      return;
    }

    let cancelled = false;
    let step = 0;

    const scheduleNext = () => {
      const delay = POLL_DELAYS_MS[Math.min(step++, POLL_DELAYS_MS.length - 1)];
      const untilExpiry = payment.expires_at ? Date.parse(payment.expires_at) - Date.now() : 0;
      pollTimeoutRef.current = setTimeout(async () => {
        if (cancelled || !isMountedRef.current || hasCompletedRef.current) return;
        if (!document.hidden) await runStatusCheck();
        if (!cancelled && isMountedRef.current && !hasCompletedRef.current) {
          scheduleNext();
        }
      }, untilExpiry > 0 ? Math.min(delay, untilExpiry + 500) : delay);
    };

    const resume = () => {
      if (!document.hidden && Date.now() >= retryAt) runStatusCheck();
    };
    // The customer may have switched to a banking app while checkout was suspended.
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener('online', resume);
    if (retryAt) {
      pollTimeoutRef.current = setTimeout(resume, Math.max(0, retryAt - Date.now()) + 500);
    } else {
      if (payment.is_expired || payment.is_paid || payment.status === 'processing') resume();
      scheduleNext();
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('online', resume);
      if (pollTimeoutRef.current) clearTimeout(pollTimeoutRef.current);
    };
  }, [payment, status, isCancelling, pollingPausedForToken, runStatusCheck, retryAt]);

  const handleRefreshQr = async () => {
    if (!order || isRefreshing) return;
    setIsRefreshing(true);
    setNetworkNotice(null);

    try {
      const res = payment?.id
        ? await bakongPaymentService.refreshKhqr(payment.id, invoiceNumber)
        : await bakongPaymentService.createKhqr({ orderId: order.id, invoiceNumber, refresh: true });

      const fresh = res?.payment;
      if (fresh && isMountedRef.current && !hasCompletedRef.current) {
        if (khqrConfirmed(res, order)) {
          finalizeSuccess(res.order, fresh);
          return;
        }
        setPayment(fresh);
        setCountdown(computeRemainingSeconds(fresh));
        setStatus(unconfirmedStatus(fresh));
        setPollingPausedForToken(false);
        setStatusMessage(null);
        setCopiedQr(false);
        bakongPaymentService.savePendingSession({
          order,
          paymentId: fresh.id,
          invoiceNumber,
          paymentType: 'qr',
        });
      }
    } catch (err) {
      if (isMountedRef.current) {
        setStatus('failed');
        setStatusMessage(
          err.response?.data?.message || 'Could not refresh Bakong KHQR. Please try again.'
        );
      }
    } finally {
      if (isMountedRef.current) setIsRefreshing(false);
    }
  };

  const handleCancelPayment = async () => {
    if (isCancelling) return;
    setIsCancelling(true);
    try {
      if (payment?.id && status === 'pending') {
        await bakongPaymentService.cancelPayment(payment.id, invoiceNumber);
      }
      if (isMountedRef.current && !hasCompletedRef.current) onClose?.();
    } catch {
      // A payment can settle while the cancellation request is in flight.
      if (!isMountedRef.current || hasCompletedRef.current) return;
      setIsCancelling(false);
      setNetworkNotice('khqr.cancel_error');
      await runStatusCheck();
    }
  };

  const handleCopyQr = async () => {
    if (!payment?.qr_string) return;
    try {
      await navigator.clipboard.writeText(payment.qr_string);
      setCopiedQr(true);
      setTimeout(() => {
        if (isMountedRef.current) setCopiedQr(false);
      }, 2000);
    } catch {
      setNetworkNotice('khqr.copy_error');
    }
  };

  const currency = payment?.currency?.toUpperCase();
  const amount = currency === 'KHR'
    ? `${Math.round(payment.amount).toLocaleString('en-US')} ៛`
    : `$${Number(payment?.amount).toFixed(2)}`;
  const pending = status === 'pending';
  const showCode = pending && !retryAt && payment?.qr_string && currency && Number(payment.amount) > 0
    && payment.invoice_number === invoiceNumber && (payment.order_id == null || String(payment.order_id) === String(order.id))
    && !payment.is_expired && (!payment.expires_at || countdown > 0) && !pollingPausedForToken;
  const loading = status === 'loading' || status === 'paid';
  const expired = status === 'expired';

  return (
    <dialog ref={dialog} className={showCode ? 'khqr-dialog has-code' : 'khqr-dialog'}
            aria-labelledby="khqr-title" onCancel={event => { event.preventDefault(); if (retryAt) onLeave(); }}>
      <div className="khqr-layout">
        {showCode && <KhqrCard payment={payment} amount={amount} />}
        <section className="khqr-panel">
          <div className="khqr-meta">
            <span>{invoiceNumber}</span>
            {showCode && payment.expires_at && (
              <span className={`khqr-clock${countdown < 60 ? ' is-low' : ''}`} role="timer">
                <Clock size={14} /> {formatTimer(countdown)}
              </span>
            )}
          </div>
          {loading ? (
            <div className="khqr-message" role="status">
              <Loader2 size={30} className="animate-spin" />
              <h2 id="khqr-title">{t('khqr.loading')}</h2>
            </div>
          ) : retryAt ? (
            <div className="khqr-message" role="status">
              <Clock size={34} aria-hidden="true" />
              <h2 id="khqr-title">{t('khqr.delayed')}</h2>
              <p>{t('khqr.limit_notice')}</p>
              <strong>{amount} · {t('khqr.next_check', { time: new Date(retryAt).toLocaleString() })}</strong>
              <button type="button" className="khqr-button" disabled={isChecking}
                      onClick={() => runStatusCheck({ manual: true })}>
                <RefreshCw size={16} className={isChecking ? 'animate-spin' : ''} />
                {t(isChecking ? 'khqr.checking' : 'khqr.check')}
              </button>
              <button type="button" className="underline underline-offset-4 py-2" onClick={onLeave}>
                {t('khqr.close')}
              </button>
            </div>
          ) : pending ? (
            <>
              <div className="khqr-title">
                <h2 id="khqr-title">
                  {showCode && <ScanLine aria-hidden="true" />}
                  {t(showCode ? 'khqr.scan' : 'khqr.checking')}
                </h2>
                {showCode && <p>{t('khqr.instructions')}</p>}
              </div>
              <div role="status" className={`khqr-state${networkNotice ? ' has-notice' : ''}`}>
                {!networkNotice && <span aria-hidden="true" />}
                {t(networkNotice || (isChecking ? 'khqr.checking' : 'khqr.waiting'))}
              </div>
              <div className="khqr-buttons">
                {showCode && payment.deep_link?.startsWith('bakong://') && (
                  <a href={payment.deep_link} className="khqr-button khqr-open">
                    <ExternalLink size={16} /> {t('khqr.open')}
                  </a>
                )}
                <button type="button" className="khqr-button" aria-label={t(isChecking ? 'khqr.checking' : 'khqr.check')}
                        onClick={() => runStatusCheck({ manual: true })}
                        disabled={isChecking || isCancelling}>
                  {isChecking ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={17} />}
                  {isChecking ? t('khqr.checking') : (
                    <>
                      <span className="khqr-full-label">{t('khqr.check')}</span>
                      <span className="khqr-short-label">{t('khqr.short_check')}</span>
                      {showCode && <ChevronRight className="khqr-next" aria-hidden="true" />}
                    </>
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="khqr-message" role="alert">
              {expired ? <AlertTriangle size={30} /> : <XCircle size={30} />}
              <h2 id="khqr-title">{t(expired ? 'khqr.expired' : 'khqr.failed')}</h2>
              <p>{expired ? t('khqr.expiry_info') : statusMessage || t('khqr.retry')}</p>
              <button type="button" className="khqr-button" onClick={handleRefreshQr} disabled={isRefreshing}>
                <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                {t(isRefreshing ? 'khqr.loading' : 'khqr.refresh')}
              </button>
            </div>
          )}
          {!loading && !retryAt && (
            <div className="khqr-options">
              {showCode && (
                <button type="button" onClick={handleCopyQr}>
                  {copiedQr ? <Check size={14} /> : <Copy size={14} />} {t(copiedQr ? 'khqr.copied' : 'khqr.copy')}
                </button>
              )}
              <button type="button" onClick={handleCancelPayment} disabled={isCancelling || isRefreshing}>
                <XCircle size={16} aria-hidden="true" />
                {t(pending ? 'khqr.cancel' : 'khqr.close')}
              </button>
            </div>
          )}
          {showCode && (
            <div className="khqr-security">
              <LockKeyhole aria-hidden="true" />
              <div>
                <strong>{t('khqr.secure')}</strong>
                <small>{t('khqr.powered_by', { bank: payment.acquiring_bank || 'Bakong' })}</small>
              </div>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
