import { useEffect, useRef, useState } from 'react';
import { pictureHtml } from '../lib/picture.js';

const HERO_SLIDES = [
  'campaign:hero',
  'categories/mens-streetwear-hero-ai',
  'categories/women-hero-ai',
];

const slideMarkup = (slide, eager) =>
  slide === HERO_SLIDES[0]
    ? pictureHtml('campaign/roxr-hero-streetwear', {
        eager,
        className: 'rx-hero-image',
        alt: 'ROXR streetwear campaign',
        sizes: '100vw',
        width: 1600,
      })
    : pictureHtml(slide, { eager, className: 'rx-hero-image', sizes: '100vw', width: 1280, alt: 'ROXR streetwear campaign' });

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
      catch { /* clipboard unavailable — label still confirms the tap */ }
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

  return (
    <section className="rx-hero" aria-label="Hero promotion">
      <div
        className="rx-hero-media"
        id="roxr-hero-media"
        dangerouslySetInnerHTML={{ __html: slideMarkup(HERO_SLIDES[0], true) }}
      />
      <svg className="rx-hero-x" viewBox="0 0 600 600" aria-hidden="true" preserveAspectRatio="none">
        <path d="M-40 140 L520 460 L470 540 L-60 230 Z" />
        <path d="M180 -40 L620 300 L540 360 L110 20 Z" opacity="0.85" />
      </svg>
      <div className="rx-hero-shade" aria-hidden="true" />
      <div className="rx-hero-promo">
        <h1 className="roxr-hero-headline" id="roxr-hero-headline">OWN YOUR <em>CHAOS.</em></h1>
        <p className="roxr-hero-offer" id="roxr-hero-offer">FLAT <b>25%</b> OFF</p>
        <p className="roxr-hero-cashback" id="roxr-hero-cashback">+<b>10%</b> CASHBACK</p>
        <button className="roxr-hero-voucher" id="roxr-hero-voucher" type="button" aria-label="Copy voucher amount">
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="8" width="18" height="13" rx="1" /><path d="M12 8v13M12 8s-4.5.2-4.5-2.2C7.5 3.4 9 3 10 3.7 11.4 4.7 12 8 12 8zm0 0s4.5.2 4.5-2.2C16.5 3.4 15 3 14 3.7 12.6 4.7 12 8 12 8z" /></svg>
          <span className="roxr-hero-voucher-amount" id="roxr-hero-voucher-amount">₹500</span>
          <span className="roxr-hero-voucher-label" id="roxr-hero-voucher-label">VOUCHER</span>
        </button>
        <button className="roxr-hero-code-pill" id="roxr-hero-code-pill" type="button" aria-label="Copy coupon code">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6H4v12h16V6z" /><path d="M8 10h8M8 14h8" /></svg>
          <span className="roxr-hero-code-label">USE CODE:</span>
          <code id="roxr-hero-code">ROXR25</code>
          <span className="roxr-hero-code-action" id="roxr-hero-code-action">COPY</span>
        </button>
      </div>
      <div className="roxr-hero-dots rx-hero-dots" id="roxr-hero-dots" role="tablist" aria-label="Carousel slides">
        <button className="roxr-hero-dot active" id="roxr-hero-dot-0" type="button" role="tab" aria-selected="true" aria-label="Slide 1" />
        <button className="roxr-hero-dot" id="roxr-hero-dot-1" type="button" role="tab" aria-selected="false" aria-label="Slide 2" />
        <button className="roxr-hero-dot" id="roxr-hero-dot-2" type="button" role="tab" aria-selected="false" aria-label="Slide 3" />
      </div>
    </section>
  );
}
