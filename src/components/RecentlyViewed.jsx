import { useEffect } from 'react';
import markup from '../templates/recently-viewed.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import { escapeHtml, safeImageUrl } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { pictureHtml } from '../lib/picture.js';

const readRecent = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('roxr-recently-viewed') || 'null');
    return Array.isArray(parsed)
      ? parsed.filter(item => item?.id && !String(item.id).startsWith('rec-')).slice(0, 8)
      : [];
  } catch (error) {
    console.warn('Ignoring unreadable recently-viewed cache:', error);
    return [];
  }
};

export default function RecentlyViewed() {
  useEffect(() => {
    renderCards(readRecent());

    const handler = (event) => {
      const detail = event.detail || {};
      const id = detail.id ?? detail.productId;
      const image = safeImageUrl(detail.image);
      if (!id || !image) return;
      const product = {
        id,
        name: detail.name || 'ROXR piece',
        price: Number(detail.price) || 0,
        image,
        slug: detail.slug || '',
      };
      const next = [product, ...readRecent().filter(item => String(item.id) !== String(id))].slice(0, 8);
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
  const wrapper = document.querySelector('.roxr-recently-viewed-wrapper');
  const scroll = document.getElementById('roxr-recent-scroll');
  if (!scroll || !wrapper) return;
  wrapper.hidden = list.length === 0;
  scroll.innerHTML = list.map((product) => {
    const id = escapeHtml(product.id);
    const name = escapeHtml(product.name);
    const image = escapeHtml(imageUrl(product.image, 264));
    const price = Number(product.price) || 0;
    return `<button class="roxr-recent-card" type="button" data-product-id="${id}" aria-label="View ${name}">
      ${pictureHtml(image, { alt: name, sizes: '(max-width: 767px) 132px, 170px', width: 480 })}
      <div class="roxr-recent-price-strip"><span class="roxr-recent-price">₹${price.toLocaleString('en-IN')}</span></div>
    </button>`;
  }).join('');
  scroll.querySelectorAll('.roxr-recent-card').forEach((card) => {
    card.addEventListener('click', () => {
      if (window.ROXRStore?.openProduct?.(card.dataset.productId) === false) {
        const next = readRecent().filter(item => String(item.id) !== String(card.dataset.productId));
        try {
          localStorage.setItem('roxr-recently-viewed', JSON.stringify(next));
        } catch (error) {
          console.warn('Could not update recently-viewed items:', error);
        }
        renderCards(next);
      }
    });
  });
}
