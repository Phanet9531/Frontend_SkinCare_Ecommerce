import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import catalogService from '../services/catalogService';
import wishlistService from '../services/wishlistService';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTranslation } from '../i18n/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import Breadcrumbs from '../components/navigation/Breadcrumbs';
import PriceDisplay from '../components/product/PriceDisplay';
import ProductReviews from '../components/product/ProductReviews';
import RatingDisplay from '../components/product/RatingDisplay';
import ProductBadge from '../components/product/ProductBadge';
import ProductGallery from '../components/product/ProductGallery';
import ProductCarousel from '../components/product/ProductCarousel';
import QuantitySelector from '../components/cart/QuantitySelector';
import { DetailSkeleton } from '../components/feedback/LoadingSkeleton';
import ErrorState from '../components/feedback/ErrorState';
import {
  ShoppingBag,
  Zap,
  Heart,
  ShieldCheck,
  Truck,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  Clock,
  Star,
  Info,
} from 'lucide-react';

const RECENTLY_VIEWED_KEY = 'skincare_recently_viewed';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const { format } = useCurrency();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [qty, setQty] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isSubscription, setIsSubscription] = useState(false);
  const [subscriptionCadence, setSubscriptionCadence] = useState(30); // 30, 60, 90 days

  // Tabs for detailed specifications
  const [activeTab, setActiveTab] = useState('formulation'); // 'formulation' | 'usage' | 'shipping' | 'reviews'

  // Load product, related products, and sync recently viewed
  useEffect(() => {
    async function loadProductData() {
      setLoading(true);
      setError(null);
      setQty(1);

      try {
        const res = await catalogService.getProduct(slug);
        if (res?.data) {
          const item = res.data;
          setProduct(item);

          // Track recently viewed in localStorage
          try {
            const rawStored = localStorage.getItem(RECENTLY_VIEWED_KEY);
            const parsed = rawStored ? JSON.parse(rawStored) : [];
            const filtered = parsed.filter((p) => String(p.id) !== String(item.id));
            const updated = [
              {
                id: item.id,
                name: item.name,
                sale_price: item.sale_price,
                final_price: item.final_price,
                has_discount: item.has_discount,
                discount_label: item.discount_label,
                image_url: item.image_url,
                category: item.category,
                qty: item.qty,
                barcode: item.barcode,
              },
              ...filtered,
            ].slice(0, 8);
            localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated));
            setRecentlyViewed(filtered.slice(0, 6));
          } catch {
            // Non-critical local storage failure
          }

          // Fetch related products from same category
          if (item.category?.id) {
            catalogService
              .getProducts({ category_id: item.category.id, per_page: 6 })
              .then((catRes) => {
                if (Array.isArray(catRes?.data)) {
                  setRelatedProducts(catRes.data.filter((p) => String(p.id) !== String(item.id)));
                }
              })
              .catch(() => {});
          }

        } else {
          setError('Formulation not found in clinical database.');
        }
      } catch (err) {
        setError(err.userMessage || 'Could not load formulation details.');
      } finally {
        setLoading(false);
      }
    }

    loadProductData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  // Check wishlist status if authenticated
  useEffect(() => {
    if (isAuthenticated && product?.id) {
      wishlistService
        .getWishlist()
        .then((res) => {
          if (Array.isArray(res?.data)) {
            const found = res.data.some((w) => String(w.product_id || w.id) === String(product.id));
            setIsWishlisted(found);
          }
        })
        .catch(() => {});
    }
  }, [isAuthenticated, product?.id]);

  // Extract brand and size from product name
  const meta = useMemo(() => {
    if (!product) return { brand: null, size: null };
    const knownBrands = [
      'The Ordinary',
      'Beauty of Joseon',
      'COSRX',
      'CeraVe',
      'La Roche-Posay',
      "Paula's Choice",
      "Kiehl's",
      'Anua',
      'Skin1004',
      'Innisfree',
      'Mediheal',
      'Torriden',
      'Round Lab',
      'Isntree',
      'Haruharu Wonder',
      'Naturium',
      'SkinCeuticals',
      'Dermalogica',
      'Sunday Riley',
      'Laneige',
      'Sulwhasoo',
      'Klairs',
      'Some By Mi',
      'Dr. Jart+',
      'Goodal',
      "I'm From",
      'Purito',
    ];

    let brand = product.brand || null;
    if (product.brand === undefined && product.name) {
      for (const b of knownBrands) {
        if (product.name.toLowerCase().startsWith(b.toLowerCase())) {
          brand = b;
          break;
        }
      }
    }

    const sizeMatch = product.name?.match(/\b(\d+(?:\.\d+)?\s*(?:ml|g|oz|fl\s*oz|sheets?))\b/i);
    const size = product.size || (sizeMatch ? sizeMatch[0] : null);

    return { brand, size };
  }, [product]);

  if (loading) {
    return (
      <div className="section" style={{ padding: '40px 0' }}>
        <div className="container">
          <DetailSkeleton />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="section" style={{ padding: '60px 0' }}>
        <div className="container">
          <ErrorState
            title="Formulation Unavailable"
            message={error || 'We could not locate this skincare formula.'}
            actionText="Return to Catalog"
            onAction={() => navigate('/shop')}
            onRetry={() => window.location.reload()}
          />
        </div>
      </div>
    );
  }

  const regularPrice = Number(product.sale_price ?? product.price) || 0;
  const finalPrice = Number(product.final_price ?? product.sale_price ?? product.price) || 0;
  const hasDiscount = Boolean(product.has_discount || regularPrice > finalPrice);
  const discountPercent = hasDiscount
    ? Math.round(((regularPrice - finalPrice) / regularPrice) * 100)
    : 0;

  // Auto-calculated total price based on selected quantity
  const totalRegularPrice = regularPrice * qty;
  const totalFinalPrice = finalPrice * qty;

  const stockQty = Number(product.qty ?? product.stock ?? 0);
  const isOutOfStock = stockQty <= 0;
  const isLowStock = stockQty > 0 && stockQty <= 5;

  // Add to Cart handler - requires authenticated user
  const handleAddToCart = () => {
    if (isOutOfStock) return;

    if (!isAuthenticated) {
      showToast('Please sign in or register an account to add items to your cart.', 'warning');
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    setIsAdding(true);
    addToCart(product, qty);
    setTimeout(() => setIsAdding(false), 600);
  };

  // Buy Now handler: Add to cart and immediately proceed to checkout
  const handleBuyNow = () => {
    if (isOutOfStock) return;

    if (!isAuthenticated) {
      showToast('Please sign in or register an account to proceed to checkout.', 'warning');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }

    addToCart(product, qty);
    navigate('/checkout');
  };

  // Wishlist Toggle
  const handleWishlistToggle = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to save products to your personal wishlist.', 'info');
      navigate('/login');
      return;
    }

    try {
      if (isWishlisted) {
        await wishlistService.remove(product.id);
        setIsWishlisted(false);
        showToast(`Removed "${product.name}" from your wishlist.`, 'info');
      } else {
        await wishlistService.add(product.id);
        setIsWishlisted(true);
        showToast(`Saved "${product.name}" to your wishlist.`, 'success');
      }
    } catch (err) {
      showToast(err.userMessage || 'Could not update wishlist.', 'error');
    }
  };

  const openReviews = () => {
    setActiveTab('reviews');
    document.getElementById('product-tabs')?.scrollIntoView({ block: 'start' });
  };

  // Routine placement guide helper based on category
  const getRoutineStep = (categoryName = '') => {
    const lower = categoryName.toLowerCase();
    if (lower.includes('cleanse')) return 'Step 1: Cleanse (AM/PM)';
    if (lower.includes('toner') || lower.includes('essence')) return 'Step 2: Balance & Prep (AM/PM)';
    if (lower.includes('exfoliant') || lower.includes('peel')) return 'Step 3: Exfoliate (PM 2-3x weekly)';
    if (lower.includes('serum') || lower.includes('ampoule')) return 'Step 4: Target Active (AM/PM)';
    if (lower.includes('mask')) return 'Step 5: Intensive Treatment (1-2x weekly)';
    if (lower.includes('moisturizer') || lower.includes('cream')) return 'Step 6: Barrier Lock (AM/PM)';
    if (lower.includes('sunscreen') || lower.includes('uv')) return 'Step 7: Photoprotection (AM Essential)';
    return 'Core Treatment Step (AM/PM)';
  };

  return (
    <div className="garden-page min-h-screen pt-6 pb-28 sm:py-12 md:py-16">
      <div className="container">
        {/* Reusable Breadcrumbs */}
        <Breadcrumbs
          items={[
            { label: t('shop.dispensary'), link: '/shop' },
            ...(product.category
              ? [{ label: product.category.name, link: `/shop?category_id=${product.category.id}` }]
              : []),
            { label: product.name },
          ]}
        />

        {/* Product Dual-Column Showcase */}
        <div className="product-showcase grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 mb-10 sm:mb-14 lg:mb-18 items-start">
          {/* Left Column: Multi-Angle Interactive Gallery */}
          <div className="w-full">
            <ProductGallery
              mainImage={product.image_url}
              images={product.images}
              productName={product.name}
              hasDiscount={hasDiscount}
              discountPercent={discountPercent}
              isOutOfStock={isOutOfStock}
              isFeatured={Boolean(product.is_featured)}
            />
          </div>

          {/* Right Column: Specifications, Price, Stock & Actions */}
          <div className="botanical-panel product-facts flex flex-col w-full">
            {/* Brand & Volume Header */}
            <div className="flex items-center gap-2.5 mb-2.5 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-forest">
                {meta.brand || product.category?.name || 'Clinical Active'}
              </span>

              {meta.size && (
                <span className="px-2.5 py-0.5 rounded-full bg-cream border border-line text-xs font-medium text-body">
                  {meta.size}
                </span>
              )}
            </div>

            {/* Product Title */}
            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-normal leading-[1.25] text-pine mb-3">
              {product.name}
            </h1>

            {/* Rating & SKU Bar */}
            <div className="flex items-center gap-4 mb-5 flex-wrap text-xs text-muted">
              <button type="button" className="inline-flex flex-wrap items-center gap-3 text-forest font-semibold" onClick={openReviews}>
                {product.reviews_count > 0 ? (
                  <RatingDisplay rating={product.average_rating} reviewCount={product.reviews_count} starSize={15} />
                ) : <Star size={16} />}
                <span className="underline underline-offset-4">{t('reviews.rate')}</span>
              </button>

              {product.barcode && (
                <span className="text-xs text-muted">
                  SKU: <strong className="text-pine font-medium">{product.barcode}</strong>
                </span>
              )}
            </div>

            {/* Price Box with Auto-Counting and Promotion Banner */}
            <div className="py-4 border-y border-line mb-5">
              <div className="flex items-baseline gap-3 flex-wrap">
                <PriceDisplay
                  regularPrice={totalRegularPrice}
                  finalPrice={totalFinalPrice}
                  size="lg"
                  showDiscountBadge={true}
                />
                {qty > 1 && (
                  <span className="text-xs sm:text-sm text-muted font-normal">
                    ({format(finalPrice)} each × {qty})
                  </span>
                )}
              </div>

              {product.promotion_name && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-forest font-medium">
                  <Sparkles size={13} className="text-[#C29B38]" />
                  <span>Promotion Applied: {product.promotion_name}</span>
                </div>
              )}
            </div>

            {/* Authentic Product Description */}
            <p className="text-sm leading-relaxed text-body mb-6 font-normal">
              {product.description ||
                'Targeted skincare solution formulated to support the physiological barrier layer, hydrate cellular structures, and deliver bio-available botanical actives.'}
            </p>

            {/* Stock Availability Indicator */}
            <div className="mb-6">
              {isOutOfStock ? (
                <div className="inline-flex items-center gap-2">
                  <ProductBadge type="soldout" label={t('product.out_of_stock_disclaimer')} />
                  <span className="text-xs text-muted">
                    {t('product.replenishment_note')}
                  </span>
                </div>
              ) : isLowStock ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#C55A48]/10 text-[#C55A48] border border-[#C55A48]/20">
                  {t('product.low_stock_disclaimer', { count: stockQty })}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-forest/10 text-forest border border-forest/25">
                  <CheckCircle2 size={13} /> {t('product.in_stock_ready', { count: stockQty })}
                </span>
              )}
            </div>

            {/* Purchasing Cadence: One-Time vs. Subscribe & Save */}
            <div className="mb-6 p-4 rounded-2xl bg-[#F8F6F0] border border-line">
              <div className="flex flex-col sm:flex-row gap-3">
                <label
                  onClick={() => setIsSubscription(false)}
                  className={`flex-1 p-3 rounded-xl border text-left cursor-pointer transition-all ${
                    !isSubscription
                      ? 'bg-white border-[#7C8B72] shadow-xs'
                      : 'bg-transparent border-[#E0DAD0] opacity-80 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-pine">One-Time Order</span>
                    <input
                      type="radio"
                      name="purchase_type"
                      checked={!isSubscription}
                      onChange={() => setIsSubscription(false)}
                      className="accent-[#7C8B72]"
                    />
                  </div>
                  <div className="text-xs text-[#6B6561]">Standard single delivery</div>
                </label>

                <label
                  onClick={() => setIsSubscription(true)}
                  className={`flex-1 p-3 rounded-xl border text-left cursor-pointer transition-all relative ${
                    isSubscription
                      ? 'bg-white border-[#7C8B72] shadow-xs'
                      : 'bg-transparent border-[#E0DAD0] opacity-80 hover:opacity-100'
                  }`}
                >
                  <span className="absolute -top-2.5 right-3 bg-[#4F6C41] text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Save 10%
                  </span>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-pine">Subscribe & Save</span>
                    <input
                      type="radio"
                      name="purchase_type"
                      checked={isSubscription}
                      onChange={() => setIsSubscription(true)}
                      className="accent-[#7C8B72]"
                    />
                  </div>
                  <div className="text-xs text-[#7C8B72] font-medium">Auto-replenish & save 10%</div>
                </label>
              </div>

              {/* Delivery Frequency Picker */}
              {isSubscription && (
                <div className="mt-3 pt-3 border-t border-[#E8E2D8] flex items-center justify-between text-xs">
                  <span className="text-[#6B6561] font-medium">Replenishment Cadence:</span>
                  <select
                    value={subscriptionCadence}
                    onChange={(e) => setSubscriptionCadence(Number(e.target.value))}
                    className="p-1.5 px-3 rounded-lg border border-[#D5CFC5] bg-white text-xs font-medium text-pine focus:outline-[#7C8B72]"
                  >
                    <option value={30}>Every 30 Days (Recommended)</option>
                    <option value={60}>Every 60 Days</option>
                    <option value={90}>Every 90 Days</option>
                  </select>
                </div>
              )}
            </div>

            {/* Purchasing Controls: Quantity, Add to Cart, Buy Now, Wishlist */}
            <div className="flex flex-col gap-3 mb-7">
              <div className="flex flex-col xs:flex-row items-stretch xs:items-center gap-2.5 sm:gap-3 w-full">
                {/* Quantity Stepper */}
                <div className="flex justify-center xs:justify-start shrink-0">
                  <QuantitySelector
                    value={qty}
                    onChange={setQty}
                    min={1}
                    max={Math.max(1, stockQty)}
                    disabled={isOutOfStock}
                  />
                </div>

                {/* Primary Add to Cart */}
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock || isAdding}
                  className="flex-1 min-h-[48px] px-6 rounded-full bg-pine hover:bg-forest text-white text-xs sm:text-sm font-medium tracking-wide flex items-center justify-center gap-2 shadow-xs active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                  style={{ backgroundColor: isAdding ? 'var(--color-success)' : '#1F2520', color: '#FFFFFF' }}
                >
                  <ShoppingBag size={17} />
                  <span>
                    {isOutOfStock
                      ? (t('product.sold_out') || 'Sold Out')
                      : isAdding
                      ? (t('product.added_to_bag') || 'Added to Bag')
                      : `${t('common.add_to_cart') || 'Add to Cart'} • ${format(totalFinalPrice)}`}
                  </span>
                </button>

                {/* Wishlist Toggle Button */}
                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 cursor-pointer ${
                    isWishlisted ? 'border-[#F5D5CE] bg-[#FDF0ED] text-[#C55A48]' : 'border-line hover:border-pine text-pine'
                  }`}
                  aria-label={isWishlisted ? t('common.remove') : t('common.save')}
                >
                  <Heart
                    size={18}
                    fill={isWishlisted ? '#C55A48' : 'none'}
                    stroke={isWishlisted ? '#C55A48' : 'currentColor'}
                    className={isWishlisted ? 'animate-[heartbeat_0.35s_ease-in-out]' : ''}
                  />
                </button>
              </div>

              {/* Buy Now Direct Action */}
              <button
                type="button"
                onClick={handleBuyNow}
                disabled={isOutOfStock}
                className="w-full min-h-[46px] rounded-full border border-pine text-pine hover:bg-pine hover:text-white font-medium text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <Zap size={15} />
                <span>
                  {t('product.buy_now') || 'Buy Now with Express Checkout'} • {format(totalFinalPrice)}
                </span>
              </button>
            </div>

            {/* Trust and Dispensary Guarantees */}
            <div className="botanical-panel grid grid-cols-1 xs:grid-cols-2 gap-3 p-4 sm:p-4.5 rounded-2xl bg-white border border-line shadow-xs text-xs text-body">
              <div className="flex items-center gap-2.5">
                <Truck size={16} className="text-forest shrink-0" />
                <span>{t('product.complimentary_over')}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={16} className="text-forest shrink-0" />
                <span>{t('product.genuine_guarantee')}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <RotateCcw size={16} className="text-forest shrink-0" />
                <span>{t('product.tolerance_guarantee')}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock size={16} className="text-forest shrink-0" />
                <span>{t('product.same_day_dispatch')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Tabs: Formulation Actives, Routine Placement, Shipping, Verified Reviews */}
        <div id="product-tabs" className="mb-14 sm:mb-18 lg:mb-20 scroll-mt-24">
          {/* Tab Navigation */}
          <div className="flex items-center gap-2 sm:gap-3 border-b border-line mb-6 sm:mb-8 pb-3 overflow-x-auto no-scrollbar">
            {[
              { id: 'formulation', label: t('product.tab_formulation') },
              { id: 'usage', label: t('product.tab_usage') },
              { id: 'shipping', label: t('product.tab_shipping') },
              { id: 'reviews', label: t('product.tab_reviews', { count: product.reviews_count || 0 }) },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium tracking-wide transition-all duration-150 whitespace-nowrap ${
                    isActive
                      ? 'bg-pine text-white shadow-xs'
                      : 'text-body hover:text-pine hover:bg-white border border-transparent hover:border-line'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: Formulation & Actives */}
          {activeTab === 'formulation' && (
            <div className="botanical-panel rounded-2xl bg-white border border-line p-6 sm:p-8 shadow-xs text-body text-sm leading-relaxed">
              <h3 className="font-serif text-lg sm:text-xl font-normal text-pine mb-3">
                Formulation Architecture
              </h3>
              <p className="mb-6 text-sm text-body leading-relaxed">
                {product.description ||
                  'Crafted with targeted active molecules calibrated to optimize cellular hydration and skin barrier resilience.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-line">
                <div className="p-3.5 rounded-xl bg-cream border border-line">
                  <strong className="block text-xs uppercase tracking-wider text-forest mb-1 font-semibold">
                    Category
                  </strong>
                  <span className="text-sm font-medium text-pine">{product.category?.name || 'Clinical Care'}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-cream border border-line">
                  <strong className="block text-xs uppercase tracking-wider text-forest mb-1 font-semibold">
                    Authentic Barcode
                  </strong>
                  <span className="text-sm font-medium text-pine font-mono">{product.barcode || 'Batch Sealed'}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-cream border border-line">
                  <strong className="block text-xs uppercase tracking-wider text-forest mb-1 font-semibold">
                    Safety Standard
                  </strong>
                  <span className="text-sm font-medium text-pine">Fragrance-free, paraben-free, cruelty-free</span>
                </div>
              </div>

              <div className="mt-6 p-4 rounded-xl bg-mint border border-forest/20 text-xs text-body flex items-start gap-2.5">
                <Info size={16} className="text-forest shrink-0 mt-0.5" />
                <span>
                  Please consult individual product packaging for the definitive International Nomenclature of Cosmetic Ingredients (INCI) batch declaration.
                </span>
              </div>
            </div>
          )}

          {/* Tab 2: Routine & Application */}
          {activeTab === 'usage' && (
            <div className="botanical-panel rounded-2xl bg-white border border-line p-6 sm:p-8 shadow-xs text-body text-sm leading-relaxed">
              <h3 className="font-serif text-lg sm:text-xl font-normal text-pine mb-3">
                Recommended Skincare Regimen
              </h3>

              <div className="inline-block px-3.5 py-1.5 rounded-full bg-cream border border-line text-xs font-semibold text-forest mb-4">
                {getRoutineStep(product.category?.name)}
              </div>

              <p className="mb-4 text-sm text-body leading-relaxed">
                Dispense 3–4 drops or a pea-sized amount onto cleanly cleansed, gently damp skin. Smooth over the face, neck, and décolletage using upward gliding motions. Allow 60 seconds for full absorption prior to layering heavier emulsions or oils.
              </p>
              <div className="p-4 rounded-xl bg-cream border border-line space-y-2 text-xs sm:text-sm text-body">
                <p>
                  <strong className="text-pine">Daytime Regimen:</strong> Always complete morning routines with broad-spectrum SPF photoprotection.
                </p>
                <p>
                  <strong className="text-pine">Evening Regimen:</strong> Seal with a barrier-restoring night cream or facial oil.
                </p>
              </div>
            </div>
          )}

          {/* Tab 3: Shipping & Returns */}
          {activeTab === 'shipping' && (
            <div className="botanical-panel rounded-2xl bg-white border border-line p-6 sm:p-8 shadow-xs text-body text-sm leading-relaxed">
              <h3 className="font-serif text-lg sm:text-xl font-normal text-pine mb-4">
                Delivery &amp; Satisfaction Policy
              </h3>
              <ul className="space-y-3 pl-5 list-disc text-xs sm:text-sm text-body">
                <li>
                  <strong className="text-pine">Complimentary Domestic Courier:</strong> Free on all orders exceeding $50.00. Standard delivery within 1–2 business days.
                </li>
                <li>
                  <strong className="text-pine">Climate-Controlled Packaging:</strong> Temperature-sensitive skincare formulations are packed with protective insulating packaging to preserve active molecular integrity.
                </li>
                <li>
                  <strong className="text-pine">14-Day Tolerance Guarantee:</strong> If a formulation does not agree with your skin, return unopened products or contact our clinical support team within 14 days of delivery for a seamless exchange or credit.
                </li>
                <li>
                  <strong className="text-pine">Trackable Dispatch:</strong> Real-time SMS and email tracking links dispatched immediately upon courier handoff.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'reviews' && (
            <ProductReviews product={product} onSaved={({ summary }) => {
              setProduct(current => ({ ...current, ...summary }));
              showToast(t('reviews.saved'), 'success');
            }} />
          )}
        </div>

        {/* Related Products Section */}
        {relatedProducts.length > 0 && (
          <div style={{ marginBottom: '64px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
              <div>
                <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)', fontWeight: 600 }}>
                  {t('product.synergistic_care')}
                </span>
                <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', color: 'var(--color-text-main)', margin: '4px 0 0' }}>
                  {t('product.related_products')}
                </h2>
              </div>
              {product.category && (
                <Link
                  to={`/shop?category_id=${product.category.id}`}
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--color-primary)', fontWeight: 600 }}
                >
                  {t('product.view_all_in_category', { category: product.category.name })}
                </Link>
              )}
            </div>

            <ProductCarousel products={relatedProducts} />
          </div>
        )}

        {/* Recently Viewed Products Section */}
        {recentlyViewed.length > 0 && (
          <div style={{ paddingTop: '32px', borderTop: '1px solid var(--color-border)' }}>
            <div style={{ marginBottom: '24px' }}>
              <span style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-primary)', fontWeight: 600 }}>
                {t('product.dispensary_history')}
              </span>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', color: 'var(--color-text-main)', margin: '4px 0 0' }}>
                {t('product.recently_viewed')}
              </h2>
            </div>

            <ProductCarousel products={recentlyViewed} />
          </div>
        )}
      </div>

      {/* Mobile Sticky Add to Bag Bar (Viewport < 768px) */}
      <div className="fixed bottom-0 left-0 right-0 z-[1010] bg-white/95 backdrop-blur-md px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-line shadow-[0_-4px_20px_rgba(31,37,32,0.08)] flex items-center justify-between gap-3 md:hidden">
        <div className="min-w-0">
          <span className="font-serif text-xs font-semibold text-pine block truncate">
            {product.name}
          </span>
          <span className="text-sm font-bold text-forest">
            {format(finalPrice)}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleWishlistToggle}
            className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 active:scale-90 transition-all duration-200 cursor-pointer ${
              isWishlisted ? 'border-[#F5D5CE] bg-[#FDF0ED] text-[#C55A48]' : 'border-line text-pine'
            }`}
            aria-label="Wishlist"
          >
            <Heart
              size={16}
              fill={isWishlisted ? '#C55A48' : 'none'}
              stroke={isWishlisted ? '#C55A48' : 'currentColor'}
              className={isWishlisted ? 'animate-[heartbeat_0.35s_ease-in-out]' : ''}
            />
          </button>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAdding}
            className="px-5 py-2.5 rounded-full bg-pine text-white text-xs font-medium tracking-wide flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
            style={{ backgroundColor: isAdding ? 'var(--color-success)' : '#1F2520', color: '#FFFFFF' }}
          >
            <ShoppingBag size={14} />
            <span>{isOutOfStock ? 'Sold Out' : isAdding ? 'Added ✓' : 'Add to Bag'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
