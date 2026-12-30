import { useEffect, useState } from 'react';
import Picture from './Picture.jsx';

const isNewArrival = (p) => /new|just in/i.test(`${p.badge || ''} ${p.tag || ''}`);

export default function NewArrivals() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    document.addEventListener('roxr:products-loaded', refresh);
    return () => document.removeEventListener('roxr:products-loaded', refresh);
  }, []);
  const products = (window.ROXRStore?.getProducts?.() || [])
    .filter(p => p.published !== false && isNewArrival(p))
    .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
    .slice(0, 8);
  if (!products.length) return null;
  const openProduct = (event, id) => {
    if (typeof window.ROXRStore?.openProduct !== 'function') return;
    event.preventDefault();
    window.ROXRStore.openProduct(id);
  };
  return (
    <section className="rx-arrivals section-wrap" id="new-arrivals" aria-labelledby="new-arrivals-title">
      <div className="rx-arrivals-head section-heading">
        <div>
          <p className="eyebrow">JUST LANDED</p>
          <h2 id="new-arrivals-title">NEW <em>ARRIVALS.</em></h2>
          <p className="section-subtitle">The latest additions to the ROXR rotation.</p>
        </div>
        <span aria-live="polite">{products.length} new {products.length === 1 ? 'piece' : 'pieces'}</span>
      </div>
      <div className="category-tile-grid roxr-rail" role="region" aria-label="New arrival products" tabIndex={0}>
        {products.map((product, index) => {
          const saved = !!window.ROXRStore?.isSaved?.(product.id);
          const colors = Array.isArray(product.colors) ? product.colors.filter(c => /^#[0-9a-f]{6}$/i.test(String(c))) : [];
          const cmp = Number(product.compareAtPaise) || 0;
          const pricePaise = Number(product.price) * 100;
          const discount = cmp > pricePaise ? Math.round((1 - pricePaise / cmp) * 100) : 0;
          const image = (Array.isArray(product.images) && product.images[0]) || product.image || '';
          return (
            <a className="category-tile" href={product.slug ? `/products/${product.slug}` : '#best'} key={product.id} aria-label={product.name} onClick={(e) => openProduct(e, product.id)}>
              <span className="category-tile-image">
                <Picture name={image} alt={product.name} sizes="(max-width: 767px) 45vw, 300px" width={640} eager />
              </span>
              <button type="button" className={`category-tile-heart${saved ? ' saved' : ''}`} aria-label={saved ? `Remove ${product.name} from saved items` : `Save ${product.name}`} aria-pressed={saved} onClick={async (e) => { e.preventDefault(); e.stopPropagation(); await window.ROXRStore?.toggleWishlist?.(product.id, e.currentTarget); setTick(t => t + 1); }}>{saved ? '♥' : '♡'}</button>
              <span className="category-tile-copy">
                <strong>{product.name}</strong>
                <b>₹{Number(product.price).toLocaleString('en-IN')}</b>
                {discount > 0 && <><s>₹{Number(cmp / 100).toLocaleString('en-IN')}</s><b className="product-discount">-{discount}%</b></>}
                <small>{product.fit || product.tag}</small>
                {colors.length > 0 && <span className="category-tile-swatches" aria-hidden="true">{colors.map(c => <i key={c} style={{ background: c }} />)}</span>}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
