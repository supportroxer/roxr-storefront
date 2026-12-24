import { lazy, Suspense, useEffect } from 'react';
import Announcement from '../components/Announcement.jsx';
import SiteHeader from '../components/SiteHeader.jsx';

const SiteFooter = lazy(() => import('../components/SiteFooter.jsx'));
const Overlay = lazy(() => import('../components/Overlay.jsx'));
const CartDrawer = lazy(() => import('../components/CartDrawer.jsx'));
const SavedDrawer = lazy(() => import('../components/SavedDrawer.jsx'));
const FitDrawer = lazy(() => import('../components/FitDrawer.jsx'));
const SearchDrawer = lazy(() => import('../components/SearchDrawer.jsx'));
const ServiceDrawer = lazy(() => import('../components/ServiceDrawer.jsx'));
const Toast = lazy(() => import('../components/Toast.jsx'));
const MobileBottomNav = lazy(() => import('../components/MobileBottomNav.jsx'));

// Dedicated product page (/products/<slug>): same header/footer/drawers as the
// storefront; the detail itself is rendered by the legacy product renderer
// into #product-page-root (page mode in features.js), so gallery, size
// finder/guide, quantity, wishlist, related products and COD/checkout
// behaviour stay identical to the former drawer implementation.
export default function ProductPage() {
  useEffect(() => {
    let active = true;
    let observer;
    const required = ['#product-grid', '#feature-drawer', '#overlay', '#toast'];
    const ready = () => required.every(selector => document.querySelector(selector));
    const start = async () => {
      if (!active) return;
      await import('../legacy/app.js');
      if (active) await import('../legacy/features.js');
    };
    if (ready()) start();
    else {
      observer = new MutationObserver(() => {
        if (!ready()) return;
        observer.disconnect();
        start();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, []);

  return (
    <>
      <Announcement />
      <SiteHeader />
      <main id="home" className="roxr-page-bottom-padding product-page-main">
        <div className="section-wrap">
          <nav className="product-breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span aria-hidden="true">›</span>
            <a href="/#best">Shop</a>
            <span aria-hidden="true">›</span>
            <span aria-current="page" data-breadcrumb-product>Product</span>
          </nav>
          <div id="product-page-root" aria-live="polite">
            <div className="roxr-skeleton" aria-hidden="true" />
          </div>
          {/* app.js binds to #product-grid; details render into
              #product-page-root instead of theming the drawer on this page. */}
          <div id="product-grid" hidden aria-hidden="true" />
        </div>
      </main>
      <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><SiteFooter /></Suspense>
      <Suspense fallback={null}>
        <Overlay />
        <CartDrawer />
        <SavedDrawer />
        <FitDrawer />
        <SearchDrawer />
        <ServiceDrawer />
        <Toast />
        <MobileBottomNav />
      </Suspense>
    </>
  );
}
