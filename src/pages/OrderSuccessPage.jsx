import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, Banknote, CalendarDays, ChevronRight, Clock, CreditCard, Eye, FileText,
  Mail, MapPin, Package, Printer, QrCode, ShoppingBag, ShoppingCart, Star, Store, WalletCards, X,
} from 'lucide-react';
import { useTranslation } from '../i18n/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { formatDate, formatPrice } from '../utils/formatters';
import { resolveImageUrl } from '../utils/imageUrl';
import { isPaid, noPaymentRequired } from '../utils/paymentReceipt';
import PaymentConfirmation from '../components/checkout/PaymentConfirmation';
import OrderProgress from '../components/orders/OrderProgress';
import './OrderSuccessPage.css';

function ReceiptItem({ item, money }) {
  const { t } = useTranslation();
  const image = item.product_image || item.product?.image_url;
  const qty = item.qty ?? item.quantity ?? 1;
  const amount = item.subtotal ?? item.total ?? (item.price ?? item.unit_price) * qty;
  return (
    <li className="flex items-center gap-3 py-3">
      <div className="relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-white text-primary">
        <Package size={20} strokeWidth={1.5} aria-hidden="true" />
        {image && (
          <img src={resolveImageUrl(image)} alt="" onError={e => { e.currentTarget.hidden = true; }}
               className="absolute inset-0 size-full bg-white object-contain" />
        )}
      </div>
      <div className="flex-1">
        <div className="font-medium">{item.product_name || item.product?.name || t('common.item')}</div>
        <div className="mt-0.5 text-xs text-secondary">{t('common.quantity')} &times; {qty}</div>
      </div>
      <span className="font-medium tabular-nums">{money(amount)}</span>
    </li>
  );
}

