import Picture from './Picture.jsx';

export default function Oversized() {
  const shop = (e) => {
    e.preventDefault();
    if (typeof window.ROXRStore?.setFilter === 'function') window.ROXRStore.setFilter('Oversized');
  };
  return (
    <section className="rx-oversized" aria-label="Oversized collection">
      <div className="rx-oversized-bg" aria-hidden="true">
        <Picture name="categories/mens-streetwear-hero" alt="" sizes="100vw" width={1600} eager />
      </div>
      <div className="rx-oversized-copy">
        <p className="eyebrow light">THE SIGNATURE FIT</p>
        <h2>OVERSIZED.<br /><em>NOT ORDINARY.</em></h2>
        <p>More room. More attitude. More ROXR.</p>
        <a className="rx-btn-light" href="#best" data-filter="Oversized" onClick={shop}>SHOP OVERSIZED <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
