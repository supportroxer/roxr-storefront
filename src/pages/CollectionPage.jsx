import { lazy, Suspense, useEffect } from 'react';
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
      <main id="home" className="roxr-page-bottom-padding">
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
