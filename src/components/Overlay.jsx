import markup from '../templates/overlay.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Overlay() {
  return <HtmlFragment markup={markup} />;
}
