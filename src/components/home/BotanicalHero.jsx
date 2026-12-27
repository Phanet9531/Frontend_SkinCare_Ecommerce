import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CirclePlay, Droplet, Headset, Leaf, Pause, Play, RotateCcw, ShieldCheck,
  ShoppingCart, Sprout, Truck, X,
} from 'lucide-react';
import products from '../../assets/hero/hero-campaign.jpg';
import { useCurrency } from '../../context/CurrencyContext';
import { useTranslation } from '../../i18n/LanguageContext';
import PromotionBanner from '../layout/PromotionBanner';
import './BotanicalHero.css';

const steps = ['cleanse', 'hydrate', 'seal'];

function RitualGuide({ onClose }) {
  const { t } = useTranslation();
  const dialog = useRef(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finished = step === steps.length;
  const name = steps[Math.min(step, steps.length - 1)];

  useEffect(() => {
    const modal = dialog.current;
    modal.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      modal.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    if (!playing || finished) return;
    const timer = setTimeout(() => setStep(value => value + 1), 5500);
    return () => clearTimeout(timer);
  }, [step, playing, finished]);

  const toggle = () => {
    if (finished) setStep(0);
    setPlaying(finished || !playing);
  };
  const control = finished ? 'replay' : playing ? 'pause' : 'play';
  const ControlIcon = finished ? RotateCcw : playing ? Pause : Play;
  return (
    <dialog ref={dialog} className="ritual-guide" aria-label={t('hero.title_part1')}
            onCancel={onClose} onClick={e => { if (e.target === dialog.current) onClose(); }}>
      <div>
        <button type="button" className="guide-close" onClick={onClose} aria-label={t('common.close')}><X size={19} /></button>
        <div className="guide-scene">
          <img src={products} alt="" className={name} />
        </div>
        <div className="guide-caption" aria-live="polite">
          <strong>{t('hero.' + name)}</strong>
          <p>{t('hero.' + name + '_tip')}</p>
        </div>
        <div className="guide-controls">
          <button type="button" onClick={toggle} aria-label={t('hero.' + control)}><ControlIcon size={17} /></button>
          {steps.map((key, i) => (
            <button type="button" key={key} aria-current={key === name ? 'step' : undefined}
                    onClick={() => { setStep(i); setPlaying(false); }}>
              {t('hero.' + key)}
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}

function ProductScene() {
  const { t } = useTranslation();
  const move = e => {
    if (e.pointerType !== 'mouse') return;
    const bounds = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - bounds.left) / bounds.width - .5;
    const y = (e.clientY - bounds.top) / bounds.height - .5;
    e.currentTarget.style.setProperty('--dx', x.toFixed(3));
    e.currentTarget.style.setProperty('--dy', y.toFixed(3));
  };

  return (
    <div className="product-scene" onPointerMove={move} onPointerLeave={e => {
      e.currentTarget.style.removeProperty('--dx');
      e.currentTarget.style.removeProperty('--dy');
    }}>
      <div className="water-halo" />
      <div className="product-stage">
        <div className="glass-plinth" />
        <img src={products} alt={t('hero.slide1_subtitle')} width="1536" height="1024"
             fetchPriority="high" draggable="false" />
      </div>
      <div className="dew-sphere" />
      <div className="petals" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="hydration-note">
        <div><Droplet size={25} /></div>
        <div><strong>{t('hero.hydration')}</strong>{t('hero.feature_ph')}</div>
      </div>
    </div>
  );
}

function ServiceStrip() {
  const { t } = useTranslation();
  const { deliveryThreshold, format } = useCurrency();
  const features = [
    [Truck, t('hero.shipping'), t('hero.shipping_detail', { threshold: format(deliveryThreshold) })],
    [ShieldCheck, t('pillars.payment_title'), t('hero.payment')],
    [Leaf, t('hero.ingredients'), t('hero.gentle')],
    [Headset, t('hero.support'), t('hero.help')],
  ];

  return (
    <ul className="service-strip">
      {features.map(([Icon, label, detail]) => (
        <li key={label}>
          <div className="feature-icon"><Icon strokeWidth={1.75} /></div>
          <div><strong>{label}</strong>{detail}</div>
        </li>
      ))}
    </ul>
  );
}

export default function BotanicalHero({ promotions }) {
  const { t } = useTranslation();
  const [showGuide, setShowGuide] = useState(false);
  return (
    <section className="botanical-hero" aria-labelledby="ritual-title">
      <div className="foliage" aria-hidden="true"><i /><i /><i /><i /></div>
      <PromotionBanner promotions={promotions} />
      <div className="store-width hero-content">
        <div className="ritual-copy">
          <div className="ritual-badge"><Sprout size={17} />{t('hero.badge')}</div>
          <h1 id="ritual-title">
            {t('hero.title_part1')}
            <em>{t('hero.title_part2')}</em>
          </h1>
          <svg className="ritual-stroke" aria-hidden="true" viewBox="0 0 410 14" fill="none">
            <defs><linearGradient id="ink"><stop stopColor="#87b86a" stopOpacity="0" /><stop offset=".68" stopColor="#419e36" /><stop offset="1" stopColor="#84b959" stopOpacity="0" /></linearGradient></defs>
            <path fill="url(#ink)" d="M0 10Q128 -4 300 6Q347 1 410 8Q322 5 246 13L262 8Q92 3 0 10Z" />
          </svg>
          <p>{t('hero.subtitle')}</p>
          <div className="ritual-actions">
            <Link to="/shop"><ShoppingCart size={20} />{t('hero.cta_primary')}<ArrowRight size={18} /></Link>
            <button type="button" onClick={() => setShowGuide(true)} aria-haspopup="dialog">
              <CirclePlay size={22} />{t('hero.cta_secondary')}
            </button>
          </div>
        </div>
        <ProductScene />
      </div>
      <ServiceStrip />
      {showGuide && <RitualGuide onClose={() => setShowGuide(false)} />}
    </section>
  );
}
