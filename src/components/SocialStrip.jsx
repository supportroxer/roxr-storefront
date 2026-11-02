import markup from '../templates/social-strip.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SocialStrip() {
  return <HtmlFragment markup={markup} />;
}
