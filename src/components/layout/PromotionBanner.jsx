import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, ArrowRight, Tag } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

const DISMISS_KEY = 'elixir_dismissed_promo_banner_v1';

export default function PromotionBanner({ promotions }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem(DISMISS_KEY) === 'true'; }
    catch { return false; }
  });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (promotions.length < 2 || paused || dismissed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % promotions.length), 7500);
    return () => clearInterval(timer);
  }, [promotions.length, paused, dismissed]);

  if (dismissed) return null;
  const promo = promotions[index % promotions.length];
  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem(DISMISS_KEY, 'true'); } catch { /* session storage disabled */ }
  };

  return (
    <aside className="botanical-promo" aria-label={t('nav.offers')}
           onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
           onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Tag size={20} aria-hidden="true" />
      <div key={promo?.id} className="offer-copy">
        {promo?.name || t('hero.discover')}
      </div>
      <Link to="/shop?promotion=1">{t('hero.get_started')} <ArrowRight size={15} /></Link>
      <button type="button" onClick={dismiss} aria-label={t('common.close')}><X size={15} /></button>
    </aside>
  );
}
