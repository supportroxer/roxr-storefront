import markup from '../templates/search-drawer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function SearchDrawer() {
  return <HtmlFragment markup={markup} />;
}
