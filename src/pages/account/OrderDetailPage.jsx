import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import OrderProgress from '../../components/orders/OrderProgress';
import { refreshOrder, orderStep } from '../../utils/orderProgress';
import { useParams, Link, useNavigate } from 'react-router-dom';
import bakongPaymentService from '../../services/bakongPaymentService';
import { cartMatchesOrder, khqrConfirmed, receiptState } from '../../utils/paymentReceipt';
import orderService from '../../services/orderService';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { formatDate, formatOrderStatus, formatPrice } from '../../utils/formatters';
import { resolveImageUrl, handleImageError } from '../../utils/imageUrl';
import Breadcrumbs from '../../components/navigation/Breadcrumbs';
import AccountNav from '../../components/navigation/AccountNav';
import BotanicalDialog from '../../components/common/BotanicalDialog';
import { ReviewEditor } from '../../components/product/ProductReviews';
import { DetailSkeleton } from '../../components/feedback/LoadingSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import {
  Package,
  Truck,
  ArrowLeft,
  Printer,
  ShieldCheck,
  CreditCard,
  MapPin,
  XCircle,
  Star,
} from 'lucide-react';

export default function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { customer } = useAuth();
  const { items: cartItems, clearCart } = useCart();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const { data: order, isLoading: loading, error, refetch } = useQuery({
    queryKey: ['customer-order', customer.id, id],
    queryFn: async () => {
      const result = await orderService.getOrder(id);
      return {
        ...result.data,
        reviewableProducts: result.reviewable_products || [],
        bakongPaymentId: result.bakong_payment_id,
        verifyingBakong: result.bakong_verification_pending,
      };
    },
    refetchInterval: refreshOrder,
    gcTime: 0,
  });
  const [isCancelling, setIsCancelling] = useState(false);
  const [reviewItem, setReviewItem] = useState(null);
  const [checking, setChecking] = useState(false);

  const checkTransfer = async () => {
    setChecking(true);
    try {
      const result = await bakongPaymentService.checkStatus(order.bakongPaymentId, order.invoice_number);
      if (result.verified && khqrConfirmed(result, order, order.bakongPaymentId)) {
        if (bakongPaymentService.loadPendingSession()?.order?.id === order.id) {
          bakongPaymentService.clearPendingSession();
          if (cartMatchesOrder(cartItems, order)) clearCart();
        }
        navigate('/checkout', { state: receiptState(result.order, result.payment) });
      } else {
        showToast(t(result.error_code === 'bakong_rate_limited' ? 'khqr.limit_notice' : 'khqr.not_yet'), 'warning');
      }
    } catch {
      showToast(t('khqr.retry'), 'warning');
    } finally {
      setChecking(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!window.confirm(`Are you sure you want to cancel Order #${order.invoice_number}? Items will be returned to store inventory.`)) {
      return;
    }

    setIsCancelling(true);
    try {
      const res = await orderService.cancelOrder(order.id, 'Customer requested cancellation via portal');
      if (res?.success) {
        showToast(`Order #${order.invoice_number} has been cancelled.`, 'info');
        await refetch();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not cancel this order.', 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="garden-page min-h-screen py-8 sm:py-12 md:py-16">
        <div className="container max-w-4xl mx-auto px-4">
          <DetailSkeleton />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="garden-page min-h-screen py-8 sm:py-12 md:py-16">
        <div className="container max-w-lg mx-auto px-4">
          <ErrorState
            title="Receipt Unavailable"
            message={error?.userMessage || 'We could not retrieve this order.'}
            onRetry={() => refetch()}
          />
        </div>
      </div>
    );
  }

  const statusInfo = formatOrderStatus(order.status);
  const items = order.items || order.details || [];

  const orderCurrency = order.currency || 'USD';
  const orderRate = Number(order.exchange_rate) || 4100;
  const formatOrder = (amount) => formatPrice(amount, orderCurrency, orderRate);

  return (
    <div className="garden-page min-h-screen py-8 sm:py-12 md:py-16">
      <div className="container max-w-4xl mx-auto px-4">
        {/* Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: t('account.client_portal') || 'Client Portal', link: '/account/profile' },
            { label: t('account.order_history') || 'Order History', link: '/account/orders' },
            { label: `#${order.invoice_number}` },
          ]}
        />

        {/* Global Account Navigation Bar */}
        <AccountNav />

        {/* Top Action Bar */}
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-forest hover:text-pine transition-colors"
          >
            <ArrowLeft size={16} />
            <span>{t('account.my_orders') || 'Back to Order History'}</span>
          </Link>

          <div className="flex items-center gap-2 flex-wrap">
            {orderStep(order) === 1 && !order.verifyingBakong && (
              <button
                type="button"
                onClick={handleCancelOrder}
                disabled={isCancelling}
                className="px-4 py-2 rounded-full border border-[#C55A48] text-[#C55A48] hover:bg-[#C55A48]/10 text-xs font-medium tracking-wide flex items-center gap-1.5 transition-all"
              >
                <XCircle size={14} />
                <span>{isCancelling ? 'Cancelling...' : 'Cancel Order'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-full border border-line hover:border-pine text-pine text-xs font-medium tracking-wide flex items-center gap-1.5 transition-all bg-white"
            >
              <Printer size={14} />
              <span>Print Receipt</span>
            </button>

            {orderStep(order) && (
              <Link
                to={`/track?query=${encodeURIComponent(order.invoice_number)}`}
                className="px-5 py-2 rounded-full bg-pine hover:bg-forest text-white text-xs font-medium tracking-wide flex items-center gap-1.5 shadow-xs transition-all active:scale-[0.98]"
              >
                <Truck size={14} />
                <span>{t('account.track_order')}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Order Header Card */}
        <div className="botanical-panel rounded-3xl bg-white border border-line p-6 sm:p-8 shadow-xs mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase font-bold tracking-[0.14em] text-forest block mb-1">
                Official Clinical Dispensary Receipt
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-normal text-pine mb-1">
                Order #{order.invoice_number}
              </h1>
              <p className="text-xs text-muted">
                Placed on {formatDate(order.sale_date || order.created_at)}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${
                orderStep(order) === 4
                  ? 'bg-forest/10 text-forest border border-forest/20'
                  : order.status === 'cancelled'
                  ? 'bg-[#C55A48]/10 text-[#C55A48] border border-[#C55A48]/20'
                  : 'bg-[#C29B38]/10 text-[#C29B38] border border-[#C29B38]/20'
              }`}>
                {statusInfo.label}
              </span>
              <div className="mt-2 text-xl sm:text-2xl font-bold text-pine">
                {order.formatted_final_total || formatOrder(order.final_total ?? order.total)}
              </div>
              {orderCurrency === 'KHR' && (
                <div className="text-[11px] font-medium text-muted mt-0.5">
                  Locked rate: 1 USD = {orderRate.toLocaleString()} KHR
                </div>
              )}
            </div>
          </div>

          {/* Fulfillment Journey Stepper */}
          <div className="mt-8 pt-6 border-t border-line">
            <h3 className="font-serif text-sm sm:text-base font-semibold text-pine mb-4">
              Fulfillment Journey & Status
            </h3>

            <OrderProgress order={order} />
            {order.tracking_number && orderStep(order) && (
              <div className="mt-5 text-center text-xs text-body">
                {t('order_success.courier_tracking')} <strong>{order.tracking_number}</strong>
              </div>
            )}
          </div>
        </div>

        {/* Dual Delivery & Payment Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6">
          {/* Shipping Destination */}
          <div className="botanical-panel rounded-3xl bg-white border border-line p-5 sm:p-6 shadow-xs">
            <h3 className="font-serif text-base font-semibold text-pine flex items-center gap-2 mb-3">
              <MapPin size={17} className="text-forest" />
              <span>Delivery Destination</span>
            </h3>
            <p className="text-xs sm:text-sm text-body leading-relaxed">
              {order.shipping_address || 'Boutique Courier Hand-Delivery Destination'}
            </p>
          </div>

          {/* Payment Method */}
          <div className="botanical-panel rounded-3xl bg-white border border-line p-5 sm:p-6 shadow-xs">
            <h3 className="font-serif text-base font-semibold text-pine flex items-center gap-2 mb-3">
              <CreditCard size={17} className="text-forest" />
              <span>Payment Details</span>
            </h3>
            <div className="space-y-1 text-xs sm:text-sm text-body">
              <div>
                <strong className="text-pine">Method:</strong> {(order.payment_type || order.payment_method || 'Bakong KHQR / Card').toUpperCase()}
              </div>
              <div>
                <strong className="text-pine">Payment Status:</strong> <span className="capitalize">{order.payment_status || 'Pending'}</span>
              </div>
              {order.verifyingBakong && (
                <p role="status" className="my-3 rounded-xl bg-amber-50 p-3 text-amber-900">
                  {t('khqr.limit_notice')}
                </p>
              )}
              {order.bakongPaymentId && ['pending', 'paid'].includes(order.payment_status) && (
                <button type="button" onClick={checkTransfer} disabled={checking}
                        className="mt-3 rounded-full bg-[#075742] px-4 py-3 text-white font-semibold disabled:opacity-60">
                  {t(checking ? 'khqr.checking' : 'khqr.check')}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Dispensed Items Table */}
        <div className="botanical-panel rounded-3xl bg-white border border-line p-6 sm:p-8 shadow-xs mb-6">
          <h3 className="font-serif text-lg font-semibold text-pine mb-4">
            Dispensed Formulations ({items.length})
          </h3>

          <div className="divide-y divide-line">
            {items.map((item) => {
              const product = item.product || {};
              const productName = item.product_name || product.name || `Formulation #${item.product_id}`;
              const productImage = item.product_image || product.image_url;
              const unitPrice = Number(item.price ?? item.unit_price ?? 0);
              const quantity = Number(item.qty ?? item.quantity ?? 1);
              const lineTotal = Number(item.subtotal ?? item.total ?? unitPrice * quantity);
              const review = order.reviewableProducts?.find(entry => entry.product_id === item.product_id);

              return (
                <div key={item.id} className="py-4 flex items-center justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-3.5">
                    <div className="w-16 h-16 rounded-xl bg-cream border border-line overflow-hidden flex items-center justify-center shrink-0 p-1">
                      {productImage ? (
                        <img
                          src={resolveImageUrl(productImage)}
                          alt={productName}
                          className="w-full h-full object-contain"
                          onError={(e) => handleImageError(e, 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=400&q=80')}
                        />
                      ) : (
                        <Package size={20} className="text-muted" />
                      )}
                    </div>

                    <div>
                      <Link
                        to={`/products/${item.product_id || product.id}`}
                        className="text-xs sm:text-sm font-semibold text-pine hover:text-forest block mb-0.5"
                      >
                        {productName}
                      </Link>
                      <span className="text-xs text-muted">
                        Quantity: {quantity} × {formatOrder(unitPrice)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 ml-auto">
                    {review && (
                      <button type="button" className="order-review-action" aria-haspopup="dialog"
                        onClick={() => setReviewItem({ id: item.product_id, name: productName })}>
                        <Star size={16} fill={review.rating ? 'currentColor' : 'none'} />
                        {review.rating ? `${review.rating}/5 · ${t('reviews.edit')}` : t('reviews.rate')}
                      </button>
                    )}
                    <span className="text-sm sm:text-base font-bold text-pine">
                      {formatOrder(lineTotal)}
                    </span>
                  </div>
                </div>
              );
            })}
            {reviewItem && (
              <BotanicalDialog label={t('reviews.rate')} onClose={() => setReviewItem(null)} backdropDismiss={false}>
                <ReviewEditor productId={reviewItem.id} productName={reviewItem.name}
                  onClose={() => setReviewItem(null)}
                  onSaved={() => {
                    setReviewItem(null);
                    showToast(t('reviews.saved'), 'success');
                    refetch();
                  }} />
              </BotanicalDialog>
            )}
          </div>

          {/* Totals Summary */}
          <div className="mt-6 pt-4 border-t border-line flex flex-col gap-2 max-w-xs ml-auto text-xs sm:text-sm text-body">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span className="font-semibold text-pine">{formatOrder(order.subtotal ?? (order.final_total ?? order.total))}</span>
            </div>

            {Number(order.discount ?? order.discount_amount ?? 0) > 0 && (
              <div className="flex justify-between text-forest font-medium">
                <span>Promotional Savings:</span>
                <span>-{formatOrder(order.discount ?? order.discount_amount)}</span>
              </div>
            )}

            {Number(order.tax ?? 0) > 0 && (
              <div className="flex justify-between">
                <span>Tax (5%):</span>
                <span className="font-semibold text-pine">{formatOrder(order.tax)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Courier Delivery ({order.shipping_zone_name || 'Regional'}):</span>
              <span className="text-forest font-medium">
                {Number(order.shipping_fee ?? 0) === 0 ? 'Complimentary' : formatOrder(order.shipping_fee)}
              </span>
            </div>

            <div className="flex justify-between pt-2 border-t border-line text-sm sm:text-base font-bold text-pine">
              <span>Order Total ({orderCurrency}):</span>
              <span>{order.formatted_final_total || formatOrder(order.final_total ?? order.total)}</span>
            </div>
          </div>
        </div>

        {/* Concierge Assistance Notice */}
        <div className="botanical-panel p-4 sm:p-5 rounded-2xl bg-white border border-line shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-body">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-forest shrink-0" />
            <span>Need assistance with this order? Contact our clinical care concierge at +855 23 888 999.</span>
          </div>
          <Link
            to="/shop"
            className="text-xs font-semibold text-forest hover:text-pine shrink-0 transition-colors"
          >
            Browse New Formulations →
          </Link>
        </div>
      </div>
    </div>
  );
}
