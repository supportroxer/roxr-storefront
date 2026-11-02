import markup from '../templates/admin-login.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function AdminLogin() {
  return <HtmlFragment markup={markup} />;
}
