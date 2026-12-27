import { CheckCircle2, Package, Truck } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { formatOrderStatus } from '../../utils/formatters';
import { orderStep } from '../../utils/orderProgress';
import './OrderProgress.css';

const icons = [CheckCircle2, Package, Truck, CheckCircle2];
const stages = ['pending', 'processing', 'shipped', 'delivered'];

export default function OrderProgress({ order, compact = false }) {
  const { t, language } = useTranslation();
  const current = orderStep(order);
  if (!current) {
    return <span className="badge badge-subtle">{formatOrderStatus(order.status).label}</span>;
  }

  return (
    <ol className={compact ? 'order-progress is-compact' : 'order-progress'}
        aria-label={t('order_tracking.order_timeline')} aria-live="polite">
      {stages.map((stage, index) => {
        const number = index + 1;
        const Icon = icons[index];
        const date = order.fulfillment?.steps?.[index]?.reached_at;
        const time = date && new Date(date).toLocaleString(language, {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        });
        return (
          <li key={stage} className={number <= current ? 'is-reached' : ''}
              aria-current={number === current ? 'step' : undefined} title={time || undefined}>
            <span className="order-marker"><Icon size={16} aria-hidden="true" /></span>
            <span>{t('order_tracking.status_' + stage)}</span>
            {!compact && (
              <small>{time ? <time dateTime={date}>{time}</time> : t('order_tracking.hint_' + stage)}</small>
            )}
          </li>
        );
      })}
    </ol>
  );
}
