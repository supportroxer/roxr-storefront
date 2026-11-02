import markup from '../templates/toast.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Toast() {
  return <HtmlFragment markup={markup} />;
}
