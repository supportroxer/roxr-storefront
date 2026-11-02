import markup from '../templates/site-footer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SiteFooter() {
  return <HtmlFragment markup={markup} />;
}
