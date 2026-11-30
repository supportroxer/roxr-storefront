import markup from '../templates/fabric-story.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
const fabric = '/images/campaign/fabric-detail.webp';

export default function FabricStory() {
  return <HtmlFragment markup={markup.replace('campaign:fabric', fabric)} />;
}
