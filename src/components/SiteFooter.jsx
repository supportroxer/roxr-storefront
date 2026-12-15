import markup from '../templates/site-footer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SiteFooter() {
  const handleClick = (event) => {
    const filterLink = event.target.closest?.('[data-filter]');
    if (!filterLink) return;
    event.preventDefault();
    const filter = filterLink.dataset.filter;
    if (typeof window.ROXRStore?.setFilter === 'function') { window.ROXRStore.setFilter(filter); return; }
    document.querySelector(`.filter[data-filter="${filter}"]`)?.click();
  };
  return <div onClick={handleClick}><HtmlFragment markup={markup} /></div>;
}
