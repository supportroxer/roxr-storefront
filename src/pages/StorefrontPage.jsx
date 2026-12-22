import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Announcement from '../components/Announcement.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import HeroBanner from '../components/HeroBanner.jsx';
import CategoryChips from '../components/CategoryChips.jsx';
import TrustStrip from '../components/TrustStrip.jsx';
import RecentlyViewed from '../components/RecentlyViewed.jsx';

const ShopCategories = lazy(() => import('../components/ShopCategories.jsx'));
const NewDrop = lazy(() => import('../components/NewDrop.jsx'));
const BestSellers = lazy(() => import('../components/BestSellers.jsx'));
const NewArrivals = lazy(() => import('../components/NewArrivals.jsx'));
const FullLook = lazy(() => import('../components/FullLook.jsx'));
const FeaturedPicks = lazy(() => import('../components/FeaturedPicks.jsx'));
const FitPromo = lazy(() => import('../components/FitPromo.jsx'));
const Story = lazy(() => import('../components/Story.jsx'));
const Quality = lazy(() => import('../components/Quality.jsx'));
const FabricStory = lazy(() => import('../components/FabricStory.jsx'));
const Oversized = lazy(() => import('../components/Oversized.jsx'));
const WhyRoxr = lazy(() => import('../components/WhyRoxr.jsx'));
const FinalCta = lazy(() => import('../components/FinalCta.jsx'));
const SocialStrip = lazy(() => import('../components/SocialStrip.jsx'));
const SiteFooter = lazy(() => import('../components/SiteFooter.jsx'));
const Overlay = lazy(() => import('../components/Overlay.jsx'));
const CartDrawer = lazy(() => import('../components/CartDrawer.jsx'));
const SavedDrawer = lazy(() => import('../components/SavedDrawer.jsx'));
const FitDrawer = lazy(() => import('../components/FitDrawer.jsx'));
const SearchDrawer = lazy(() => import('../components/SearchDrawer.jsx'));
const ServiceDrawer = lazy(() => import('../components/ServiceDrawer.jsx'));
const SupportBubble = lazy(() => import('../components/SupportBubble.jsx'));
const Toast = lazy(() => import('../components/Toast.jsx'));
const MobileBottomNav = lazy(() => import('../components/MobileBottomNav.jsx'));

const BelowFold = () => (
  <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}>
    <>
      <NewArrivals />
      <BestSellers />
      <NewDrop />
      <ShopCategories />
    </>
  </Suspense>
);

const BelowFoldRest = () => (
  <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}>
    <>
      <FullLook />
      <FeaturedPicks />
      <FitPromo />
      <Story />
      <Quality />
      <FabricStory />
      <Oversized />
      <WhyRoxr />
      <SocialStrip />
      <TrustStrip />
      <FinalCta />
    </>
  </Suspense>
);

// Mount the long tail only when the shopper gets near it; this keeps first paint light.
function DeferredRest() {
  const [show, setShow] = useState(false);
  const sentinel = useRef(null);
  useEffect(() => {
    if (show) return undefined;
    if (!('IntersectionObserver' in window)) {
      setShow(true);
      return undefined;
    }
    const element = sentinel.current;
    if (!element) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setShow(true);
        observer.disconnect();
      },
      { rootMargin: '400px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [show]);
  return (
    <>
      {!show && <div ref={sentinel} className="roxr-skeleton" style={{ minHeight: 480 }} aria-hidden="true" />}
      {show && <BelowFoldRest />}
    </>
  );
}

const Drawers = () => (
  <Suspense fallback={null}>
    <>
      <Overlay />
      <CartDrawer />
      <SavedDrawer />
      <FitDrawer />
      <SearchDrawer />
      <ServiceDrawer />
      <SupportBubble />
      <Toast />
      <MobileBottomNav />
    </>
  </Suspense>
);

export default function StorefrontPage() {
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
      // Lazy sections mount after this effect; bind legacy UI only when their shells exist.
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
        <HeroBanner />
        <CategoryChips />
        <RecentlyViewed />
        <BelowFold />
        <DeferredRest />
      </main>
      <Suspense fallback={<div className="roxr-skeleton" aria-hidden="true" />}><SiteFooter /></Suspense>
      <Drawers />
    </>
  );
}
