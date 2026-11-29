import { useEffect, useState } from 'react';
import markup from '../templates/recently-viewed.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

const BEST_SELLER_FALLBACKS = [
  { id: 'rec-1', name: 'Classic Round Neck Tee', price: 599, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-2', name: 'Oversized ROXR Tee', price: 799, image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-3', name: 'French Terry Hoodie', price: 1099, image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-4', name: 'Ribbed Crop Tee', price: 799, image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=264&q=80' },
];

export default function RecentlyViewed() {
  const [products, setProducts] = useState([]);

  useEffect(() => {
    loadProducts();
    const handler = (e) => {
      if (e.detail && e.detail.productId) addRecentlyViewed(e.detail.productId);
    };
    document.addEventListener('roxr:product-viewed', handler);
    return () => document.removeEventListener('roxr:product-viewed', handler);
  }, []);

  const loadProducts = () => {
    try {
      const raw = localStorage.getItem('roxr-recently-viewed');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          setProducts(parsed);
          renderCards(parsed);
          return;
        }
      }
    } catch {}
    setProducts(BEST_SELLER_FALLBACKS);
    renderCards(BEST_SELLER_FALLBACKS);
  };

  const addRecentlyViewed = (productId) => {
    try {
      const raw = localStorage.getItem('roxr-recently-viewed');
      const list = raw ? JSON.parse(raw) : [];
      const existing = list.findIndex((p) => String(p.id) === String(productId));
      const product = BEST_SELLER_FALLBACKS.find((p) => String(p.id) === String(productId)) || { id: productId, name: 'ROXR Piece', price: 799, image: '' };
      if (existing >= 0) list.splice(existing, 1);
      list.unshift(product);
      localStorage.setItem('roxr-recently-viewed', JSON.stringify(list.slice(0, 8)));
      const next = list.slice(0, 8);
      setProducts(next);
      renderCards(next);
    } catch {}
  };

  const renderCards = (list) => {
    const scroll = document.getElementById('roxr-recent-scroll');
    if (!scroll) return;
    scroll.innerHTML = list.map((p) => `
      <button class="roxr-recent-card" type="button" data-product-id="${p.id}" aria-label="View ${p.name}">
        <img src="${p.image}" width="132" height="132" alt="${p.name}" loading="lazy" decoding="async" />
        <div class="roxr-recent-price-strip"><span class="roxr-recent-price">₹${Number(p.price).toLocaleString('en-IN')}</span></div>
      </button>
    `).join('');
    // Wire click to open product detail via legacy app.js
    scroll.querySelectorAll('.roxr-recent-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.dispatchEvent(new CustomEvent('roxr:product-viewed', { detail: { productId: card.dataset.productId } }));
        // Scroll to product in grid if visible
        const gridCard = document.querySelector(`[data-product="${card.dataset.productId}"]`);
        if (gridCard) gridCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  };

  return <HtmlFragment markup={markup} className="roxr-recently-viewed-wrapper" />;
}
