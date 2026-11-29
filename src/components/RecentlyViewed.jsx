import { useEffect } from 'react';
import markup from '../templates/recently-viewed.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import { escapeHtml, safeImageUrl } from '../lib/sanitize.js';

const BEST_SELLER_FALLBACKS = [
  { id: 'rec-1', name: 'Classic Round Neck Tee', price: 599, image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-2', name: 'Oversized ROXR Tee', price: 799, image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-3', name: 'French Terry Hoodie', price: 1099, image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=264&q=80' },
  { id: 'rec-4', name: 'Ribbed Crop Tee', price: 799, image: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=264&q=80' },
];

const readRecent = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('roxr-recently-viewed') || 'null');
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch (error) {
    console.warn('Ignoring unreadable recently-viewed cache:', error);
    return [];
  }
};

export default function RecentlyViewed() {
  useEffect(() => {
    renderCards(readRecent().length ? readRecent() : BEST_SELLER_FALLBACKS);

    const handler = (event) => {
      const id = event.detail?.productId;
      if (!id) return;
      const list = readRecent();
      const existing = list.findIndex((p) => String(p.id) === String(id));
      const product = BEST_SELLER_FALLBACKS.find((p) => String(p.id) === String(id)) || {
        id,
        name: 'ROXR piece',
        price: 0,
        image: '',
      };
      if (existing >= 0) list.splice(existing, 1);
      list.unshift(product);
      const next = list.slice(0, 8);
      try {
        localStorage.setItem('roxr-recently-viewed', JSON.stringify(next));
      } catch (error) {
        console.warn('Could not save recently-viewed items:', error);
      }
      renderCards(next);
    };
    document.addEventListener('roxr:product-viewed', handler);
    return () => document.removeEventListener('roxr:product-viewed', handler);
  }, []);

  return <HtmlFragment markup={markup} className="roxr-recently-viewed-wrapper" />;
}

function renderCards(list) {
  const scroll = document.getElementById('roxr-recent-scroll');
  if (!scroll) return;
  scroll.innerHTML = list.map((p) => {
    const id = escapeHtml(p.id);
    const name = escapeHtml(p.name);
    const image = escapeHtml(safeImageUrl(p.image));
    const price = Number(p.price) || 0;
    return `<button class="roxr-recent-card" type="button" data-product-id="${id}" aria-label="View ${name}">
      <img src="${image}" width="132" height="132" alt="${name}" loading="lazy" decoding="async" />
      <div class="roxr-recent-price-strip"><span class="roxr-recent-price">₹${price.toLocaleString('en-IN')}</span></div>
    </button>`;
  }).join('');
  scroll.querySelectorAll('.roxr-recent-card').forEach((card) => {
    card.addEventListener('click', () => {
      const productId = card.dataset.productId;
      const gridCard = document.querySelector(`[data-product="${CSS.escape(String(productId))}"]`);
      if (gridCard) gridCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });
}
