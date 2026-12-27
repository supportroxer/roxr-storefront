import { useEffect, useRef, useState } from 'react';
import { slugForGenderCategory } from '../lib/collections.js';

const LAYERS = (
  <svg className="mega-layers" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m12 3 9 5-9 5-9-5 9-5z" />
    <path d="m3 13 9 5 9-5" />
  </svg>
);

const MEN_CATS = [
  { title: 'Round Neck', desc: 'Everyday Combed Cotton', gsm: '180 GSM', label: 'LIGHT', weight: 1, category: 'CORE TEE' },
  { title: 'Oversized', desc: 'Heavyweight Streetwear', gsm: '240 GSM', label: 'HEAVYWEIGHT', weight: 3, category: 'OVERSIZED' },
  { title: 'Drop Shoulder', desc: 'Relaxed Street Fit', gsm: '220 GSM', label: 'MID-HEAVY', weight: 2, category: 'Drop Shoulder' },
  { title: 'Acid Wash', desc: 'Vintage Distressed', gsm: '240 GSM', label: 'HEAVYWEIGHT', weight: 3, category: 'Acid Wash' },
];

const WOMEN_CATS = [
  { title: 'Round Neck', desc: 'Soft Everyday Cotton', gsm: '180 GSM', label: 'LIGHT', weight: 1, category: 'CORE TEE' },
  { title: 'Oversized', desc: 'Boxy Comfort Fit', gsm: '220 GSM', label: 'MID-HEAVY', weight: 2, category: 'OVERSIZED' },
  { title: 'Drop Shoulder', desc: 'Casual Relaxed Drape', gsm: '200 GSM', label: 'MID-HEAVY', weight: 2, category: 'Drop Shoulder' },
  { title: 'Crop Top', desc: 'Sculpted Stretch Cotton', gsm: '180 GSM', label: 'LIGHT', weight: 1, category: 'CROP TOP' },
];

function GsmStack({ cat }) {
  return (
    <span className="mega-gsm">
      {LAYERS}
      <span className="mega-gsm-text">
        <strong>{cat.gsm}</strong>
        <span className="mega-weight" data-weight={cat.weight} aria-hidden="true"><i /><i /><i /></span>
        <small>{cat.label}</small>
      </span>
    </span>
  );
}

function MegaCard({ cat, gender }) {
  return (
    <a
      href={`/collections/${slugForGenderCategory(gender, cat.category)}`}
      className="mega-card"
      data-weight={cat.weight}
    >
      <span className="mega-text"><b>{cat.title}</b><small>{cat.desc}</small></span>
      <GsmStack cat={cat} />
    </a>
  );
}

function SheetBody() {
  const [gender, setGender] = useState('Men');
  const cats = gender === 'Men' ? MEN_CATS : WOMEN_CATS;
  const other = gender === 'Men' ? 'Women' : 'Men';
  const otherCats = other === 'Men' ? MEN_CATS : WOMEN_CATS;
  const open = (g, category) => {
    window.location.assign(`/collections/${slugForGenderCategory(g, category)}`);
  };
  return (
    <>
      <div className="mobile-gender-toggle" role="tablist" aria-label="Category audience">
        <button
          type="button"
          role="tab"
          data-mobile-gender="Men"
          aria-selected={gender === 'Men'}
          className={gender === 'Men' ? 'active' : ''}
          onClick={() => setGender('Men')}
        >
          MEN
        </button>
        <button
          type="button"
          role="tab"
          data-mobile-gender="Women"
          aria-selected={gender === 'Women'}
          className={gender === 'Women' ? 'active' : ''}
          onClick={() => setGender('Women')}
        >
          WOMEN
        </button>
      </div>
      <div className="mobile-category-cards" data-mobile-category-cards>
        {cats.map(cat => (
          <button
            type="button"
            key={cat.title}
            className="mobile-category-card"
            data-weight={cat.weight}
            data-mobile-category={cat.category}
            data-mobile-category-gender={gender}
            onClick={() => open(gender, cat.category)}
          >
            <span className="mega-text"><b>{cat.title}</b><small>{cat.desc}</small></span>
            <GsmStack cat={cat} />
          </button>
        ))}
      </div>
      <p className="mobile-quick-label" data-quick-label>{other.toUpperCase()} QUICK SWITCH</p>
      <div className="mobile-category-chips" data-mobile-quick aria-label="Quick switch category">
        {otherCats.map(cat => (
          <button
            type="button"
            key={cat.title}
            data-mobile-category={cat.category}
            data-mobile-category-gender={other}
            onClick={() => open(other, cat.category)}
          >
            <b>{cat.title}</b><small>• {cat.gsm}</small>
          </button>
        ))}
      </div>
      <p className="mega-guide">ⓘ FABRIC GUIDE: 180 = LIGHT • 220 = MID • 240 = HEAVY</p>
    </>
  );
}

