import markup from '../templates/best-sellers.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function BestSellers() {
  return <HtmlFragment markup={markup} />;
}
