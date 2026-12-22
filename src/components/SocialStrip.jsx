import { useEffect, useRef } from 'react';
import markup from '../templates/social-strip.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SocialStrip() {
  const ref = useRef(null);
  useEffect(() => {
    const apply = () => {
      const rawUrl = String(window.ROXRStore?.getSettings?.()?.instagramUrl || '').trim();
      const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
      ref.current?.querySelectorAll('[data-social-link]').forEach(link => {
        if (url) { link.setAttribute('href', url); link.setAttribute('target', '_blank'); link.setAttribute('rel', 'noopener'); }
        else { link.removeAttribute('href'); link.removeAttribute('target'); }
      });
      ref.current?.querySelectorAll('[data-social-icon]').forEach(el => { el.hidden = !url; });
    };
    apply();
    document.addEventListener('roxr:social-links', apply);
    return () => document.removeEventListener('roxr:social-links', apply);
  }, []);
  return <div ref={ref}><HtmlFragment markup={markup} /></div>;
}
