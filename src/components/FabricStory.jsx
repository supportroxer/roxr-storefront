import markup from '../templates/fabric-story.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import fabric from '../assets/campaign/fabric-detail.png';

export default function FabricStory() {
  return <HtmlFragment markup={markup.replace('campaign:fabric', fabric)} />;
}
