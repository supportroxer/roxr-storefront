import { useEffect, useRef, useState } from 'react';
import Picture from './Picture.jsx';

// Keys resolve through the shared image helper to local AVIF/WebP/JPEG assets.
const menHero = 'categories/mens-streetwear-hero-ai';
const womenHero = 'categories/women-hero-ai';
const menGraphic = 'categories/men-graphic-tee';
const menHoodieBlack = 'categories/men-black-hoodie';
const menStreetFit = 'categories/men-street-fit';
const menCoreTee = 'categories/men-core-tee';
const menUrbanTee = 'categories/men-urban-tee';
const menHoodieGreen = 'categories/men-green-hoodie';
const menPolo = 'categories/men-polo';
const menHoodie = 'categories/men-hoodie';
const womenYellowTie = 'categories/women-yellow-tie';
const womenRuffle = 'categories/women-ruffle-blouse';
const womenCheckVest = 'categories/women-check-vest';
const womenPolka = 'categories/women-polka-halter';
const womenClassicTee = 'categories/women-classic-tee';
const womenCropTop = 'categories/women-crop-top';
const womenOversized = 'categories/women-oversized-tee';

const womenProducts = [
  { title: 'Tie-neck blouse', image: womenYellowTie, alt: 'Pastel yellow blouse with a tie neckline', note: 'A polished everyday layer', price: '₹1,299' },
  { title: 'Ruffle blouse', image: womenRuffle, alt: 'Chocolate brown ruffle blouse', note: 'Soft texture, easy styling', price: '₹1,199' },
  { title: 'Check vest top', image: womenCheckVest, alt: 'Blue and white gingham sleeveless top', note: 'A light, layered favourite', price: '₹999' },
  { title: 'Polka halter', image: womenPolka, alt: 'White polka dot ruffle halter top', note: 'Made for statement looks', price: '₹1,099' },
  { title: 'Classic tee', image: womenClassicTee, alt: 'Classic white women’s tee', note: 'The everyday essential', price: '₹699' },
  { title: 'Relaxed crop tee', image: womenCropTop, alt: 'Relaxed fit crop tee', note: 'An easy weekend fit', price: '₹799' },
  { title: 'Oversized tee', image: womenOversized, alt: 'Oversized women’s streetwear tee', note: 'Room to move, built to last', price: '₹899' },
  { title: 'Golden hour top', image: 'categories/best-seller-ruffle-blouse', alt: 'Model in a gold evening top', note: 'A little extra for going out', price: '₹1,499' },
];

const menProducts = [
  { title: 'Chaos graphic tee', image: menGraphic, alt: 'Black ROXR graphic tee on a model', note: 'Heavyweight · 240 GSM', price: '₹1,299' },
  { title: 'Loft hoodie', image: menHoodieBlack, alt: 'Black hoodie styled in a modern loft', note: 'Warm fleece · Relaxed fit', price: '₹1,499' },
  { title: 'Night-run street tee', image: menStreetFit, alt: 'Black streetwear look photographed at night', note: 'Relaxed fit · Everyday wear', price: '₹999' },
  { title: 'Core black tee', image: menCoreTee, alt: 'Minimal black everyday tee', note: 'Soft cotton · Regular fit', price: '₹799' },
  { title: 'Urban graphic tee', image: menUrbanTee, alt: 'Graphic tee styled in the city', note: 'Street graphic · Easy fit', price: '₹1,099' },
  { title: 'Forest fleece hoodie', image: menHoodieGreen, alt: 'Forest green fleece hoodie', note: 'Brushed fleece · Relaxed fit', price: '₹1,599' },
  { title: 'Essential polo', image: menPolo, alt: 'Black essential polo shirt', note: 'Structured collar · Soft cotton', price: '₹999' },
  { title: 'ROXR green hoodie', image: menHoodie, alt: 'Green ROXR hoodie styled on a model', note: 'Heavyweight · Made to move', price: '₹1,699' },
];

// The one merged category row: distinct photo per card. Every card applies a
// real filter through the same setFilter path the chips/filter buttons use.
const mergedCategories = [
  { title: 'Round Neck', image: 'products/roxr-black-tee-front', filter: 'CORE TEE' },
  { title: 'Oversized', image: menUrbanTee, filter: 'OVERSIZED', pos: '68% 20%' },
  { title: 'French Terry', image: menHoodie, filter: 'French terry' },
  { title: 'Polo', image: menPolo, filter: 'Polo' },
  { title: 'Crop Top', image: womenOversized, filter: 'Crop' },
  { title: 'Women', image: 'categories/womens-tops-hero', filter: 'Women', pos: '72% 20%' },
  { title: 'Hoodies', image: menHoodieGreen, filter: 'Hoodie', pos: '78% 20%' },
  { title: 'Sweatshirts', image: menHoodieBlack, filter: 'Hoodie' },
  { title: 'Jackets', image: menStreetFit, filter: 'Men', pos: '38% 20%' },
];

