import { useEffect } from 'react';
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

export default function StorefrontPage() {
  useEffect(() => {
    let active = true;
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
    <SiteFooter /><Overlay /><CartDrawer /><FitDrawer /><SearchDrawer /><ServiceDrawer /><SupportBubble /><Toast />
  </>;
}
