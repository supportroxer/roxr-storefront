import { useEffect, useRef, useState } from 'react';
import markup from '../templates/hero-banner.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

const HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=90',
    imageSet: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=600&q=80 600w, https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=90 1200w',
  },
  {
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90',
    imageSet: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=600&q=80 600w, https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1200&q=90 1200w',
  },
  {
    image: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=90',
    imageSet: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80 600w, https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=1200&q=90 1200w',
  },
];

export default function HeroBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef(null);
  const reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const startAutoplay = () => {
    if (reducedMotion) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActiveIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 4000);
  };

  const stopAutoplay = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const goTo = (index) => {
    setActiveIndex(index);
    stopAutoplay();
    startAutoplay();
  };

  useEffect(() => {
    startAutoplay();
    const dots = document.querySelector('#roxr-hero-dots');
    const onDotClick = event => {
      const dot = event.target.closest('.roxr-hero-dot');
      if (dot) goTo([...dots.children].indexOf(dot));
    };
    dots?.addEventListener('click', onDotClick);
    window.ROXRHero = { goTo };
    return () => {
      stopAutoplay();
      dots?.removeEventListener('click', onDotClick);
      if (window.ROXRHero?.goTo === goTo) delete window.ROXRHero;
    };
  }, []);

  // After the fragment is injected, swap the image src/srcset for the active slide.
  useEffect(() => {
    const img = document.querySelector('.roxr-hero-image');
    if (!img) return;
    const slide = HERO_SLIDES[activeIndex];
    img.src = slide.image;
    img.srcset = slide.imageSet;
    // Update dot aria states
    document.querySelectorAll('.roxr-hero-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === activeIndex);
      dot.setAttribute('aria-selected', String(i === activeIndex));
    });
  }, [activeIndex]);

  return (
    <HtmlFragment markup={markup} className="roxr-hero-banner-wrapper" />
  );
}
