import markup from '../templates/site-footer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SiteFooter() {
  // Footer shop links are real collection URLs (no legacy hash-filter interception).
  return <HtmlFragment markup={markup} />;
}
