import BotanicalDialog from '../components/common/BotanicalDialog';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTranslation } from '../i18n/LanguageContext';
import orderService from '../services/orderService';
import bakongPaymentService from '../services/bakongPaymentService';
import addressService from '../services/addressService';
import Breadcrumbs from '../components/navigation/Breadcrumbs';
import Input from '../components/forms/Input';
import SelectDropdown from '../components/forms/SelectDropdown';
import BakongKhqrModal from '../components/checkout/BakongKhqrModal';
import { OrderReceiptDialog } from './OrderSuccessPage';
import { cartMatchesOrder, noPaymentRequired, receiptState } from '../utils/paymentReceipt';
import { resolveImageUrl, handleImageError, DEFAULT_FALLBACK_IMAGE } from '../utils/imageUrl';
import {
  ShieldCheck,
  CreditCard,
  QrCode,
  Banknote,
  Lock,
  Tag,
  X,
  Truck,
  Store,
  MapPin,
  Minus,
  Plus,
  Trash2,
  ChevronDown,
  ShoppingBag,
} from 'lucide-react';

const DEFAULT_ZONES = [
  {
    code: 'phnom_penh',
    name: 'Phnom Penh Urban Express',
    name_km: 'រាជធានីភ្នំពេញ (ដឹកជញ្ជូនរហ័ស)',
    estimated_delivery: '1–2 Business Days',
    estimated_delivery_km: '១-២ ថ្ងៃធ្វើការ',
    standard_fee: 1.5,
    free_shipping_threshold: 40.0,
  },
  {
    code: 'provinces',
    name: 'Provincial Express Delivery',
    name_km: 'តាមបណ្ដាខេត្តទូទាំងប្រទេស',
    estimated_delivery: '2–4 Business Days',
    estimated_delivery_km: '២-៤ ថ្ងៃធ្វើការ',
    standard_fee: 3.0,
    free_shipping_threshold: 60.0,
  },
  {
    code: 'vip_express',
    name: 'VIP Same-Day Dispatch (Phnom Penh)',
    name_km: 'សេវាពិសេសក្នុងថ្ងៃតែមួយ (ភ្នំពេញ)',
    estimated_delivery: 'Within 3–4 Hours',
    estimated_delivery_km: 'ក្នុងរយៈពេល ៣-៤ ម៉ោង',
    standard_fee: 4.5,
    free_shipping_threshold: 999.0,
  },
];

