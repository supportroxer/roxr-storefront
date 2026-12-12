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
  { title: 'Golden hour top', image: womenHero, alt: 'Model in a gold evening top', note: 'A little extra for going out', price: '₹1,499' },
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
  const scrollRail = (direction) => railRef.current?.scrollBy({ left: direction * railRef.current.clientWidth * 0.82, behavior: 'smooth' });
  const openTile = (event, product) => {
    const match = (window.ROXRStore?.getProducts?.() || []).find(p => String(p.name || '').toLowerCase() === product.title.toLowerCase());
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
      <span className="category-hero-copy"><small>{eyebrow}</small><strong>{headline}</strong><span>{action} <b aria-hidden="true">↗</b></span></span>
    </a>
    <div className="horizontal-rail-wrap">
      <div className="category-tile-grid" ref={railRef} role="region" aria-label={`${title} featured products`} tabIndex={0}>
        {products.map((product, index) => <a className="category-tile" href="#best" data-collection-category="All" data-gender={gender} onClick={(e) => openTile(e, product)} key={product.title}>
          <span className="category-tile-image"><Picture name={product.image} alt={product.alt} sizes="(max-width: 767px) 45vw, 220px" width={480} /></span>
          <span className="category-tile-copy"><strong>{product.title}</strong><small>{product.note}</small><b>{product.price}</b></span>
        </a>)}
      </div>
      <div className="horizontal-rail-controls" aria-label={`${title} carousel controls`}>
        <button type="button" onClick={() => scrollRail(-1)} disabled={edges.left} aria-label={`Scroll ${title} products left`}>‹</button>
        <button type="button" onClick={() => scrollRail(1)} disabled={edges.right} aria-label={`Scroll ${title} products right`}>›</button>
      </div>
    </div>
  </div>;
}

export default function ShopCategories() {
  const [showAll, setShowAll] = useState(false);
  const quickCategories = [
    { title: 'Hoodies', image: menHoodieBlack, gender: 'Men', category: 'Hoodie' },
    { title: 'Sweatshirts', image: menHoodieGreen, gender: 'Men', category: 'Hoodie' },
    { title: 'Jackets', image: menStreetFit, gender: 'Men', category: 'All' },
    { title: 'T-shirts', image: menGraphic, gender: 'Men', category: 'Tee' },
    { title: 'Women’s tops', image: womenCheckVest, gender: 'Women', category: 'Tee' },
    { title: 'Polos', image: menPolo, gender: 'Men', category: 'Polo' },
  ];
  const quickRailRef = useRef(null);
  const quickEdges = useRailEdges(quickRailRef, showAll);
  const scrollQuickRail = (direction) => quickRailRef.current?.scrollBy({ left: direction * quickRailRef.current.clientWidth * 0.82, behavior: 'smooth' });
  return <section className="shop-categories" id="shop-categories" aria-label="Shop ROXR collections">
    <div className="shop-categories-heading">
      <p className="eyebrow">SHOP BY COLLECTION</p>
      <h2>FIND YOUR <em>FIT.</em></h2>
      <p>Explore the latest ROXR styles for every day.</p>
    </div>
    <div className="quick-category-block" aria-label="Browse categories">
      <div className="horizontal-rail-wrap quick-category-rail-wrap">
        <div className="quick-category-grid" ref={quickRailRef} role="region" aria-label="Browse clothing categories" tabIndex={0}>
          {quickCategories.slice(0, showAll ? quickCategories.length : 3).map((category, index) => <a className="quick-category" href="#best" data-collection-category={category.category} data-gender={category.gender} key={category.title} aria-label={`${index + 1} of ${showAll ? quickCategories.length : 3}: ${category.title}`}>
            <span className="quick-category-image"><Picture name={category.image} alt={`${category.title} collection`} sizes="(max-width: 767px) 30vw, 180px" width={480} /></span>
            <span>{category.title}</span>
          </a>)}
        </div>
        <div className="horizontal-rail-controls" aria-label="Category carousel controls">
          <button type="button" onClick={() => scrollQuickRail(-1)} disabled={quickEdges.left} aria-label="Scroll categories left">‹</button>
          <button type="button" onClick={() => scrollQuickRail(1)} disabled={quickEdges.right} aria-label="Scroll categories right">›</button>
        </div>
      </div>
      <button className="show-categories-button" type="button" aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>
        {showAll ? 'Show fewer categories' : 'Show all categories'} <span aria-hidden="true">{showAll ? '⌃' : '⌄'}</span>
      </button>
    </div>
    <div className="trust-badges" aria-label="Shopping benefits">
      <div><span aria-hidden="true">₹</span><b>Cash on delivery</b></div>
      <div><span aria-hidden="true">▣</span><b>Free shipping</b></div>
      <div><span aria-hidden="true">↻</span><b>Easy returns</b></div>
    </div>
    <Collection gender="Women" eyebrow="NEW SEASON · WOMEN" title="Women’s tops" image={womenHero} alt="Model wearing a gold top in a warm boutique" headline={<>TOPS THAT<br />FEEL LIKE YOU.</>} action="Explore women’s tops" products={womenProducts} />
    <Collection gender="Men" eyebrow="ROXR · STREET DIVISION" title="Men’s streetwear" image={menHero} alt="Men’s streetwear look in a bright modern loft" headline={<>MADE FOR<br />THE EVERYDAY.</>} action="Shop men’s streetwear" products={menProducts} className="shop-category-collection-men" />
  </section>;
}
