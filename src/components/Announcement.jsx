export default function Announcement() {
  return (
    <section className="rx-announcement" aria-label="Store announcements">
      <div className="announcement-item" data-offer="shipping">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" /><circle cx="7" cy="18" r="2" /><circle cx="17" cy="18" r="2" /></svg>
        <span id="roxr-announce-shipping-text">Free Shipping</span>
      </div>
      <div className="divider" aria-hidden="true" />
      <div className="announcement-item" data-offer="returns">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2 6" /><path d="M4 5v6h6" /></svg>
        <span id="roxr-announce-returns-text">Easy 7-Day Returns</span>
      </div>
      <div className="divider" aria-hidden="true" />
      <div className="announcement-item" data-offer="cod">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></svg>
        <span id="roxr-announce-cod-text">COD Available</span>
      </div>
    </section>
  );
}