export default function CheckoutPage() {
  const {
    items,
    subtotal,
    promoDiscount,
    memberDiscount,
    couponDiscount,
    tax,
    taxPercent,
    shippingFee: effectiveShippingFee,
    total: effectiveTotal,
    totalDiscount,
    serverQuote,
    checkoutOptions,
    setCheckoutOptions,
    isQuoteSynced,
    isQuoteLoading,
    quoteError,
    refreshQuote,
    appliedCoupon,
    appliedCouponCode,
    applyCoupon,
    removeCoupon,
    updateQty,
    removeFromCart,
    clearCart,
    hasOutOfStockItems,
  } = useCart();

  const { format, currency, shippingZones } = useCurrency();
  const { isAuthenticated, customer } = useAuth();
  const { showToast } = useToast();
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const { state } = useLocation();
  const hasReceipt = Boolean(state?.order?.invoice_number);

  // Saved addresses for authenticated customer
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');

  // Customer Contact & Shipping Form
  const [formData, setFormData] = useState({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address_line1: customer?.address || '',
    city: 'Phnom Penh',
    notes: '',
  });

  const [requestedZone, setSelectedZoneCode] = useState('phnom_penh');
  const [paymentType, setPaymentType] = useState('qr'); // 'qr' | 'card' | 'cash'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Collapsible promo / referral / points drawer (auto-open if coupon already applied)
  const [showPerks, setShowPerks] = useState(() => Boolean(appliedCoupon || appliedCouponCode));
  const [couponInput, setCouponInput] = useState('');
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [redeemPointsInput, setRedeemPointsInput] = useState('');

  // Card inputs
  const [cardData, setCardData] = useState({
    cardholderName: '',
    cardNumber: '',
    expiryDate: '',
    cvv: '',
  });

  // Payment verification modal state (restores pending Bakong KHQR session across browser refresh)
  const initialPendingSession = useMemo(() => {
    if (hasReceipt) return null;
    const session = bakongPaymentService.loadPendingSession();
    if (
      !session ||
      !session.order?.id || !session.order.invoice_number ||
      !(Number(session.order.final_total) > 0) ||
      session?.order?.payment_status === 'paid'
    ) {
      return null;
    }
    return session;
  }, [hasReceipt]);

  useEffect(() => {
    if (!hasReceipt && !initialPendingSession) {
      bakongPaymentService.clearPendingSession();
    }
  }, [hasReceipt, initialPendingSession]);
  const [activePaymentOrder, setActivePaymentOrder] = useState(() => initialPendingSession?.order || null);
  const [activePaymentType, setActivePaymentType] = useState(() => initialPendingSession?.paymentType || 'qr');
  const [activeBakongPaymentId, setActiveBakongPaymentId] = useState(() => initialPendingSession?.paymentId || null);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const checkoutComplete = useRef(false);

  const idempotencyKeyRef = useRef(null);

  useEffect(() => {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = `IDEMP-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
  }, []);

  // Redirect if cart is empty and no active payment modal
  useEffect(() => {
    if (items.length === 0 && !hasReceipt && !activePaymentOrder && !checkoutComplete.current) {
      navigate('/cart');
    }
  }, [items, hasReceipt, activePaymentOrder, navigate]);

  // Load saved addresses for authenticated customer
  useEffect(() => {
    if (!isAuthenticated) return;

    addressService
      .getAddresses()
      .then((res) => {
        const addrs = Array.isArray(res?.data) ? res.data : [];
        if (addrs.length > 0) {
          setSavedAddresses(addrs);
          const defaultAddr = addrs.find((a) => a.is_default) || addrs[0];
          setSelectedAddressId(defaultAddr.id);
          setFormData((prev) => ({
            ...prev,
            name: defaultAddr.recipient_name || customer?.name || prev.name,
            email: customer?.email || prev.email,
            phone: defaultAddr.phone || customer?.phone || prev.phone,
            address_line1: defaultAddr.address_line1 || prev.address_line1,
            city: defaultAddr.city || 'Phnom Penh',
          }));
        } else {
          setFormData((prev) => ({
            ...prev,
            name: customer?.name || prev.name,
            email: customer?.email || prev.email,
            phone: customer?.phone || prev.phone,
            address_line1: customer?.address || prev.address_line1,
          }));
        }
      })
      .catch(() => {});
  }, [isAuthenticated, customer]);

  // Keep the receipt in this history entry across reloads. Back must not reopen payment.
  const finishCheckout = useCallback((order, payment) => {
    if (checkoutComplete.current) return;
    checkoutComplete.current = true;
    bakongPaymentService.clearPendingSession();
    setActivePaymentOrder(null);
    navigate('/checkout', { replace: true, state: receiptState(order, payment) });
    if (!initialPendingSession || cartMatchesOrder(items, order)) clearCart();
  }, [clearCart, navigate, initialPendingSession, items]);

  const availableZones = useMemo(
    () => (Array.isArray(shippingZones) && shippingZones.length > 0 ? shippingZones : DEFAULT_ZONES),
    [shippingZones]
  );

  const isNoDelivery = requestedZone === 'no_delivery';
  const selectedZoneCode = isNoDelivery || availableZones.some(zone => zone.code === requestedZone)
    ? requestedZone : availableZones[0].code;

  // Quote the same delivery and discounts that will be sent to checkout.
  const options = useMemo(() => ({
    zone: selectedZoneCode,
    points: Number(redeemPointsInput) || 0,
    referral: referralCodeInput.trim() || null,
    currency,
  }), [selectedZoneCode, redeemPointsInput, referralCodeInput, currency]);
  useEffect(() => {
    if (hasReceipt) return;
    setCheckoutOptions(options);
    return () => setCheckoutOptions(null);
  }, [options, hasReceipt, setCheckoutOptions]);
  const quoteReady = checkoutOptions === options && isQuoteSynced && !isQuoteLoading && !isApplyingCoupon;
  const quoteFailed = !quoteReady && quoteError && !isQuoteLoading;
  const noPayment = quoteReady && effectiveTotal === 0;
  const actionLabel = paymentType === 'cash' || noPayment ? 'Confirm Order' : 'Continue to Payment';
  const netSubtotal = Math.max(0, subtotal - totalDiscount);
  const freeDelivery = appliedCoupon?.type === 'shipping' || customer?.membership_level?.toLowerCase() === 'platinum';

  const deliveryOptions = useMemo(() => {
    const zoneOptions = availableZones.map((zone) => {
      const zoneName = language === 'km' && zone.name_km ? zone.name_km : (zone.name || zone.name_en);
      const zoneDelivery =
        language === 'km' && zone.estimated_delivery_km
          ? zone.estimated_delivery_km
          : (zone.estimated_delivery || zone.estimated_delivery_en);
      const threshold = Number(zone.free_shipping_threshold);
      const isFree = quoteReady && zone.code === selectedZoneCode
        ? effectiveShippingFee === 0
        : freeDelivery || Number(zone.standard_fee) === 0 || (threshold > 0 && netSubtotal >= threshold);
      const feeDisplay = isFree ? (t('cart.complimentary') || 'Free') : format(Number(zone.standard_fee) || 0);
      const thresholdHint =
        !isFree && threshold > 0 && threshold < 500
          ? ` • Free over ${format(zone.free_shipping_threshold)}`
          : '';

      return {
        value: zone.code,
        icon: Truck,
        title: zoneName,
        subtitle: `${zoneDelivery}${thresholdHint}`,
        badge: feeDisplay,
        badgeTone: isFree ? 'free' : 'paid',
      };
    });

    return [
      ...zoneOptions,
      {
        value: 'no_delivery',
        icon: Store,
        title: language === 'km' ? 'មិនប្រើការដឹកជញ្ជូន (មកយកនៅហាង)' : 'No Delivery (Self-Pickup at Boutique)',
        subtitle:
          language === 'km'
            ? 'មកទទួលផលិតផលដោយផ្ទាល់នៅហាង • ឥតគិតថ្លៃសេវាដឹកជញ្ជូន'
            : 'Pick up in store directly • No delivery needed',
        badge: t('cart.complimentary') || 'Free',
        badgeTone: 'free',
      },
    ];
  }, [availableZones, language, netSubtotal, freeDelivery, quoteReady, effectiveShippingFee, selectedZoneCode, t, format]);

  const paymentOptions = useMemo(
    () => [
      {
        value: 'qr',
        icon: QrCode,
        title: t('checkout.khqr_payment') || 'Bakong KHQR',
        subtitle: 'Scan with ABA, Wing, ACLEDA, or any Cambodian bank app',
        badge: 'Instant',
        badgeTone: 'free',
      },
      {
        value: 'card',
        icon: CreditCard,
        title: t('checkout.card_payment') || 'Credit / Debit Card',
        subtitle: 'Visa, Mastercard, or UnionPay',
      },
      {
        value: 'cash',
        icon: Banknote,
        title: isNoDelivery
          ? 'Pay at Boutique Pickup'
          : (t('checkout.cod_payment') || 'Cash on Delivery (COD)'),
        subtitle: isNoDelivery
          ? 'Pay in cash or QR when collecting your order at the boutique'
          : 'Pay directly to the courier when your package arrives',
      },
    ],
    [t, isNoDelivery]
  );

  const totalUnits = useMemo(
    () => items.reduce((sum, item) => sum + (Number(item.qty) || 1), 0),
    [items]
  );

  const handleAddressSelect = (id) => {
    setSelectedAddressId(id);
    if (id !== 'new') {
      const addr = savedAddresses.find((a) => a.id === id);
      if (addr) {
        setFormData((prev) => ({
          ...prev,
          name: addr.recipient_name || prev.name,
          phone: addr.phone || prev.phone,
          address_line1: addr.address_line1 || '',
          city: addr.city || 'Phnom Penh',
        }));
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        address_line1: '',
        city: 'Phnom Penh',
      }));
    }
  };

  const handleInputChange = (field, val) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
  };

  const handleApplyCouponCheckout = async () => {
    if (!couponInput.trim()) return;
    setIsApplyingCoupon(true);
    const success = await applyCoupon(couponInput);
    setIsApplyingCoupon(false);
    if (success) setCouponInput('');
  };

  const validate = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Full recipient name is required';
    if (!formData.phone.trim()) errs.phone = 'Contact phone number is required';
    if (!isNoDelivery) {
      if (!formData.address_line1.trim()) errs.address_line1 = 'Delivery address is required';
      if (!formData.city.trim()) errs.city = 'City or province is required';
    }

    if (!isAuthenticated && !formData.email.trim()) {
      errs.email = 'Email address is required for order receipt';
    } else if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = 'Please enter a valid email address';
    }

    if (!noPayment && paymentType === 'card') {
      if (!cardData.cardholderName.trim()) errs.cardholderName = 'Cardholder name is required';
      if (!cardData.cardNumber.trim() || cardData.cardNumber.replace(/\s/g, '').length < 15) {
        errs.cardNumber = 'Valid 16-digit card number is required';
      }
      if (!cardData.expiryDate.trim()) errs.expiryDate = 'Expiration (MM/YY) is required';
      if (!cardData.cvv.trim() || cardData.cvv.length < 3) errs.cvv = 'Security CVV is required';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (hasReceipt || !quoteReady || isSubmitting || activePaymentOrder || checkoutComplete.current) return;
    if (hasOutOfStockItems) {
      showToast('Please remove or adjust out-of-stock items first.', 'warning');
      return;
    }

    if (!validate()) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector('[aria-invalid="true"]')?.focus());
      showToast('Please fill in all required delivery and payment fields.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const fullAddressString = isNoDelivery
        ? `No Delivery — Self-Pickup at Boutique (Recipient: ${formData.name.trim()}, Phone: ${formData.phone.trim()})`
        : `${formData.address_line1.trim()}, ${formData.city.trim()}, Cambodia (Recipient: ${formData.name.trim()}, Phone: ${formData.phone.trim()})`;

      const payload = {
        items: items.map((item) => ({
          product_id: item.bundle_id ? null : (item.product_id || item.id),
          bundle_id: item.bundle_id || null,
          qty: Math.max(1, Number(item.qty) || 1),
        })),
        shipping_address: fullAddressString,
        shipping_zone_code: options.zone,
        recipient_name: formData.name.trim(),
        recipient_phone: formData.phone.trim(),
        province: isNoDelivery ? null : formData.city.trim(),
        currency,
        payment_type: paymentType,
        order_notes: formData.notes ? formData.notes.trim() : null,
        coupon_code: appliedCouponCode || null,
        referral_code: options.referral,
        redeem_points: options.points,
        idempotency_key: idempotencyKeyRef.current,
      };

      if (!isAuthenticated) {
        payload.guest_name = formData.name.trim();
        payload.guest_email = formData.email.trim();
        payload.guest_phone = formData.phone.trim();
      }

      const res = await orderService.checkout(payload, idempotencyKeyRef.current);
      const createdOrder = res?.order || res?.data;

      if (!createdOrder?.id || !createdOrder.invoice_number || !String(createdOrder.final_total ?? '').trim() ||
          !Number.isFinite(Number(createdOrder.final_total)) || Number(createdOrder.final_total) < 0) {
        throw new Error('Could not retrieve created order details from server.');
      }

      if (
        paymentType === 'cash' ||
        createdOrder.payment_status === 'paid' ||
        noPaymentRequired(createdOrder)
      ) {
        finishCheckout(createdOrder, res.payment);
        return;
      }

      if (paymentType === 'qr') {
        setActivePaymentType('qr');
        setActiveBakongPaymentId(null);
        bakongPaymentService.savePendingSession({
          order: createdOrder,
          paymentId: null,
          invoiceNumber: createdOrder.invoice_number,
          paymentType: 'qr',
        });

        setActivePaymentOrder(createdOrder);
        return;
      }

      setActivePaymentType('card');
      setActivePaymentOrder(createdOrder);
    } catch (err) {
      const message =
        err.response?.data?.message || err.userMessage || 'Could not complete your order. Please check stock and try again.';
      showToast(message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseBakongModal = () => {
    bakongPaymentService.clearPendingSession();
    setActivePaymentOrder(null);
    setActiveBakongPaymentId(null);
    // Reset idempotency key so user can place a new checkout or pay again cleanly
    idempotencyKeyRef.current = `IDEMP-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  };

  const handleVerifyCardPayment = async () => {
    if (!activePaymentOrder) return;
    setIsVerifyingPayment(true);

    try {
      const transactionRef = `CARD-GATEWAY-${Date.now()}`;

      const verifyRes = await orderService.verifyPayment(
        activePaymentOrder.id || activePaymentOrder.invoice_number,
        'card',
        transactionRef
      );

      if (!verifyRes?.success || verifyRes.order?.payment_status !== 'paid') {
        showToast(verifyRes?.message || 'Payment has not been confirmed yet.', 'warning');
        return;
      }
      finishCheckout({ ...activePaymentOrder, ...verifyRes.order }, verifyRes.payment);
    } catch (err) {
      const msg = err.response?.data?.message || 'Payment verification failed. Please try again.';
      showToast(msg, 'error');
    } finally {
      setIsVerifyingPayment(false);
    }
  };

  return (
    <div className="garden-page min-h-screen py-8 sm:py-12">
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Shopping Bag', link: '/cart' },
            { label: 'Checkout' },
          ]}
        />

        {/* Clean Page Header */}
        <header className="mb-7 ui-enter">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-pine tracking-tight">
            Checkout &amp; Order Settlement
          </h1>
          <p className="text-xs sm:text-sm text-body mt-1">
            Review your items, enter delivery details, and complete payment on one simple page.
          </p>
        </header>

        <form noValidate onSubmit={handleSubmitOrder}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* ─── LEFT COLUMN: SIMPLE 3-STEP DELIVERY & PAYMENT ─── */}
            <div className="lg:col-span-7 space-y-5">
              {/* STEP 1: CONTACT & DELIVERY ADDRESS */}
              <section className="botanical-panel rounded-2xl bg-white border border-line p-5 sm:p-7 shadow-2xs ui-enter-1">
                <div className="flex items-center gap-3 mb-5">
                  <span className="w-7 h-7 rounded-full bg-mint text-forest text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-semibold text-pine">
                      {isNoDelivery ? 'Contact & Pickup Details' : 'Contact & Delivery Address'}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <Input
                    label={t('checkout.recipient_name') || 'Full Name'}
                    name="name"
                    required
                    placeholder="e.g. Sokha Chan"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    error={errors.name}
                  />

                  <Input
                    label={t('checkout.phone_courier') || 'Phone Number'}
                    name="phone"
                    required
                    placeholder="+855 12 345 678"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    error={errors.phone}
                  />
                </div>

                <div className="mb-5">
                  <Input
                    label={t('checkout.email_receipt') || 'Email for Receipt'}
                    name="email"
                    type="email"
                    required={!isAuthenticated}
                    placeholder="name@example.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    error={errors.email}
                  />
                </div>

                {/* Saved addresses picker (hidden when No Delivery / Self-Pickup is selected) */}
                {!isNoDelivery && savedAddresses.length > 0 && (
                  <div className="mb-4 space-y-2">
                    <span className="block text-xs font-semibold text-pine">
                      {t('checkout.saved_addresses') || 'Saved Addresses'}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {savedAddresses.map((addr) => {
                        const isSelected = selectedAddressId === addr.id;
                        return (
                          <button
                            key={addr.id}
                            type="button"
                            onClick={() => handleAddressSelect(addr.id)}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-mint/70 border-forest ring-1 ring-forest/20'
                                : 'bg-cream border-line hover:border-forest/50'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-pine">
                              <MapPin size={13} className="text-forest shrink-0" />
                              <span className="truncate">{addr.recipient_name}</span>
                            </div>
                            <p className="text-[11px] text-body mt-1 line-clamp-1">
                              {addr.address_line1}, {addr.city}
                            </p>
                          </button>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() => handleAddressSelect('new')}
                        className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 text-xs font-medium ${
                          selectedAddressId === 'new'
                            ? 'bg-mint/70 border-forest text-pine'
                            : 'bg-white border-dashed border-[#DAD6CC] text-body hover:border-forest'
                        }`}
                      >
                        <Plus size={14} className="text-forest" />
                        <span>{t('checkout.new_address') || 'Use a different address'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {!isNoDelivery && (selectedAddressId === 'new' || savedAddresses.length === 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <div className="sm:col-span-2">
                      <Input
                        label={t('checkout.address_line') || 'Street / House No.'}
                        name="address_line1"
                        required
                        placeholder="e.g. St. 214, BKK1"
                        value={formData.address_line1}
                        onChange={(e) => handleInputChange('address_line1', e.target.value)}
                        error={errors.address_line1}
                      />
                    </div>
                    <div>
                      <Input
                        label={t('checkout.city_province') || 'City / Province'}
                        name="city"
                        required
                        value={formData.city}
                        onChange={(e) => handleInputChange('city', e.target.value)}
                        error={errors.city}
                      />
                    </div>
                  </div>
                )}

                {isNoDelivery && (
                  <div className="mb-4 p-3.5 rounded-xl bg-mint/70 border border-forest/30 flex items-start gap-3">
                    <Store size={18} className="text-forest shrink-0 mt-0.5" />
                    <div className="text-xs text-pine">
                      <div className="font-semibold">Self-Pickup at Boutique (No Delivery)</div>
                      <p className="text-[11px] text-body mt-0.5">
                        Street address is not required. Collect your order directly at our Phnom Penh dispensary with zero delivery fee.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="checkout-notes" className="block text-xs font-semibold text-pine mb-1.5">
                    {t('checkout.order_notes') || 'Delivery Note (Optional)'}
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    placeholder="e.g. Call when outside or leave at lobby desk"
                    value={formData.notes}
                    onChange={(e) => handleInputChange('notes', e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-line text-xs sm:text-sm text-pine placeholder-muted focus:outline-none focus:border-forest transition-colors"
                  />
                </div>
              </section>

              {/* STEP 2: DELIVERY METHOD (WITH NO-DELIVERY OPTION & CLEAN DROPDOWN) */}
              <section className="botanical-panel rounded-2xl bg-white border border-line p-5 sm:p-7 shadow-2xs ui-enter-2 relative z-20">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-mint text-forest text-xs font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <h2 className="font-serif text-base sm:text-lg font-semibold text-pine">
                      Delivery Method
                    </h2>
                  </div>

                  {/* Quick Can Use / Can't Use Delivery Toggle */}
                  <div className="inline-flex rounded-full bg-cream border border-line p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        if (isNoDelivery) {
                          setSelectedZoneCode(availableZones[0]?.code || 'phnom_penh');
                        }
                      }}
                      className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        !isNoDelivery
                          ? 'bg-pine text-white shadow-2xs'
                          : 'text-body hover:text-pine'
                      }`}
                    >
                      Delivery
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedZoneCode('no_delivery')}
                      className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        isNoDelivery
                          ? 'bg-forest text-white shadow-2xs'
                          : 'text-body hover:text-pine'
                      }`}
                    >
                      No Delivery
                    </button>
                  </div>
                </div>

                <SelectDropdown
                  id="checkout-delivery-select"
                  options={deliveryOptions}
                  value={selectedZoneCode}
                  onChange={setSelectedZoneCode}
                  placeholder="Choose delivery method"
                />
              </section>

              {/* STEP 3: PAYMENT METHOD */}
              <section className="botanical-panel rounded-2xl bg-white border border-line p-5 sm:p-7 shadow-2xs ui-enter-3 relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <span className="w-7 h-7 rounded-full bg-mint text-forest text-xs font-bold flex items-center justify-center shrink-0">
                    3
                  </span>
                  <h2 className="font-serif text-base sm:text-lg font-semibold text-pine">
                    Payment Method
                  </h2>
                </div>

                {noPayment ? (
                  <p className="text-sm text-forest">{t('order_success.no_payment')}</p>
                ) : (
                  <SelectDropdown
                    id="checkout-payment-select"
                    options={paymentOptions}
                    value={paymentType}
                    onChange={setPaymentType}
                    placeholder="Choose payment method"
                  />
                )}

                {/* Clean Expandable Card Details */}
                {!noPayment && paymentType === 'card' && (
                  <div className="mt-3 p-4 sm:p-5 rounded-xl bg-cream border border-line space-y-3 ui-enter">
                    <div className="flex items-center gap-1.5 text-[11px] text-body">
                      <Lock size={12} className="text-[#388E3C]" />
                      <span>Encrypted payment. Raw card details are never stored.</span>
                    </div>

                    <Input
                      label="Name on Card"
                      placeholder="SOKHA CHAN"
                      value={cardData.cardholderName}
                      onChange={(e) => setCardData((prev) => ({ ...prev, cardholderName: e.target.value.toUpperCase() }))}
                      error={errors.cardholderName}
                    />

                    <Input
                      label="Card Number"
                      placeholder="4111 •••• •••• 1111"
                      maxLength={19}
                      value={cardData.cardNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                        setCardData((prev) => ({ ...prev, cardNumber: val }));
                      }}
                      error={errors.cardNumber}
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        label="Expiry (MM/YY)"
                        placeholder="MM/YY"
                        maxLength={5}
                        value={cardData.expiryDate}
                        onChange={(e) => setCardData((prev) => ({ ...prev, expiryDate: e.target.value }))}
                        error={errors.expiryDate}
                      />
                      <Input
                        label="CVV"
                        placeholder="•••"
                        maxLength={4}
                        type="password"
                        value={cardData.cvv}
                        onChange={(e) => setCardData((prev) => ({ ...prev, cvv: e.target.value.replace(/\D/g, '') }))}
                        error={errors.cvv}
                      />
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* ─── RIGHT COLUMN: VISIBLE PRODUCTS & ONE-PAGE SETTLEMENT ─── */}
            <aside className="lg:col-span-5 w-full">
              <div className="botanical-panel rounded-2xl bg-white border border-line p-5 sm:p-6 shadow-xs lg:sticky lg:top-24 ui-enter-2">
                <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-line">
                  <div className="flex items-center gap-2">
                    <ShoppingBag size={18} className="text-forest" />
                    <h2 className="font-serif text-lg font-semibold text-pine">
                      Your Order ({totalUnits} {totalUnits === 1 ? 'item' : 'items'})
                    </h2>
                  </div>
                  <Link
                    to="/shop"
                    className="text-xs font-medium text-forest hover:text-pine transition-colors no-underline"
                  >
                    + Add more
                  </Link>
                </div>

                {/* Visible Product Cards List (Always shown clearly on payment page) */}
                <div className="space-y-3.5 max-h-[360px] overflow-y-auto pr-1 mb-5">
                  {items.map((item) => {
                    const product = item.product || {};
                    const isBundle = Boolean(item.bundle_id || item.is_bundle);
                    const itemId = isBundle ? item.bundle_id : (item.product_id || product.id);
                    const unitPrice = Number(product.final_price ?? product.sale_price ?? product.price ?? 0);
                    const imgSrc = resolveImageUrl(product.image_url || product.image || product.thumbnail);

                    return (
                      <div
                        key={isBundle ? `b_${itemId}` : `p_${itemId}`}
                        className="flex items-center gap-3.5 p-2.5 rounded-xl bg-cream/80 border border-line/80"
                      >
                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-line shrink-0">
                          <img
                            src={imgSrc}
                            alt={product.name || 'Skincare product'}
                            className="w-full h-full object-cover"
                            onError={(e) => handleImageError(e, DEFAULT_FALLBACK_IMAGE)}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-[13px] font-semibold text-pine truncate">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-muted mt-0.5">
                            {format(unitPrice)} each
                          </p>

                          <div className="flex items-center gap-2 mt-2">
                            <div className="inline-flex items-center rounded-full bg-white border border-line">
                              <button
                                type="button"
                                onClick={() => updateQty(itemId, item.qty - 1, isBundle)}
                                className="w-6 h-6 flex items-center justify-center text-body hover:text-pine cursor-pointer"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={11} />
                              </button>
                              <span className="px-2 text-xs font-semibold text-pine">{item.qty}</span>
                              <button
                                type="button"
                                onClick={() => updateQty(itemId, item.qty + 1, isBundle)}
                                className="w-6 h-6 flex items-center justify-center text-body hover:text-pine cursor-pointer"
                                aria-label="Increase quantity"
                              >
                                <Plus size={11} />
                              </button>
                            </div>

                            {items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removeFromCart(itemId, isBundle)}
                                className="p-1 text-muted hover:text-[#C55A48] transition-colors cursor-pointer"
                                aria-label="Remove item"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="text-xs sm:text-sm font-semibold text-pine shrink-0">
                          {format(unitPrice * item.qty)}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Collapsible Promo / Referral / Loyalty Perks */}
                <div className="border-t border-b border-line py-3 mb-4">
                  <button
                    type="button"
                    onClick={() => setShowPerks((prev) => !prev)}
                    className="w-full flex items-center justify-between text-xs font-medium text-body hover:text-pine cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Tag size={13} className="text-forest" />
                      <span>Promo code, referral, or loyalty points</span>
                    </span>
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-200 ${showPerks ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {showPerks && (
                    <div className="mt-3 space-y-2.5">
                      {appliedCoupon ? (
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-mint border border-forest/25 text-xs">
                          <span className="font-semibold text-forest inline-flex items-center gap-1.5">
                            <Tag size={12} />
                            {appliedCoupon.code || appliedCouponCode} applied
                          </span>
                          <button
                            type="button"
                            onClick={removeCoupon}
                            className="text-body hover:text-pine cursor-pointer"
                            aria-label="Remove promo code"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Promo code (e.g. WELCOME10)"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                            className="flex-1 px-3 py-2 rounded-xl bg-cream border border-line text-xs text-pine uppercase focus:outline-none focus:border-forest"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCouponCheckout}
                            disabled={isApplyingCoupon || !couponInput.trim()}
                            className="px-4 py-2 rounded-xl bg-pine hover:bg-[#334135] text-white text-xs font-semibold cursor-pointer disabled:opacity-40 transition-colors"
                          >
                            {isApplyingCoupon ? '...' : 'Apply'}
                          </button>
                        </div>
                      )}

                      <input
                        type="text"
                        placeholder="Referral code (optional)"
                        value={referralCodeInput}
                        onChange={(e) => setReferralCodeInput(e.target.value.toUpperCase())}
                        className="w-full px-3 py-2 rounded-xl bg-cream border border-line text-xs text-pine uppercase focus:outline-none focus:border-forest"
                      />

                      {isAuthenticated && (
                        <input
                          type="number"
                          placeholder="Redeem loyalty points (e.g. 100)"
                          value={redeemPointsInput}
                          onChange={(e) => setRedeemPointsInput(e.target.value)}
                          min="0"
                          step="100"
                          className="w-full px-3 py-2 rounded-xl bg-cream border border-line text-xs text-pine focus:outline-none focus:border-forest"
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* Clear Financial Summary */}
                <div className="space-y-2 text-xs sm:text-sm mb-5">
                  <div className="flex justify-between text-body">
                    <span>{t('common.subtotal') || 'Subtotal'}</span>
                    <span className="font-semibold text-pine">{format(subtotal)}</span>
                  </div>

                  {promoDiscount > 0 && (
                    <div className="flex justify-between text-[#2E7D32]">
                      <span>{t('cart.savings_promo') || 'Promotion Discount'}</span>
                      <span>-{format(promoDiscount)}</span>
                    </div>
                  )}

                  {memberDiscount > 0 && (
                    <div className="flex justify-between text-[#2E7D32]">
                      <span>{t('cart.savings_member') || 'Member Discount'}</span>
                      <span>-{format(memberDiscount)}</span>
                    </div>
                  )}

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#2E7D32]">
                      <span>{t('cart.savings_coupon') || 'Promo Code'}</span>
                      <span>-{format(couponDiscount)}</span>
                    </div>
                  )}

                  {quoteReady && Number(serverQuote.referral_discount) > 0 && (
                    <div className="flex justify-between text-[#2E7D32]">
                      <span>Referral discount</span>
                      <span>-{format(serverQuote.referral_discount)}</span>
                    </div>
                  )}
                  {quoteReady && Number(serverQuote.loyalty_points_discount) > 0 && (
                    <div className="flex justify-between text-[#2E7D32]">
                      <span>Loyalty points</span>
                      <span>-{format(serverQuote.loyalty_points_discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-body">
                    <span>{t('cart.tax_estimated', { percent: taxPercent }) || `Tax (${taxPercent}%)`}</span>
                    <span>{format(tax)}</span>
                  </div>

                  <div className="flex justify-between text-body">
                    <span>{isNoDelivery ? 'No Delivery (Self-Pickup)' : (t('cart.delivery_fee') || 'Delivery Fee')}</span>
                    <span className={effectiveShippingFee === 0 ? 'font-semibold text-[#2E7D32]' : 'font-semibold text-pine'}>
                      {!quoteReady ? '…' : effectiveShippingFee === 0 ? (t('cart.complimentary') || 'Free') : format(effectiveShippingFee)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center pt-3 mt-2 border-t border-dashed border-[#DAD6CC] text-base sm:text-lg font-bold text-pine">
                    <span>{t('common.total') || 'Total'}</span>
                    <span aria-live="polite">{quoteReady ? format(effectiveTotal) : '…'}</span>
                  </div>
                </div>

                {/* Single Primary Checkout Action */}
                {quoteFailed && (
                  <div role="alert" className="mb-3 text-sm text-[#a13d32]">
                    {quoteError}{' '}
                    <button type="button" className="underline font-semibold" onClick={refreshQuote}>Retry</button>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={!quoteReady || isSubmitting || hasOutOfStockItems || Boolean(activePaymentOrder)}
                  className="w-full py-3.5 px-6 rounded-full bg-pine hover:bg-[#334135] text-white text-xs sm:text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-200 cursor-pointer disabled:opacity-50"
                >
                  <Lock size={15} />
                  <span>
                    {isSubmitting ? t('checkout.processing')
                      : quoteFailed ? 'Check order details'
                      : quoteReady ? `${actionLabel} (${format(effectiveTotal)})`
                      : t('common.loading')}
                  </span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted mt-3">
                  <ShieldCheck size={13} className="text-forest" />
                  <span>Secure checkout with instant stock reservation</span>
                </div>
              </div>
            </aside>
          </div>
        </form>

        {/* ─── BAKONG KHQR LIVE PAYMENT MODAL ─── */}
        {hasReceipt && <OrderReceiptDialog onClose={() => navigate('/shop', { replace: true })} />}
        {!hasReceipt && activePaymentOrder && activePaymentType === 'qr' && (
          <BakongKhqrModal
            order={activePaymentOrder}
            key={activePaymentOrder.id}
            initialPaymentId={activeBakongPaymentId}
            onSuccess={finishCheckout}
            onClose={handleCloseBakongModal}
            onLeave={() => navigate(isAuthenticated ? `/account/orders/${activePaymentOrder.id}` : '/shop', { replace: true })}
          />
        )}

        {/* ─── CARD PAYMENT SETTLEMENT MODAL ─── */}
        {!hasReceipt && activePaymentOrder && activePaymentType === 'card' && (
          <BotanicalDialog label="Card settlement">
            <div className="botanical-panel w-full max-w-md p-6 sm:p-8 bg-white rounded-3xl border border-line shadow-2xl text-center animate-[modalPop_0.22s_ease-out]">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-left">
                      <span className="text-[11px] uppercase tracking-wider text-muted font-medium block">
                        Invoice #{activePaymentOrder.invoice_number}
                      </span>
                      <h3 className="font-serif text-xl font-semibold text-pine">
                        Card Settlement
                      </h3>
                    </div>
                  </div>

                  <div className="my-5 p-5 rounded-2xl bg-cream border border-line">
                    <CreditCard size={30} className="text-forest mx-auto mb-2" />
                    <div className="text-sm font-semibold text-pine">
                      {cardData.cardholderName || 'CARDHOLDER'}
                    </div>
                    <div className="text-xl font-bold text-pine mt-2">
                      {format(activePaymentOrder.final_total || effectiveTotal)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleVerifyCardPayment}
                    disabled={isVerifyingPayment}
                    className="w-full py-3.5 px-6 rounded-full bg-pine hover:bg-[#334135] text-white text-xs sm:text-sm font-semibold tracking-wide flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 mb-2.5"
                  >
                    <ShieldCheck size={16} />
                    <span>{isVerifyingPayment ? 'Verifying Payment...' : 'Confirm Payment'}</span>
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
                    <Lock size={11} />
                    <span>Secured verification via ÉLIXIR BOTANIQUE</span>
                  </div>
            </div>
          </BotanicalDialog>
        )}
      </div>
    </div>
  );
}
