import { useEffect, useRef, useState } from 'react';
import markup from '../templates/hero-banner.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import { pictureHtml } from '../lib/picture.js';

const HERO_SLIDES = [
  'campaign:hero',
  'categories/mens-streetwear-hero-ai',
  'categories/women-hero-ai',
];

const slideMarkup = (slide, eager) =>
  slide === HERO_SLIDES[0]
    ? pictureHtml('campaign/hero-desktop', {
        eager,
        className: 'roxr-hero-image',
        alt: 'ROXR streetwear campaign',
        sizes: '100vw',
        width: 1600,
      })
    : pictureHtml(slide, { eager, className: 'roxr-hero-image', sizes: '100vw', width: 1280, alt: 'ROXR streetwear campaign' });

export default function HeroBanner() {
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef(null);
  const reducedMotion = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startAutoplay = () => {
    if (reducedMotion) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setActiveIndex((i) => (i + 1) % HERO_SLIDES.length), 7000);
  };

  const stopAutoplay = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  useEffect(() => {
    startAutoplay();
    const dots = document.querySelector('#roxr-hero-dots');
    const onDotClick = (event) => {
      const dot = event.target.closest('.roxr-hero-dot');
      if (!dot) return;
      stopAutoplay();
      setActiveIndex([...dots.children].indexOf(dot));
      startAutoplay();
    };
    const voucher = document.querySelector('#roxr-hero-voucher');
    const onVoucher = async () => {
      const amount = document.querySelector('#roxr-hero-voucher-amount')?.textContent?.trim() || '';
      const label = document.querySelector('#roxr-hero-voucher-label');
      if (!amount || !label) return;
      label.textContent = 'COPIED';
      try { await navigator.clipboard.writeText(amount); }
      catch { /* clipboard unavailable (insecure/headless) — label still confirms the tap */ }
      window.setTimeout(() => { label.textContent = 'VOUCHER'; }, 1600);
    };
    voucher?.addEventListener('click', onVoucher);
    const pill = document.querySelector('#roxr-hero-code-pill');
    const onCopy = async () => {
      const code = document.querySelector('#roxr-hero-code')?.textContent?.trim() || '';
      const label = document.querySelector('#roxr-hero-code-action');
      if (!code || !label) return;
      try {
        await navigator.clipboard.writeText(code);
        label.textContent = 'COPIED';
      } catch {
        label.textContent = code;
      }
      window.setTimeout(() => { label.textContent = 'COPY'; }, 1600);
    };
    dots?.addEventListener('click', onDotClick);
    pill?.addEventListener('click', onCopy);
    // Pause the carousel while it is hovered, touched or the tab is hidden.
    const media = document.querySelector('#roxr-hero-media');
    const pause = () => stopAutoplay();
    const resume = () => { if (!document.hidden) startAutoplay(); };
    const onVisibility = () => (document.hidden ? stopAutoplay() : startAutoplay());
    media?.addEventListener('pointerenter', pause);
    media?.addEventListener('pointerleave', resume);
    media?.addEventListener('touchstart', pause, { passive: true });
    media?.addEventListener('touchend', resume, { passive: true });
    let touchStartX = null;
    const onTouchStart = (e) => { touchStartX = e.changedTouches?.[0]?.clientX ?? null; };
    const onTouchEnd = (e) => {
      if (touchStartX === null) return;
      const dx = (e.changedTouches?.[0]?.clientX ?? touchStartX) - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) < 45) return;
      setActiveIndex((current) => (current + (dx < 0 ? 1 : -1) + HERO_SLIDES.length) % HERO_SLIDES.length);
    };
    media?.addEventListener('touchstart', onTouchStart, { passive: true });
    media?.addEventListener('touchend', onTouchEnd, { passive: true });
    media?.addEventListener('focusin', pause);
    media?.addEventListener('focusout', resume);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stopAutoplay();
      dots?.removeEventListener('click', onDotClick);
      pill?.removeEventListener('click', onCopy);
      media?.removeEventListener('pointerenter', pause);
      media?.removeEventListener('pointerleave', resume);
      media?.removeEventListener('touchstart', pause);
      media?.removeEventListener('touchend', resume);
      media?.removeEventListener('touchstart', onTouchStart);
      media?.removeEventListener('touchend', onTouchEnd);
      voucher?.removeEventListener('click', onVoucher);
      media?.removeEventListener('focusin', pause);
      media?.removeEventListener('focusout', resume);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const shownSlide = useRef(0);
  useEffect(() => {
    if (shownSlide.current === activeIndex) return;
    shownSlide.current = activeIndex;
    const media = document.querySelector('#roxr-hero-media');
    if (media) media.innerHTML = slideMarkup(HERO_SLIDES[activeIndex], activeIndex === 0);
    document.querySelectorAll('.roxr-hero-dot').forEach((dot, i) => {
      dot.classList.toggle('active', i === activeIndex);
      dot.setAttribute('aria-selected', String(i === activeIndex));
    });
  }, [activeIndex]);

  const initialMarkup = markup.replace(
    '<div class="roxr-hero-media" id="roxr-hero-media"></div>',
    `<div class="roxr-hero-media" id="roxr-hero-media">${slideMarkup(HERO_SLIDES[0], true)}</div>`
  );
  return <HtmlFragment markup={initialMarkup} className="roxr-hero-banner-wrapper" />;
}
