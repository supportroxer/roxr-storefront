import markup from '../templates/service-drawer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function ServiceDrawer() {
  return <HtmlFragment markup={markup} />;
}
