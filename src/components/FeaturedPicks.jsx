import { useEffect, useState } from 'react';
import Picture from './Picture.jsx';

const isBestseller = (p) => /bestseller/i.test(`${p.badge || ''}`);

export default function FeaturedPicks() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    refresh(); // catalogue may already be loaded before this lazy chunk mounts
    document.addEventListener('roxr:products-loaded', refresh);
    return () => document.removeEventListener('roxr:products-loaded', refresh);
  }, []);
  const all = (window.ROXRStore?.getProducts?.() || []).filter(p => p.published !== false);
  const flagged = all.filter(isBestseller);
  const products = (flagged.length >= 4 ? flagged : all)
    .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
    .slice(0, 8);
  if (!products.length) return null;
  const openProduct = (event, id) => {
    if (typeof window.ROXRStore?.openProduct !== 'function') return;
    event.preventDefault();
    window.ROXRStore.openProduct(id);
  };
  return (
    <section className="rx-arrivals section-wrap" id="featured-picks" aria-labelledby="featured-picks-title">
      <div className="rx-arrivals-head section-heading">
        <div>
          <p className="eyebrow">CURATED FOR YOU</p>
          <h2 id="featured-picks-title">ROXR <em>FEATURED PICKS.</em></h2>
          <p className="section-subtitle">The pieces the crowd keeps coming back for.</p>
        </div>
        <span aria-live="polite">{products.length} featured {products.length === 1 ? 'piece' : 'pieces'}</span>
      </div>
      <div className="category-tile-grid roxr-rail" role="region" aria-label="Featured products" tabIndex={0}>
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
