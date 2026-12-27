import { Check, Sparkle } from 'lucide-react';
import './PaymentConfirmation.css';

export default function PaymentConfirmation({ title, children }) {
  return (
    <div className="confirmation-banner" role="status">
      <div className="confirmation-mark" aria-hidden="true">
        <Check strokeWidth={3.8} />
        <Sparkle className="confirmation-star" fill="currentColor" />
        <Sparkle className="confirmation-star" fill="currentColor" />
        <Sparkle className="confirmation-star" fill="currentColor" />
        <Sparkle className="confirmation-star" fill="currentColor" />
      </div>
      <h1 id="receipt-title">{title}</h1>
      <p>{children}</p>
    </div>
  );
}
