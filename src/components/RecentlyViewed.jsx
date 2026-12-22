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

const featuredFallback = () => {
  const all = window.ROXRStore?.getProducts?.() || [];
  return all.filter(p => p.published !== false)
    .sort((a, b) => {
      const ab = String(a.badge || '').toUpperCase().includes('BESTSELLER') ? 0 : 1;
      const bb = String(b.badge || '').toUpperCase().includes('BESTSELLER') ? 0 : 1;
      if (ab !== bb) return ab - bb;
      return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
    })
    .slice(0, 4)
    .map(p => ({ id: p.id, name: p.name, price: Number(p.price) || 0, compareAtPaise: Number(p.compareAtPaise) || 0, image: (Array.isArray(p.images) && p.images[0]) || p.image || '' }));
};

export default function RecentlyViewed() {
  useEffect(() => {
    const render = () => {
      const recent = readRecent();
      renderCards(recent.length ? recent : featuredFallback());
    };
    render();

    const handler = (event) => {
      const detail = event.detail || {};
      const id = detail.id ?? detail.productId;
      const image = safeImageUrl(detail.image);
      if (!id || !image) return;
      const product = {
        id,
        name: detail.name || 'ROXR piece',
        price: Number(detail.price) || 0,
        compareAtPaise: Number(detail.compareAtPaise) || 0,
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
    document.addEventListener('roxr:products-loaded', render);
    return () => {
      document.removeEventListener('roxr:product-viewed', handler);
      document.removeEventListener('roxr:products-loaded', render);
    };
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
    const image = escapeHtml(imageUrl(product.image, 640));
    const price = Number(product.price) || 0;
    const compare = Number(product.compareAtPaise) || 0;
    const discount = compare > price * 100 ? Math.round((1 - (price * 100) / compare) * 100) : 0;
    return `<button class="roxr-recent-card" type="button" data-product-id="${id}" aria-label="View ${name}">
      ${pictureHtml(image, { alt: name, sizes: '(max-width: 767px) 132px, 170px', width: 640, eager: true, context: 'recently-viewed', productId: product.id })}
      <span class="roxr-recent-name">${name}</span>
      <div class="roxr-recent-price-strip"><span class="roxr-recent-price">₹${price.toLocaleString('en-IN')}</span>${discount ? `<s>₹${(compare / 100).toLocaleString('en-IN')}</s><b>-${discount}%</b>` : ''}</div>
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
        renderCards(next.length ? next : featuredFallback());
      }
    });
  });
}
