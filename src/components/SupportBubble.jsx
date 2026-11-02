import markup from '../templates/support-bubble.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SupportBubble() {
  return <HtmlFragment markup={markup} />;
}
