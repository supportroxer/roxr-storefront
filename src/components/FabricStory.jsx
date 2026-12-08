import markup from '../templates/fabric-story.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function FabricStory() {
  return <HtmlFragment markup={markup} />;
}
