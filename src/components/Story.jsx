import markup from '../templates/story.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Story() {
  return <HtmlFragment markup={markup} />;
}