const ICON = {
  sparkles: (<svg viewBox="0 0 24 24"><path d="M12 3l1.9 4.8 4.8 1.9-4.8 1.9L12 16.4l-1.9-4.8L5.3 9.7l4.8-1.9L12 3z" /><path d="M19 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" /></svg>),
  box: (<svg viewBox="0 0 24 24"><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5" /><path d="M12 13v8" /></svg>),
  ruler: (<svg viewBox="0 0 24 24"><rect x="6.5" y="4.5" width="11" height="5.5" rx="1" transform="rotate(45 12 12)" /><path d="m9 15 1.7 1.7M12 12l1.7 1.7M15 9l1.7 1.7" /></svg>),
  refresh: (<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-2.6-6.3" /><path d="M21 3v6h-6" /></svg>),
  whatsapp: (<svg viewBox="0 0 24 24"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z" /><path d="M9.4 9.3c.5 2.4 2.7 4.6 5.1 5.3l1.7-1.7-2.6-1.3-1 .6c-.7-.5-1.3-1.1-1.7-1.7l.6-1-1.3-2.6-.8 2.4z" /></svg>),
  heart: (<svg viewBox="0 0 24 24"><path d="M12 20.5S3.5 15.4 3.5 9.6A4.6 4.6 0 0 1 8 5c1.7 0 3.2.9 4 2.2A4.9 4.9 0 0 1 16 5a4.6 4.6 0 0 1 4.5 4.6c0 5.8-8.5 10.9-8.5 10.9z" /></svg>),
  moon: (<svg viewBox="0 0 24 24"><path d="M20 13.2A8.5 8.5 0 1 1 10.8 4 6.8 6.8 0 0 0 20 13.2z" /></svg>),
  search: (<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6" /><path d="m21 21-4.3-4.3" /></svg>),
  account: (<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>),
  bag: (<svg viewBox="0 0 24 24"><path d="M5 8h14l1 13H4l1-13z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>),
  heartSm: (<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z" /></svg>),
};

function Wordmark() {
  return (
    <span className="rx-wordmark">
      ROXR
      <svg className="rx-logo-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12" /></svg>
    </span>
  );
}

function HeaderMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);
  const go = (action) => {
    setOpen(false);
    action?.();
  };
  return (
    <div className="rx-menu-wrap" ref={rootRef}>
      <button
        type="button"
        className="rx-icon-btn rx-menu-btn"
        id="roxr-menu-open"
        aria-label="Account and more menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="roxr-header-menu"
        ref={buttonRef}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1" fill="currentColor" stroke="none" /></svg>
      </button>
      {open && (
        <div className="rx-menu-panel" id="roxr-header-menu" role="menu" aria-label="Account and more">
          <button type="button" role="menuitem" data-feature="account" onClick={() => go()}>{ICON.account}<span>My Account</span></button>
          <button type="button" role="menuitem" data-feature="orders" onClick={() => go()}>{ICON.box}<span>My Orders</span></button>
          <button type="button" role="menuitem" className="heart-open" onClick={() => go(() => document.querySelector('#roxr-heart-open')?.click())}>{ICON.heartSm}<span>My Wishlist</span></button>
          <button type="button" role="menuitem" onClick={() => go(() => document.querySelector('#roxr-cart-open')?.click())}>{ICON.bag}<span>Shopping Bag</span></button>
          <button type="button" role="menuitem" data-support-open onClick={() => go()}>{ICON.whatsapp}<span>Customer Support</span></button>
        </div>
      )}
    </div>
  );
}

export default function SiteHeader() {
  return (
    <header className="rx-header" id="roxr-site-header">
      <button className="rx-burger" type="button" aria-label="Open menu" aria-expanded="false" id="roxr-hamburger">
        <span />
      </button>

      <div className="rx-logo">
        <a className="rx-wordmark-link" href="#home" aria-label="ROXR home">
          <Wordmark />
        </a>
        <div className="rx-tagline" id="roxr-tagline">OWN YOUR CHAOS.</div>
      </div>

      <div className="rx-actions">
        <div className="rx-search" role="search">
          <input id="roxr-header-search-input" type="search" placeholder="Search" aria-label="Search products" autoComplete="off" />
          {ICON.search}
        </div>
        <button type="button" className="roxr-theme-toggle rx-theme-toggle" id="roxr-theme-toggle" aria-label="Switch to dark theme" aria-pressed="false">
          {ICON.moon}
        </button>
        <button className="rx-icon-btn search-open rx-search-mobile" type="button" aria-label="Search products" id="roxr-search-open">
          {ICON.search}
        </button>
        <button className="rx-icon-btn heart-open" type="button" aria-label="Open saved items" id="roxr-heart-open">
          {ICON.heartSm}
          <span className="rx-badge roxr-badge" id="roxr-saved-badge" hidden>0</span>
        </button>
        <button className="rx-icon-btn" type="button" data-feature="account" aria-label="Account" id="roxr-account-open">
          {ICON.account}
        </button>
        <button className="rx-icon-btn cart-open" type="button" aria-label="Open shopping bag" id="roxr-cart-open">
          {ICON.bag}
          <span className="rx-badge roxr-badge" id="roxr-cart-badge">0</span>
        </button>
        <HeaderMenu />
      </div>

      <nav className="rx-nav main-nav" id="roxr-main-nav" aria-label="Shop categories">
        <a className="rx-nav-link roxr-nav-home" href="#home">Home</a>
        <div className="rx-nav-item" data-mega-item data-mega-gender="Men">
          <a className="rx-nav-toggle main-nav-toggle" href="/collections/men" data-nav-toggle aria-expanded="false" aria-controls="roxr-panel-men">
            Men <span aria-hidden="true">▾</span>
          </a>
          <div className="mega-menu nav-panel" id="roxr-panel-men" role="menu" aria-label="Men categories" hidden>
            <p className="mega-col-head"><i aria-hidden="true" />MEN</p>
            {MEN_CATS.map(cat => <MegaCard key={cat.title} cat={cat} gender="Men" />)}
            <p className="mega-guide">ⓘ FABRIC GUIDE: 180 GSM = LIGHT • 200–220 GSM = MID-HEAVY • 240 GSM = HEAVYWEIGHT</p>
          </div>
        </div>
        <div className="rx-nav-item" data-mega-item data-mega-gender="Women">
          <a className="rx-nav-toggle main-nav-toggle" href="/collections/women" data-nav-toggle aria-expanded="false" aria-controls="roxr-panel-women">
            Women <span aria-hidden="true">▾</span>
          </a>
          <div className="mega-menu nav-panel" id="roxr-panel-women" role="menu" aria-label="Women categories" hidden>
            <p className="mega-col-head is-active"><i aria-hidden="true" />WOMEN</p>
            {WOMEN_CATS.map(cat => <MegaCard key={cat.title} cat={cat} gender="Women" />)}
            <p className="mega-guide">ⓘ FABRIC GUIDE: 180 GSM = LIGHT • 200–220 GSM = MID-HEAVY • 240 GSM = HEAVYWEIGHT</p>
          </div>
        </div>
        <div className="rx-nav-item" data-mega-item data-mega-gender="New">
          <a className="rx-nav-link rx-nav-extra" href="/collections/new-arrivals" data-nav-toggle aria-expanded="false" aria-controls="roxr-panel-new">New Arrivals <span aria-hidden="true">▾</span></a>
          <div className="mega-menu nav-panel" id="roxr-panel-new" role="menu" aria-label="New arrivals shortcuts" hidden>
            <a className="mega-card nav-shortcut" href="/collections/new-arrivals"><span className="mega-text"><b>All New Arrivals</b><small>Just landed this season</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/oversized"><span className="mega-text"><b>Oversized</b><small>Heavyweight fits</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/crop-top"><span className="mega-text"><b>Crop Tops</b><small>New-season cuts</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/hoodies"><span className="mega-text"><b>Hoodies</b><small>Fresh fleece drops</small></span></a>
          </div>
        </div>
        <div className="rx-nav-item" data-mega-item data-mega-gender="Bestsellers">
          <a className="rx-nav-link rx-nav-extra" href="/collections/bestsellers" data-nav-toggle aria-expanded="false" aria-controls="roxr-panel-best">Bestsellers <span aria-hidden="true">▾</span></a>
          <div className="mega-menu nav-panel" id="roxr-panel-best" role="menu" aria-label="Bestseller shortcuts" hidden>
            <a className="mega-card nav-shortcut" href="/collections/bestsellers"><span className="mega-text"><b>All Bestsellers</b><small>Most bought pieces</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/oversized"><span className="mega-text"><b>Oversized</b><small>Crowd favourites</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/men"><span className="mega-text"><b>Men</b><small>Men's top sellers</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/women"><span className="mega-text"><b>Women</b><small>Women's top sellers</small></span></a>
          </div>
        </div>
        <div className="rx-nav-item" data-mega-item data-mega-gender="ShopAll">
          <a className="rx-nav-link" href="/collections/all" id="roxr-nav-shop-link" data-nav-toggle aria-expanded="false" aria-controls="roxr-panel-shop">Shop All <span aria-hidden="true">▾</span></a>
          <div className="mega-menu nav-panel" id="roxr-panel-shop" role="menu" aria-label="Shop all shortcuts" hidden>
            <a className="mega-card nav-shortcut" href="/collections/all"><span className="mega-text"><b>Shop All</b><small>The full catalogue</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/men"><span className="mega-text"><b>Men</b><small>Men's collection</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/women"><span className="mega-text"><b>Women</b><small>Women's collection</small></span></a>
            <a className="mega-card nav-shortcut" href="/collections/hoodies"><span className="mega-text"><b>Hoodies</b><small>Fleece essentials</small></span></a>
          </div>
        </div>
        <button type="button" className="rx-nav-link" data-feature="track">Track Order</button>
        <a className="rx-nav-link rx-nav-extra" href="/collections/all">Collections</a>
        <button type="button" className="rx-nav-link rx-nav-utility heart-open">Saved items</button>
        <button type="button" className="rx-nav-link rx-nav-utility" data-feature="account">Account</button>
      </nav>

      <div className="drawer mobile-category-sheet" id="mobile-category-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-category-title" aria-hidden="true" inert>
        <div className="mobile-category-head">
          <h2 id="mobile-category-title">Shop by category</h2>
          <button type="button" className="close-drawer" id="mobile-category-close" aria-label="Close categories">×</button>
        </div>
        <SheetBody />
      </div>

      <aside className="drawer mobile-nav-drawer" id="mobile-nav-drawer" aria-label="Mobile navigation" aria-hidden="true" inert>
        <div className="drawer-head">
          <div className="mobile-drawer-logo">
            <Wordmark />
            <small>OWN YOUR CHAOS.</small>
          </div>
          <button className="close-drawer" id="mobile-nav-close" aria-label="Close menu">×</button>
        </div>
        <nav className="mobile-nav-list" aria-label="Quick links">
          <button type="button" data-mobile-nav-link="new"><span aria-hidden="true">{ICON.sparkles}</span><span>New Arrivals &amp; Best Sellers</span><b className="mobile-nav-hot">HOT</b></button>
          <button type="button" data-feature="track"><span aria-hidden="true">{ICON.box}</span><span>Track Your Order</span><b aria-hidden="true">›</b></button>
          <button type="button" data-feature="size"><span aria-hidden="true">{ICON.ruler}</span><span>Size &amp; GSM Fabric Guide</span><b aria-hidden="true">›</b></button>
          <button type="button" data-feature="returns"><span aria-hidden="true">{ICON.refresh}</span><span>Easy 7-Day Returns &amp; Exchange</span><b aria-hidden="true">›</b></button>
          <button type="button" data-feature="contact"><span aria-hidden="true">{ICON.whatsapp}</span><span>WhatsApp &amp; Customer Support</span><b aria-hidden="true">›</b></button>
          <button type="button" className="heart-open"><span aria-hidden="true">{ICON.heart}</span><span>Saved Items</span><b aria-hidden="true">›</b></button>
          <button type="button" className="roxr-theme-toggle mobile-nav-theme" aria-label="Switch to dark theme" aria-pressed="false"><span aria-hidden="true">{ICON.moon}</span><span>Dark theme</span></button>
        </nav>
        <button type="button" className="button button-dark mobile-nav-shopall" id="mobile-nav-shopall">SHOP ALL COLLECTIONS <span aria-hidden="true">→</span></button>
        <div className="mobile-nav-social">
          <a href="#" data-social-link aria-label="ROXR on Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.3" cy="6.7" r="1.1" fill="currentColor" stroke="none" /></svg></a>
          <a href="#" data-social-link aria-label="ROXR on Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 21v-7h2.6l.4-3h-3V9.1c0-.9.3-1.5 1.6-1.5h1.5V4.9c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V11H8.8v3h2.6v7h3.1z" /></svg></a>
          <a href="#" data-social-link aria-label="ROXR on WhatsApp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-12.4 7.5L3 21l2-5.4A8.5 8.5 0 1 1 21 11.5z" /></svg></a>
        </div>
        <p className="mobile-nav-foot">OWN YOUR CHAOS. • ROXR STREETWEAR v2.0</p>
      </aside>
    </header>
  );
}
