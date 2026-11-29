import markup from '../templates/story.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import men from '../assets/campaign/look-men.webp';

export default function Story() {
  return <HtmlFragment markup={markup.replace('campaign:men', men)} />;
}
