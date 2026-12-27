import { lazy, Suspense } from 'react';
import { useLegacyBoot } from '../lib/useLegacyBoot.js';
import Announcement from '../components/Announcement.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import BestSellers from '../components/BestSellers.jsx';

const SiteFooter = lazy(() => import('../components/SiteFooter.jsx'));
const Overlay = lazy(() => import('../components/Overlay.jsx'));
const CartDrawer = lazy(() => import('../components/CartDrawer.jsx'));
const SavedDrawer = lazy(() => import('../components/SavedDrawer.jsx'));
const FitDrawer = lazy(() => import('../components/FitDrawer.jsx'));
const SearchDrawer = lazy(() => import('../components/SearchDrawer.jsx'));
const ServiceDrawer = lazy(() => import('../components/ServiceDrawer.jsx'));
const Toast = lazy(() => import('../components/Toast.jsx'));
const MobileBottomNav = lazy(() => import('../components/MobileBottomNav.jsx'));

// Dedicated collection page (/collections/<slug>): the PLP section becomes
// the page (banner -> title -> filters -> infinite-scroll grid). Legacy
// app.js resolves slug -> state from the URL (see applyRouteFilter), so
// refresh, direct access and back/forward all preserve the collection.
export default function CollectionPage() {
  useLegacyBoot();

  return (
    <>
      <Announcement />
      <SiteHeader />
      <main id="home" className="roxr-page-bottom-padding page-enter">
        <div className="section-wrap" style={{ paddingBottom: 0 }}>
          <nav className="product-breadcrumb" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span aria-hidden="true">›</span>
            <a href="/collections/all">Shop</a>
            <span aria-hidden="true">›</span>
            <span aria-current="page" data-breadcrumb-collection>Collection</span>
          </nav>
        </div>
        <BestSellers />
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
