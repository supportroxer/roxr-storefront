import { useEffect } from 'react';
import { authClient } from '../lib/auth.js';
import Announcement from '../components/Announcement.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Hero from '../components/Hero.jsx';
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
import Reviews from '../components/Reviews.jsx';
import FinalCta from '../components/FinalCta.jsx';
import SocialStrip from '../components/SocialStrip.jsx';
import SiteFooter from '../components/SiteFooter.jsx';
import Overlay from '../components/Overlay.jsx';
import CartDrawer from '../components/CartDrawer.jsx';
import FitDrawer from '../components/FitDrawer.jsx';
import SearchDrawer from '../components/SearchDrawer.jsx';
import ServiceDrawer from '../components/ServiceDrawer.jsx';
import SupportBubble from '../components/SupportBubble.jsx';
import Toast from '../components/Toast.jsx';

function MobileBottomNav() {
  return <nav className="mobile-bottom-nav" aria-label="Quick navigation">
    <a href="#home" className="mobile-bottom-link" aria-label="Home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg><span>Home</span></a>
    <a href="#shop-categories" className="mobile-bottom-link" aria-label="Categories"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg><span>Category</span></a>
    <button type="button" className="mobile-bottom-link" data-feature="account" aria-label="My account"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.5 3.4-7 8-7s7.4 2.5 8 7"/></svg><span>My Account</span></button>
  </nav>;
}

export default function StorefrontPage() {
  useEffect(() => {
    let active = true;
    // Initialize on page load so Supabase can complete email confirmation redirects.
    authClient().catch(() => {});
    (async () => {
      await import('../legacy/app.js');
      if (active) await import('../legacy/features.js');
    })();
    return () => { active = false; };
  }, []);

  return <>
    <Announcement /><SiteHeader />
    <main id="home">
      <Hero /><ShopByStyle /><ShopCategories /><NewDrop /><BestSellers /><FullLook /><FitPromo /><Story />
      <Quality /><FabricStory /><Oversized /><WhyRoxr /><Reviews /><FinalCta /><SocialStrip />
    </main>
    <SiteFooter /><Overlay /><CartDrawer /><FitDrawer /><SearchDrawer /><ServiceDrawer /><SupportBubble /><Toast /><MobileBottomNav />
  </>;
}
