export default function MobileBottomNav() {
  return (
    <nav className="rx-bottom-nav roxr-bottom-nav" aria-label="Bottom navigation">
      <button type="button" className="rx-bottom-item roxr-bottom-nav-item active" aria-label="Home" aria-current="page" id="roxr-nav-home">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
        <span>Home</span>
        <span className="roxr-bottom-nav-bar rx-bottom-bar" aria-hidden="true" />
      </button>
      <button type="button" className="rx-bottom-item roxr-bottom-nav-item" aria-label="Shop" id="roxr-nav-shop">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>
        <span>Shop</span>
      </button>
      <button type="button" className="rx-bottom-item roxr-bottom-nav-item" aria-label="Categories" id="roxr-nav-categories">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.6 3.5H4a1 1 0 0 0-1 1V13l8.5 8.5a2 2 0 0 0 2.8 0l6.2-6.2a2 2 0 0 0 0-2.8L12.6 3.5z" /><circle cx="7.5" cy="8.5" r="1.4" /></svg>
        <span>Categories</span>
      </button>
      {/* Account/Cart live in the header dropdown (see SiteHeader) so the
          fixed bottom bar stays to Home/Shop/Categories only. */}
    </nav>
  );
}
