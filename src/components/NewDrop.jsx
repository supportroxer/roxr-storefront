import markup from '../templates/new-drop.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function NewDrop() {
  return <HtmlFragment markup={markup} />;
}
