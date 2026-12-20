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
      <button type="button" className="rx-bottom-item roxr-bottom-nav-item" aria-label="Account" data-feature="account" id="roxr-nav-account">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c.6-4.5 3.4-7 8-7s7.4 2.5 8 7" /></svg>
        <span>Account</span>
      </button>
      <button type="button" className="rx-bottom-item roxr-bottom-nav-item" aria-label="Shopping bag" aria-haspopup="true" id="roxr-nav-cart">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l1 13H4l1-13z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>
        <span>Cart</span>
        <span className="roxr-bottom-nav-badge rx-bottom-badge" id="roxr-nav-cart-badge">0</span>
      </button>
    </nav>
  );
}
