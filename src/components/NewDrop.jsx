import Picture from './Picture.jsx';

export default function NewDrop() {
  const shopDrop = (e) => {
    e.preventDefault();
    if (typeof window.ROXRStore?.setFilter === 'function') window.ROXRStore.setFilter('All');
  };
  return (
    <section className="rx-drop" id="drop" aria-label="New drop">
      <Picture name="categories/mens-streetwear-hero" alt="ROXR streetwear campaign" sizes="100vw" width={1600} eager />
      <div className="rx-drop-shade" aria-hidden="true" />
      <div className="rx-drop-stamp" aria-hidden="true">NEW<br />DROP<br /><b>✳</b></div>
      <div className="rx-drop-copy drop-copy">
        <p className="eyebrow light">NEW DROP · 01</p>
        <h2>MORE THAN<br /><em>JUST CLOTHES.</em></h2>
        <p>More than fashion — it’s a statement.</p>
        <a className="rx-btn-dark" href="#best" data-filter="All" onClick={shopDrop}>SHOP THE DROP <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
