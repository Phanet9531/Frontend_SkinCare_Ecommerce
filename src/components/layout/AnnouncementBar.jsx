import { Link } from 'react-router-dom';
import { ChevronDown, Gift, MapPin } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../i18n/LanguageContext';

export default function AnnouncementBar() {
  const { currency, setCurrency, deliveryThreshold, format } = useCurrency();
  const { language, setLanguage, availableLanguages, t } = useLanguage();

  return (
    <div className="store-announcement">
      <div className="store-width">
        <div className="shipping-message">
          <Gift size={17} aria-hidden="true" />
          {t('announcement.free_shipping', { threshold: format(deliveryThreshold) })}
        </div>
        <div className="store-preferences">
          <Link to="/track"><MapPin size={15} />{t('announcement.track_order')}</Link>
          <label>
            <select value={currency} onChange={e => setCurrency(e.target.value)} aria-label={t('common.currency')}>
              <option>USD</option>
              <option>KHR</option>
            </select>
            <ChevronDown size={12} aria-hidden="true" />
          </label>
          {availableLanguages.map(lang => (
            <button key={lang.code} type="button" lang={lang.code} onClick={() => setLanguage(lang.code)}
                    aria-pressed={language === lang.code} aria-label={lang.nativeName} title={lang.nativeName}>
              {lang.code === 'km' ? 'KH' : lang.short}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
