import { useEffect } from 'react';
import markup from '../templates/full-look.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function FullLook() {
  useEffect(() => {
    const rail = document.querySelector('#full-look-rail');
    const buttons = [...document.querySelectorAll('[data-look-direction]')];
    if (!rail || !buttons.length) return undefined;
    const update = () => {
      const atStart = rail.scrollLeft <= 1;
      const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
      buttons.forEach((button) => {
        button.disabled = Number(button.dataset.lookDirection) < 0 ? atStart : atEnd;
      });
    };
    update();
    const onClick = event => {
      const card = rail.querySelector('.look-card');
      const step = card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap || getComputedStyle(rail).gap) || 0) : rail.clientWidth;
      rail.scrollBy({ left: Number(event.currentTarget.dataset.lookDirection) * step, behavior: 'smooth' });
    };
    buttons.forEach(button => button.addEventListener('click', onClick));
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      buttons.forEach(button => button.removeEventListener('click', onClick));
      rail.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return <HtmlFragment markup={markup} />;
}
