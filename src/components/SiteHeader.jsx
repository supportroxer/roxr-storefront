import markup from '../templates/site-header.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SiteHeader() {
  return <HtmlFragment markup={markup} />;
}
