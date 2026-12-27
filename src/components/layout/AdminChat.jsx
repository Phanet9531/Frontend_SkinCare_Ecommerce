import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, ChevronRight, Mail, Phone, QrCode, Send, X } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import storeService from '../../services/storeService';
import { adminChatUrl, adminTelegram } from '../../utils/support';
import './AdminChat.css';

const welcomeKey = 'elixir.support.welcomeSeen';
const TelegramQR = lazy(() => import('./TelegramQR'));

function SupportIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="support-symbol">
      <path d="M7 23v-2a17 17 0 0 1 34 0v5c0 8-3.5 12-9 14" fill="none"
        stroke="white" strokeWidth="2.8" strokeLinecap="round" />
      <g fill="white">
        <rect x="3" y="19" width="7" height="12" rx="3.5" />
        <rect x="38" y="19" width="7" height="12" rx="3.5" />
        <circle cx="31" cy="40" r="2" />
      </g>
      <path fill="white" fillRule="evenodd"
        d="M21 15h6a10 10 0 0 1 10 10v1a10 10 0 0 1-10 10h-4l-8 5q-1.4.6-1-1l1.6-6A10 10 0 0 1 11 26v-1a10 10 0 0 1 10-10Z
           M16 25.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0" />
    </svg>
  );
}

function SupportPanel({ onClose }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ['support-contact'],
    queryFn: () => storeService.getSettings(),
    initialData: () => storeService.getInitialSettings() || undefined,
    retry: false,
  });
  const phone = data?.data?.business_phone || '+855 23 888 999';
  const email = data?.data?.business_email || 'care@elixir-botanique.com';

  return (
    <section className="support-panel" id="support-panel" aria-labelledby="support-heading">
      <div className="support-heading">
        <SupportIcon />
        <div>
          <h2 id="support-heading">{t('support.title')}</h2>
          <span>{t('support.subtitle')}</span>
        </div>
        <button type="button" aria-label={t('common.close')} onClick={onClose}><X size={19} /></button>
      </div>
      <div className="support-content">
        <p>{t('support.welcome')}</p>
        <a href={adminChatUrl} className="support-send" target="_blank" rel="noopener noreferrer">
          <Send size={19} />
          <span>{t('support.telegram')}<small>@{adminTelegram}</small></span>
          <ArrowUpRight size={18} />
        </a>
        <div className="support-links">
          <a href={'tel:' + phone.replace(/[^+0-9]/g, '')}><Phone size={16} />{t('support.call')}</a>
          <a href={'mailto:' + email}><Mail size={16} />{t('support.email')}</a>
        </div>
        <details className="support-qr">
          <summary><QrCode size={17} />{t('support.scan')}</summary>
          <Suspense fallback={<div className="skeleton h-44" />}>
            <TelegramQR />
          </Suspense>
        </details>
      </div>
    </section>
  );
}

export default function AdminChat() {
  const { t } = useTranslation();
  const widget = useRef(null);
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(() => {
    try { return !localStorage.getItem(welcomeKey); } catch { return true; }
  });

  function dismiss() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (!open) return;
    const outside = event => {
      if (!widget.current?.contains(event.target)) setOpen(false);
    };
    const escape = event => {
      if (event.key === 'Escape') dismiss();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  function toggle() {
    setOpen(!open);
    if (unread) {
      setUnread(false);
      try { localStorage.setItem(welcomeKey, '1'); } catch { /* Storage is optional. */ }
    }
  }

  return (
    <div className="support-widget" ref={widget}>
      <button type="button" ref={trigger} className="support-trigger" aria-expanded={open}
        aria-controls={open ? 'support-panel' : undefined} aria-label={t('support.title')} onClick={toggle}>
        <span className="support-orb" aria-hidden="true">
          {open ? <X size={25} /> : <SupportIcon />}
          {unread && <span className="support-badge">1</span>}
        </span>
        <span className="support-label">
          <strong>{t('support.title')}</strong>
          <span>{t('support.subtitle')}</span>
        </span>
        <span className="support-next" aria-hidden="true"><ChevronRight size={19} strokeWidth={3.2} /></span>
      </button>
      {open && <SupportPanel onClose={dismiss} />}
    </div>
  );
}
