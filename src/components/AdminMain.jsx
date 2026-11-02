import markup from '../templates/admin-main.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function AdminMain() {
  return <HtmlFragment markup={markup} />;
}
