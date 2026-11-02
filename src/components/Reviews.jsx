import markup from '../templates/reviews.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Reviews() {
  return <HtmlFragment markup={markup} />;
}
