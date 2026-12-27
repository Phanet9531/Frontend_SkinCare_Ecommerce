import React, { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion';
import AnnouncementBar from './AnnouncementBar';
import FlashSaleBanner from '../promotions/FlashSaleBanner';
import './Storefront.css';
import Header from './Header';
import MobileMenu from '../navigation/MobileMenu';
import SearchOverlay from './SearchOverlay';
import Footer from './Footer';
import AdminChat from './AdminChat';
import CartDrawer from '../cart/CartDrawer';
import ToastContainer from '../feedback/ToastContainer';
import GoogleOneTapPrompt from '../auth/GoogleOneTapPrompt';
import ScrollToTop from './ScrollToTop';

export default function AppLayout() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const reduced = useReducedMotion();
  const section = location.pathname.split('/')[1] || 'home';
  const isReceipt = location.pathname === '/order-success' ||
    (location.pathname === '/checkout' && Boolean(location.state?.order?.invoice_number));

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: 'var(--color-bg)' }}>
      {/* Accessible Skip to Content Link for Keyboard and Screen Reader Users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-pine focus:text-white focus:rounded-full focus:shadow-xl focus:text-xs focus:font-medium focus:ring-2 focus:ring-forest"
      >
        Skip to main content
      </a>

      <ScrollToTop />
      {!isReceipt && <AnnouncementBar />}
      {!isReceipt && <FlashSaleBanner />}
      <Header
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      <LazyMotion features={domAnimation}>
        <m.main
          data-section={section}
          initial={reduced ? false : { opacity: .5 }}
          animate={{ opacity: 1 }}
          transition={{ duration: .24 }}
          id="main-content"
          role="main"
          tabIndex="-1"
          key={location.pathname}
          className="focus:outline-none"
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          <Outlet />
        </m.main>
      </LazyMotion>

      <Footer />
      <AdminChat key={location.key} />
      <CartDrawer />
      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
      {isMobileMenuOpen && (
        <MobileMenu
          onClose={() => setIsMobileMenuOpen(false)}
          onOpenSearch={() => setIsSearchOpen(true)}
        />
      )}
      <ToastContainer />
      {!isReceipt && <GoogleOneTapPrompt />}
    </div>
  );
}