function useRailEdges(ref, dependency) {
  const [edges, setEdges] = useState({ left: true, right: false });
  useEffect(() => {
    const rail = ref.current;
    if (!rail) return undefined;
    const update = () =>
      setEdges({ left: rail.scrollLeft <= 1, right: rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1 });
    update();
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      rail.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [ref, dependency]);
  return edges;
}

function Collection({ gender, eyebrow, title, image, alt, headline, action, products, className = '' }) {
  const railRef = useRef(null);
  const edges = useRailEdges(railRef, products.length);
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    document.addEventListener('roxr:products-loaded', refresh);
    return () => document.removeEventListener('roxr:products-loaded', refresh);
  }, []);
  const findMatch = (name) => (window.ROXRStore?.getProducts?.() || []).find(p => String(p.name || '').toLowerCase() === name.toLowerCase());
  const scrollRail = (direction) => railRef.current?.scrollBy({ left: direction * railRef.current.clientWidth * 0.82, behavior: 'smooth' });
  const openTile = (event, product) => {
    const match = findMatch(product.title);
    if (!match || typeof window.ROXRStore?.openProduct !== 'function') return;
    event.preventDefault();
    window.ROXRStore.openProduct(match.id);
  };
  return <div className={`shop-category-collection ${className}`}>
    <div className="shop-category-title">
      <div><p className="eyebrow">{eyebrow}</p><h3>{title}</h3></div>
      <span>{products.length} featured pieces</span>
    </div>
    <a className={`category-hero category-hero-${gender.toLowerCase()}`} href="#best" data-collection-category="All" data-gender={gender}>
      <Picture name={image} alt={alt} sizes="(max-width: 767px) 100vw, 50vw" width={1280} />
      <span className="category-hero-shade" aria-hidden="true"></span>
      <span className="category-hero-copy"><strong>{headline}</strong><span>{action} <b aria-hidden="true">↗</b></span></span>
    </a>
    <div className="horizontal-rail-wrap">
      <div className="category-tile-grid roxr-rail" ref={railRef} role="region" aria-label={`${title} featured products`} tabIndex={0}>
        {products.map((product, index) => {
          const match = findMatch(product.title);
          const pid = match?.id;
          const saved = pid ? !!window.ROXRStore?.isSaved?.(pid) : false;
          const colors = Array.isArray(match?.colors) ? match.colors.filter(c => /^#[0-9a-f]{6}$/i.test(String(c))) : [];
          return <a className="category-tile" href="#best" data-collection-category="All" data-gender={gender} onClick={(e) => openTile(e, product)} key={product.title}>
            <span className="category-tile-image"><Picture name={product.image} alt={product.alt} sizes="(max-width: 767px) 45vw, 220px" width={480} eager={index < 4} /></span>
            {pid && <button type="button" className={`category-tile-heart${saved ? ' saved' : ''}`} aria-label={saved ? `Remove ${product.title} from saved items` : `Save ${product.title}`} aria-pressed={saved} onClick={async (e) => { e.preventDefault(); e.stopPropagation(); await window.ROXRStore?.toggleWishlist?.(pid, e.currentTarget); setTick(t => t + 1); }}>{saved ? '♥' : '♡'}</button>}
            <span className="category-tile-copy"><strong>{product.title}</strong><b>{product.price}</b><small>{product.note}</small>{colors.length > 0 && <span className="category-tile-swatches" aria-hidden="true">{colors.map(c => <i key={c} style={{ background: c }} />)}</span>}</span>
          </a>;
        })}
      </div>
      <div className="horizontal-rail-controls" aria-label={`${title} carousel controls`}>
        <button type="button" onClick={() => scrollRail(-1)} disabled={edges.left} aria-label={`Scroll ${title} products left`}>‹</button>
        <button type="button" onClick={() => scrollRail(1)} disabled={edges.right} aria-label={`Scroll ${title} products right`}>›</button>
      </div>
    </div>
  </div>;
}

export default function ShopCategories() {
  const handleMergedClick = (event, category) => {
    event.preventDefault();
    if (typeof window.ROXRStore?.setFilter === 'function') { window.ROXRStore.setFilter(category.filter); return; }
    document.querySelector(`.filter[data-filter="${category.filter}"]`)?.click();
  };
  return <section className="shop-categories section-wrap" id="shop-categories" aria-label="Shop ROXR collections">
    <div className="shop-categories-heading">
      <p className="eyebrow">SHOP BY CATEGORY</p>
      <h2>FIND YOUR <em>FIT.</em></h2>
      <p>Explore the latest ROXR styles for every day.</p>
    </div>
    <div className="merged-cat-grid roxr-rail" role="region" aria-label="Browse clothing categories" tabIndex={0}>
      {mergedCategories.map((category, index) => (
        <a
          className="merged-cat-card"
          href="#best"
          key={category.title}
          aria-label={`${index + 1} of ${mergedCategories.length}: ${category.title}`}
          data-filter={category.filter}
          {...(category.pos ? { style: { '--cat-pos': category.pos } } : {})}
          onClick={(e) => handleMergedClick(e, category)}
        >
          <span className="merged-cat-image"><Picture name={category.image} alt={`${category.title} collection`} sizes="(max-width: 767px) 62vw, 180px" width={480} eager={index < 4} /></span>
          <span className="merged-cat-label">{category.title}</span>
        </a>
      ))}
    </div>
    <Collection gender="Women" eyebrow="NEW SEASON · WOMEN" title="Women’s tops" image={womenHero} alt="Model wearing a gold top in a warm boutique" headline={<>TOPS THAT<br />FEEL LIKE YOU.</>} action="Explore women’s tops" products={womenProducts} />
    <Collection gender="Men" eyebrow="ROXR · STREET DIVISION" title="Men’s streetwear" image={menHero} alt="Men’s streetwear look in a bright modern loft" headline={<>MADE FOR<br />THE EVERYDAY.</>} action="Shop men’s streetwear" products={menProducts} className="shop-category-collection-men" />
  </section>;
}
