import { useEffect } from 'react';
import markup from '../templates/full-look.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import men from '../assets/campaign/look-men.webp';
import women from '../assets/campaign/look-women.webp';
import hoodie from '../assets/campaign/look-hoodie.webp';
import offDuty from '../assets/categories/men-street-fit.jpg';

export default function FullLook() {
  const withImages = markup
    .replace('campaign:men', men)
    .replace('campaign:women', women)
    .replace('campaign:hoodie', hoodie)
    .replace('campaign:off-duty', offDuty);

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
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      rail.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return <HtmlFragment markup={withImages} />;
}
