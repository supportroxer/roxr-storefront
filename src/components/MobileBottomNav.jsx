import markup from '../templates/bottom-nav.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function MobileBottomNav() {
  return <HtmlFragment markup={markup} className="roxr-bottom-nav-wrapper" />;
}
