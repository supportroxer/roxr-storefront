import markup from '../templates/admin-toast.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function AdminToast() {
  return <HtmlFragment markup={markup} />;
}