function ReceiptSummary({ order, paid, pickup, money }) {
  const { t } = useTranslation();
  const items = order.items ?? order.details ?? [];
  const total = order.final_total ?? order.total;
  return (
    <section className="receipt-summary">
      <h2 className="text-lg font-semibold">{t('account.order_summary')}</h2>

      {items.length > 0 && (
        <ul className="mt-3 divide-y divide-border">
          {items.map((item, index) => (
            <ReceiptItem key={item.id ?? index} item={item} money={money} />
          ))}
        </ul>
      )}

      <dl className="receipt-totals">
        {order.subtotal != null && <div><dt>{t('common.subtotal')}</dt><dd>{money(order.subtotal)}</dd></div>}
        {Number(order.discount) > 0 && (
          <div className="text-[#396243]"><dt>{t('common.discount')}</dt><dd>−{money(order.discount)}</dd></div>
        )}
        {Number(order.tax) > 0 && <div><dt>{t('order_success.tax')}</dt><dd>{money(order.tax)}</dd></div>}
        {order.shipping_fee != null && (
          <div>
            <dt>{pickup ? t('order_success.pickup') : t('cart.delivery_fee')}</dt>
            <dd>{Number(order.shipping_fee) === 0 ? t('common.free') : money(order.shipping_fee)}</dd>
          </div>
        )}
        {total != null && (
          <div className="receipt-total">
            <dt>{paid ? t('order_success.total_paid') : t('common.total')}</dt>
            <dd>{order.formatted_final_total || money(total)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

export function OrderReceiptDialog({ onClose }) {
  const dialog = useRef(null);
  const { t } = useTranslation();

  useEffect(() => {
    const modal = dialog.current;
    const overflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      modal.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return createPortal(
    <dialog className="receipt-dialog" ref={dialog} aria-labelledby="receipt-title"
            onCancel={event => { event.preventDefault(); onClose(); }}>
      <button className="receipt-close" type="button" aria-label={t('khqr.close')} onClick={onClose}>
        <X size={19} aria-hidden="true" />
      </button>
      <OrderSuccessPage />
    </dialog>,
    document.body
  );
}

export default function OrderSuccessPage() {
  const { state } = useLocation();
  const [expanded, setExpanded] = useState(false);
  const details = useRef(null);
  const { t, language } = useTranslation();
  const { currency, exchangeRate } = useCurrency();
  const { order, payment } = state || {};
  const invoice = order?.invoice_number || state?.invoiceNumber;

  useEffect(() => {
    if (expanded) {
      details.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'nearest',
      });
    }
  }, [expanded]);

  if (!order && !invoice) {
    return (
      <div className="mx-auto max-w-md px-5 py-20 text-center">
        <Package size={44} className="mx-auto mb-4 text-primary" aria-hidden="true" />
        <h1 className="text-2xl">{t('order_success.no_order_title')}</h1>
        <p className="my-5 text-secondary">{t('order_success.no_order_desc')}</p>
        <Link to="/track" className="btn btn-secondary">{t('announcement.track_order')}</Link>
      </div>
    );
  }

  const paid = isPaid(order, payment);
  const noPayment = noPaymentRequired(order);
  const money = amount => formatPrice(amount, order?.currency || currency, Number(order?.exchange_rate) || exchangeRate);
  const date = payment?.paid_at || order?.created_at || order?.sale_date;
  const address = order?.shipping_address;
  const pickup = order?.is_pickup ?? (order?.shipping_zone_name === 'No Delivery (Self-Pickup)');
  // Previous checkouts include the recipient and phone in the address line.
  const line = typeof address === 'string' ? address : [address?.address_line1, address?.city].filter(Boolean).join(', ');
  const contact = line.match(/\s*\(Recipient:\s*(.*),\s*Phone:\s*(.*?)\)$/i);
  const name = contact?.[1] || address?.recipient_name || order?.customer_name;
  const phone = contact?.[2] || address?.phone;
  const destination = contact ? line.slice(0, contact.index) : line;
  const type = noPayment ? null : order?.payment_type;
  const method = {
    qr: 'Bakong KHQR',
    card: t('order_success.card'),
    cash: pickup ? t('order_success.pay_at_pickup') : t('checkout.cod_payment'),
  }[type] || type?.toUpperCase();
  const PaymentIcon = type === 'qr' ? QrCode : type === 'cash' ? Banknote : CreditCard;
  const DestinationIcon = pickup ? Store : MapPin;
  const reference = payment?.transaction_reference || payment?.transaction_hash;

  const amount = order?.final_total ?? order?.total;
  const total = order?.formatted_final_total || (amount != null ? money(amount) : null);
  const points = Number(order?.loyalty_points_earned);
  const title = t(paid ? 'order_success.payment_success' : 'order_success.title');
  const totalLabel = t(paid ? 'order_success.total_paid' : 'common.total');
  const dateText = date && formatDate(date, true, language);
  const emailBody = [title, invoice, dateText, method, total && `${totalLabel} ${total}`].filter(Boolean).join('\n');
  const emailHref = `mailto:?subject=${encodeURIComponent('Élixir Botanique · ' + invoice)}&body=${encodeURIComponent(emailBody)}`;
  const showDetails = !paid || expanded;

  return (
    <div className="receipt-page">
      <div className="receipt-brand">
        <svg viewBox="0 0 58 60" aria-hidden="true" fill="currentColor">
          <path d="M25 29C1 29 4 13 0 9c9 4 23 3 25 20M28 27C24 12 38 6 49 0c-1 18-8 22-21 27M30 49c2-15 13-24 28-26-3 16-11 26-28 26"/>
          <path d="M29 60C28 38 23 26 11 19M25 39Q27 22 40 12M28 54Q30 44 47 33" stroke="currentColor" strokeWidth="2" fill="none"/>
          <path d="M24 29 12 18m16 9 13-16M30 49l18-16" stroke="white" opacity=".65"/>
        </svg>
        <div>ÉLIXIR BOTANIQUE<small>Natural beauty • Better you</small></div>
      </div>
      <article className="order-receipt">
        <PaymentConfirmation title={title}>
          {t(noPayment ? 'order_success.no_payment' : paid ? 'order_success.subtitle' : 'order_success.placed')}
        </PaymentConfirmation>

        <dl className="receipt-facts">
          {invoice && (
            <div>
              <dt><FileText aria-hidden="true" />{t('order_success.order_number')}</dt>
              <dd>{invoice}</dd>
            </div>
          )}
          {dateText && (
            <div>
              <dt><CalendarDays aria-hidden="true" />{t(payment?.paid_at ? 'order_success.paid_at' : 'order_success.date')}</dt>
              <dd><time dateTime={date}>{dateText}</time></dd>
            </div>
          )}
          {method && (
            <div>
              <dt><PaymentIcon aria-hidden="true" />{t('order_success.payment_method_label')}</dt>
              <dd><WalletCards aria-hidden="true" /> {method}</dd>
            </div>
          )}
          {!paid && !noPayment && order && (
            <div><dt><Clock aria-hidden="true" />{t('order_success.payment_status')}</dt><dd>{t('order_success.pending')}</dd></div>
          )}
          {total && (
            <div className="receipt-amount">
              <dt><b aria-hidden="true">{(order?.currency || currency) === 'KHR' ? '៛' : '$'}</b>{totalLabel}</dt>
              <dd>{total}</dd>
            </div>
          )}
        </dl>

        <div className="receipt-actions">
          {paid && order && (
            <button type="button" className="receipt-view" aria-expanded={expanded}
                    aria-controls="order-details" onClick={() => setExpanded(open => !open)}>
              <Eye aria-hidden="true" />
              {t(expanded ? 'order_success.hide_order' : 'order_success.view_order')}
              <ChevronRight className="receipt-chevron" aria-hidden="true" />
            </button>
          )}
          <button type="button" onClick={() => window.print()}>
            <Printer size={19} aria-hidden="true" /> {t('order_success.print_receipt')}
          </button>
          {invoice && (
            <a href={emailHref} title={t('order_success.email_hint')}>
              <Mail size={19} aria-hidden="true" /> {t('order_success.email_receipt')}
            </a>
          )}
        </div>

        {paid && points > 0 && (
          <div className="receipt-reward">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            {t(points === 1 && language === 'en' ? 'order_success.earned_one' : 'order_success.earned', { count: points })}
          </div>
        )}

        {order && (
          <div id="order-details" ref={details} className={showDetails ? 'receipt-body' : 'receipt-body is-collapsed'}>
            <ReceiptSummary order={order} paid={paid} pickup={pickup} money={money} />
            {reference && (
              <div className="receipt-info">
                <PaymentIcon size={18} aria-hidden="true" />
                <div><h3>{t('order_success.payment_ref')}</h3><p>{reference}</p></div>
              </div>
            )}
            {(pickup || name || phone || destination || order.tracking_number) && (
              <div className="receipt-info">
                <DestinationIcon size={18} aria-hidden="true" />
                <div>
                  <h3>{t(pickup ? 'order_success.pickup' : 'order_success.destination')}</h3>
                  <p>{[name, phone].filter(Boolean).join(' · ')}</p>
                  {destination && !pickup && <p>{destination}</p>}
                  {order.tracking_number && <p>{t('order_success.tracking_ref')} · {order.tracking_number}</p>}
                </div>
              </div>
            )}
            <div className="receipt-progress"><OrderProgress order={order} compact /></div>
          </div>
        )}

        <nav className="receipt-links">
          {invoice && (
            <Link to={`/track?query=${encodeURIComponent(invoice)}`}>
              <ShoppingCart aria-hidden="true" /> {t('announcement.track_order')}
            </Link>
          )}
          <Link to="/shop"><ShoppingBag aria-hidden="true" /> {t('common.continue_shopping')} <ArrowRight aria-hidden="true" /></Link>
        </nav>
      </article>
    </div>
  );
}
