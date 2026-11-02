import markup from '../templates/hero.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Hero() {
  return <HtmlFragment markup={markup} />;
}
