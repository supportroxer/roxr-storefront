import { useEffect } from 'react';
import { authClient } from '../lib/auth.js';
import Announcement from '../components/Announcement.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import HeroBanner from '../components/HeroBanner.jsx';
import CategoryChips from '../components/CategoryChips.jsx';
import TrustStrip from '../components/TrustStrip.jsx';
import RecentlyViewed from '../components/RecentlyViewed.jsx';
import ShopByStyle from '../components/ShopByStyle.jsx';
import ShopCategories from '../components/ShopCategories.jsx';
import NewDrop from '../components/NewDrop.jsx';
import BestSellers from '../components/BestSellers.jsx';
import FullLook from '../components/FullLook.jsx';
import FitPromo from '../components/FitPromo.jsx';
import Story from '../components/Story.jsx';
import Quality from '../components/Quality.jsx';
import FabricStory from '../components/FabricStory.jsx';
import Oversized from '../components/Oversized.jsx';
import WhyRoxr from '../components/WhyRoxr.jsx';
import FinalCta from '../components/FinalCta.jsx';
import SocialStrip from '../components/SocialStrip.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Overlay from '../components/Overlay.jsx';
import CartDrawer from '../components/CartDrawer.jsx';
import SavedDrawer from '../components/SavedDrawer.jsx';
import FitDrawer from '../components/FitDrawer.jsx';
import SearchDrawer from '../components/SearchDrawer.jsx';
import ServiceDrawer from '../components/ServiceDrawer.jsx';
import SupportBubble from '../components/SupportBubble.jsx';
import Toast from '../components/Toast.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';

export default function StorefrontPage() {
  useEffect(() => {
    let active = true;
    // Initialize on page load so Supabase can complete email confirmation redirects.
    authClient().catch(error => console.error('Account service could not start:', error));
    (async () => {
      await import('../legacy/app.js');
      if (active) await import('../legacy/features.js');
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Announcement />
      <SiteHeader />
      <main id="home" className="roxr-page-bottom-padding">
        <HeroBanner />
        <CategoryChips />
        <TrustStrip />
        <RecentlyViewed />
        <ShopByStyle />
        <ShopCategories />
        <NewDrop />
        <BestSellers />
        <FullLook />
        <FitPromo />
        <Story />
        <Quality />
        <FabricStory />
        <Oversized />
        <WhyRoxr />
        <FinalCta />
        <SocialStrip />
      </main>
      <SiteFooter />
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
  );
}
