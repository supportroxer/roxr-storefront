import markup from '../templates/saved-drawer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SavedDrawer() {
  return <HtmlFragment markup={markup} />;
}
