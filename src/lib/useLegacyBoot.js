import { useEffect } from 'react';

// Shared legacy boot: wait until the DOM shells legacy scripts bind to exist,
// then import app.js (+ features.js where the page needs them), exactly as
// StorefrontPage/ProductPage/CollectionPage did inline (x3 copies).
export function useLegacyBoot({ withFeatures = true } = {}) {
  useEffect(() => {
    let active = true;
    let observer;
    const required = ['#product-grid', '#feature-drawer', '#overlay', '#toast'];
    const ready = () => required.every(selector => document.querySelector(selector));
    const start = async () => {
      if (!active) return;
      await import('../legacy/app.js');
      if (active && withFeatures) await import('../legacy/features.js');
    };
    if (ready()) start();
    else {
      observer = new MutationObserver(() => {
        if (!ready()) return;
        observer.disconnect();
        start();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    return () => {
      active = false;
      observer?.disconnect();
    };
  }, [withFeatures]);
}
