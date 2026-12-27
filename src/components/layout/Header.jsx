import StoreLogo from './StoreLogo';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { getLocalizedCategoryName } from '../../utils/categoryLocalization';
import CustomerAvatar from '../auth/CustomerAvatar';
import useNavigationCategories from '../navigation/useNavigationCategories';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Menu,
  ChevronDown,
  LogOut,
  Package,
  MapPin,
  ArrowRight,
} from 'lucide-react';

export default function Header({ onOpenMobileMenu, onOpenSearch }) {
  const location = useLocation();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const displayedCategories = useNavigationCategories().slice(0, 8);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownTimeoutRef = useRef(null);

  const { customer, isAuthenticated, logout } = useAuth();
  const { totalItemCount, openCart } = useCart();
  const { language, t } = useLanguage();

  useEffect(() => () => clearTimeout(dropdownTimeoutRef.current), []);

  // Active route matching
  const searchParams = new URLSearchParams(location.search);
  const path = location.pathname;
  const filterParam = searchParams.get('filter');
  const promotionParam = searchParams.get('promotion');

  const isHomeActive = path === '/';
  const isOffersActive =
    path === '/offers' ||
    (path === '/shop' && (promotionParam === '1' || filterParam === 'promotion'));
  const isCategoriesActive =
    (path === '/shop' ||
      path === '/categories' ||
      path.startsWith('/product/') ||
      path.startsWith('/products/')) &&
    !isOffersActive;
  const isAboutActive = path === '/about';
  const isBlogActive = path.startsWith('/blog') || path.startsWith('/journal');

  // Hover dropdown handlers with debounce
  const handleMouseEnter = (menuName) => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    setActiveDropdown(menuName);
  };

  const handleMouseLeave = () => {
    clearTimeout(dropdownTimeoutRef.current);
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  const handleCloseDropdown = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    setActiveDropdown(null);
  };

  const navLinks = [
    {
      id: 'home',
      name: t('nav.home') || 'Home',
      path: '/',
      isActive: isHomeActive,
    },
    {
      id: 'categories',
      name: t('nav.categories') || 'Categories',
      path: '/shop',
      isActive: isCategoriesActive,
      hasDropdown: true,
    },
    {
      id: 'offers',
      name: t('nav.offers') || 'Offers',
      path: '/shop?promotion=1',
      isActive: isOffersActive,
      badge: language === 'en' ? 'Hot' : t('common.sale'),
    },
    {
      id: 'about',
      name: t('nav.about_us') || t('nav.about') || 'About Us',
      path: '/about',
      isActive: isAboutActive,
    },
    {
      id: 'blog',
      name: t('nav.blog') || 'Blog',
      path: '/blog',
      isActive: isBlogActive,
    },
  ];

  return (
    <header className="store-header sticky top-0 z-[1020]">
      <div className="store-width">
        <div className="store-nav">
          {/* Left Cluster: Mobile Menu Button (< lg) + Brand Name of Logo + Page Navigation Links */}
          <div className="nav-start">
            {/* Mobile Menu Toggle Button (< lg) */}
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-haspopup="dialog"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full text-pine hover:bg-white border border-transparent hover:border-line transition-colors active:scale-95 shrink-0 cursor-pointer"
              id="mobile-menu-trigger"
              aria-label="Open mobile menu"
            >
              <Menu size={20} />
            </button>

            <StoreLogo />

            <nav
              className="store-links hidden lg:flex"
              aria-label="Main navigation"
            >
              {navLinks.map((item) => {
                const hasMenu = item.hasDropdown;
                const isOpen = activeDropdown === item.id;

                return (
                  <div
                    key={item.id}
                    className="relative flex items-center shrink-0"
                    onMouseEnter={() => hasMenu && handleMouseEnter(item.id)}
                    onMouseLeave={() => hasMenu && handleMouseLeave()}
                    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) handleCloseDropdown(); }}
                    onKeyDown={event => {
                      if (hasMenu && event.key === 'Escape') {
                        event.currentTarget.firstElementChild.focus();
                        handleCloseDropdown();
                      }
                    }}
                  >
                    <Link
                      to={item.path}
                      onClick={handleCloseDropdown}
                      onFocus={() => hasMenu && handleMouseEnter(item.id)}
                      className="store-link"
                      aria-current={item.isActive ? 'page' : undefined}
                      aria-expanded={hasMenu ? isOpen : undefined}
                    >
                      <span>{item.name}</span>

                      {hasMenu && (
                        <ChevronDown
                          size={13}
                          className={`transition-transform duration-200 text-muted group-hover:text-[#267332] ${isOpen ? 'rotate-180 text-[#267332]' : ''
                            }`}
                        />
                      )}

                      {item.badge && (
                        <span className="sale-badge">
                          {item.badge}
                        </span>
                      )}

                    </Link>

                    {/* Dropdown Menu for Categories */}
                    {item.id === 'categories' && isOpen && (
                      <div
                        className="absolute top-[calc(100%+8px)] left-0 w-72 bg-white rounded-2xl shadow-xl border border-line p-3.5 z-[1050] animate-[fadeIn_0.15s_ease-out]"
                        onMouseEnter={() => handleMouseEnter('categories')}
                        onMouseLeave={handleMouseLeave}
                      >
                        <div className="px-3 py-1.5 border-b border-line mb-2 flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            {t('nav.categories')}
                          </span>
                          <Link
                            to="/shop"
                            onClick={handleCloseDropdown}
                            className="text-[11px] text-[#267332] hover:underline font-medium flex items-center gap-1"
                          >
                            <span>{t('nav.all_formulations')}</span>
                            <ArrowRight size={11} />
                          </Link>
                        </div>

                        <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto no-scrollbar">
                          {displayedCategories.map((cat) => {
                            const targetPath = cat.path || `/shop?category_id=${cat.id}`;
                            const categoryLabel = getLocalizedCategoryName(cat, language);
                            return (
                              <Link
                                key={cat.id || cat.name}
                                to={targetPath}
                                onClick={handleCloseDropdown}
                                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs text-[#2D3748] hover:text-pine hover:bg-cream transition-colors group/item"
                              >
                                <span className="font-medium group-hover/item:text-[#267332] transition-colors">
                                  {categoryLabel}
                                </span>
                                <span className="text-muted text-[10px] group-hover/item:translate-x-0.5 transition-transform">
                                  →
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>

          {/* Right Cluster: Search (near favorite) + Favorite + Bag + User Account */}
          <div className="store-actions">
            <button type="button" className="nav-icon" onClick={onOpenSearch} aria-label={t('common.search')}>
              <Search size={20} />
            </button>

            {/* Wishlist Link (Favorite) */}
            <Link
              to="/wishlist"
              className="nav-icon"
              title="My Saved Wishlist"
              aria-label="Wishlist"
            >
              <Heart size={18} />
            </Link>

            {/* Shopping Bag Trigger */}
            <button
              type="button"
              onClick={openCart}
              className="nav-icon"
              title="Shopping Bag"
              aria-label={`Shopping Bag with ${totalItemCount} items`}
            >
              <ShoppingBag size={18} />
              {totalItemCount > 0 && (
                <span key={totalItemCount} className="absolute -top-1 -right-1 bg-[#df3558] text-white rounded-full text-[9px] sm:text-[10px] font-bold min-w-[16px] sm:min-w-[18px] h-[16px] sm:h-[18px] flex items-center justify-center px-1 shadow-2xs ring-2 ring-cream">
                  {totalItemCount}
                </span>
              )}
            </button>

            {/* User Account Menu / Sign In */}
            {isAuthenticated ? (
              <div className="relative">
                <>
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="nav-account inline-flex items-center justify-center sm:justify-start gap-1.5 h-8 sm:h-9 lg:h-10 w-8 sm:w-auto p-0 sm:pl-1.5 sm:pr-3.5 rounded-full bg-white border border-line hover:border-forest/60 text-xs font-medium text-pine cursor-pointer shadow-2xs hover:shadow-xs transition-colors"
                    aria-label="User Account"
                  >
                    <div className="w-7 h-7 sm:w-7 sm:h-7 rounded-full overflow-hidden bg-mint text-forest flex items-center justify-center font-bold text-[11px] shrink-0 border border-forest/20">
                      <CustomerAvatar customer={customer} />
                    </div>
                    <span className="hidden sm:inline max-w-[85px] truncate font-medium">
                      {customer?.name?.split(' ')[0] || 'Account'}
                    </span>
                    <ChevronDown size={12} className="hidden sm:inline text-muted" />
                  </button>

                  {isUserMenuOpen && (
                    <>
                      <div
                        onClick={() => setIsUserMenuOpen(false)}
                        className="fixed inset-0 z-[1030]"
                      />
                      <div className="absolute right-0 top-[120%] w-60 bg-white rounded-2xl shadow-xl border border-line p-2 z-[1040] flex flex-col animate-[fadeIn_0.15s_ease-out]">
                        {/* Member Identity Header with Avatar */}
                        <div className="flex items-center gap-2.5 px-3 py-2.5 border-b border-line mb-1.5 bg-cream/70 rounded-xl">
                          <div className="w-9 h-9 rounded-full overflow-hidden bg-mint text-forest border border-forest/25 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                            <CustomerAvatar customer={customer} />
                          </div>
                          <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-pine truncate">
                                  {customer?.name}
                                </p>
                                <p className="text-[11px] text-muted truncate">
                                  {customer?.email}
                                </p>
                              </div>
                            </div>

                            <Link
                              to="/account/profile"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-body hover:text-pine hover:bg-cream transition-colors"
                            >
                              <User size={14} className="text-forest" />
                              <span>{t('account.profile_security') || 'Profile & Photo'}</span>
                            </Link>

                            <Link
                              to="/account/orders"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-body hover:text-pine hover:bg-cream transition-colors"
                            >
                              <Package size={14} />
                              <span>{t('nav.orders')}</span>
                            </Link>

                            <Link
                              to="/account/addresses"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-body hover:text-pine hover:bg-cream transition-colors"
                            >
                              <MapPin size={14} />
                              <span>{t('nav.addresses')}</span>
                            </Link>

                            <div className="h-px bg-line my-1" />

                            <button
                              type="button"
                              onClick={() => {
                                setIsUserMenuOpen(false);
                                logout();
                              }}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[#A64444] hover:bg-[#F9EFEF] transition-colors w-full text-left cursor-pointer"
                            >
                              <LogOut size={14} />
                              <span>{t('nav.sign_out')}</span>
                            </button>
                          </div>
                        </>
                      )}
                    </>
              </div>
            ) : (
              <Link
                to="/login"
                className="nav-login"
                aria-label={t('nav.sign_in')}
              >
                <User size={17} />
                <span className="max-[540px]:hidden">{t('nav.sign_in') || 'Sign In'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
