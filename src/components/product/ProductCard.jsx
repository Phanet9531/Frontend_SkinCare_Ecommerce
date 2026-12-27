import './Catalog.css';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { useCurrency } from '../../context/CurrencyContext';
import wishlistService from '../../services/wishlistService';
import QuickViewModal from './QuickViewModal';
import { m, useReducedMotion } from 'framer-motion';
import { createPortal } from 'react-dom';
import RatingDisplay from './RatingDisplay';
import { Heart, Check, ShoppingBag, Eye } from 'lucide-react';
import { resolveImageUrl, handleImageError } from '../../utils/imageUrl';

// Decode common HTML entities like &amp; to &
const decodeHtml = (str) => {
  if (!str) return '';
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'");
};

function ProductCard({ product, initialWishlisted = false, onWishlistChange }) {
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();
  const { format } = useCurrency();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  const [localWishlist, setLocalWishlist] = useState(initialWishlisted);
  const isWishlisted = onWishlistChange ? initialWishlisted : localWishlist;
  const [isWishlistLoading, setIsWishlistLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isQuickViewOpen, setIsQuickViewOpen] = useState(false);

  // Extract regular & final price
  const regularPrice = Number(product.sale_price ?? product.price) || 0;
  const finalPrice = Number(product.final_price ?? product.sale_price ?? product.price) || 0;
  const hasDiscount = Boolean(product.has_discount || regularPrice > finalPrice);

  const stockQty = Number(product.qty ?? product.stock ?? 0);
  const isOutOfStock = stockQty <= 0;

  // Extract brand from product name or meta
  const extractMeta = (name = '') => {
    const knownBrands = [
      'The Ordinary',
      'Beauty of Joseon',
      'COSRX',
      'CeraVe',
      'Cetaphil',
      'La Roche-Posay',
      "Paula's Choice",
      "Paula’s Choice",
      "Kiehl's",
      'Anua',
      'Skin1004',
      'Innisfree',
      'Torriden',
      'SkinCeuticals',
      'Dermalogica',
      'Round Lab',
      'Haruharu Wonder',
      'Isntree',
      'Klairs',
      'Bioderma',
      'Laneige',
      'Sulwhasoo',
    ];

    const cleanName = (name || '').replace(/’/g, "'").trim();
    let brand = product.brand || null;
    if (product.brand === undefined) {
      for (const b of knownBrands) {
        if (cleanName.toLowerCase().startsWith(b.toLowerCase())) {
          brand = b;
          break;
        }
      }
    }

    return brand || product.category?.name || 'Élixir Botanique';
  };

  const brand = extractMeta(product.name);
  const title = decodeHtml(product.name);
  const link = '/products/' + (product.slug || product.id);
  const discount = regularPrice > finalPrice ? Math.round((1 - finalPrice / regularPrice) * 100) : 0;
  const reviewCount = Number(product.reviews_count ?? product.review_count ?? 0);
  const rating = Number(product.average_rating ?? product.rating_avg) || 0;

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated) {
      showToast('Please sign in to save products to your personal wishlist.', 'info');
      return;
    }

    setIsWishlistLoading(true);
    try {
      if (isWishlisted) {
        await wishlistService.remove(product.id);
        setLocalWishlist(false);
        showToast(`Removed "${product.name}" from wishlist`, 'info');
      } else {
        await wishlistService.add(product.id);
        setLocalWishlist(true);
        showToast(`Added "${product.name}" to wishlist`, 'success');
      }
      if (onWishlistChange) onWishlistChange(product.id, !isWishlisted);
    } catch (err) {
      showToast(err.userMessage || 'Could not update wishlist', 'error');
    } finally {
      setIsWishlistLoading(false);
    }
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (isOutOfStock) return;

    if (!isAuthenticated) {
      showToast('Please sign in or register an account to add items to your cart.', 'warning');
      navigate('/login', { state: { from: window.location.pathname } });
      return;
    }

    setIsAdding(true);
    addToCart(product, 1);
    setTimeout(() => setIsAdding(false), 700);
  };

  return (
    <>
      <m.article
        className="product-card group"
        initial={reduced ? false : { opacity: .6, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '40px' }}
        transition={{ duration: .36, ease: 'easeOut' }}
      >
        <div className="product-photo">
          <Link to={link} aria-label={title}>
            {product.image_url ? (
              <img src={resolveImageUrl(product.image_url)} alt={title} loading="lazy" decoding="async"
                   width={400} height={400} onError={e => handleImageError(e)} />
            ) : <span>{brand}</span>}
          </Link>
          {(isOutOfStock || discount > 0) && (
            <span className="product-label">{isOutOfStock ? t('common.out_of_stock') : '-' + discount + '%'}</span>
          )}
          <button type="button" className="save-product" onClick={handleWishlistToggle}
                  disabled={isWishlistLoading} aria-pressed={isWishlisted}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}>
            <Heart size={17} fill={isWishlisted ? 'currentColor' : 'none'} />
          </button>
          <button type="button" className="preview-product" onClick={() => setIsQuickViewOpen(true)}
                  aria-label={t('common.quick_view')} aria-haspopup="dialog">
            <Eye size={16} /><span>{t('common.quick_view')}</span>
          </button>
        </div>
        <div className="product-info">
          <div className="product-brand">{decodeHtml(brand)}</div>
          <h3><Link to={link}>{title}</Link></h3>
          <RatingDisplay rating={reviewCount ? rating : 0} reviewCount={reviewCount} starSize={13} />
          <div className="product-price">
            <strong>{format(finalPrice)}</strong>
            {hasDiscount && <del>{format(regularPrice)}</del>}
          </div>
          <button type="button" className="product-buy" onClick={handleAddToCart}
                  disabled={isOutOfStock || isAdding}>
            {isAdding ? <Check size={17} /> : <ShoppingBag size={16} />}
            {t(isOutOfStock ? 'common.out_of_stock' : isAdding ? 'product.added_to_bag' : 'common.add_to_cart')}
          </button>
        </div>
      </m.article>
      {isQuickViewOpen && createPortal(
        <QuickViewModal product={product} isOpen onClose={() => setIsQuickViewOpen(false)}
                        isWishlisted={isWishlisted} onWishlistToggle={handleWishlistToggle}
                        wishlistLoading={isWishlistLoading} />,
        document.body
      )}
    </>
  );
}

export default React.memo(ProductCard);
