import markup from '../templates/admin-sidebar.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function AdminSidebar() {
  return <HtmlFragment markup={markup} />;
}
