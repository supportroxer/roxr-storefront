import markup from '../templates/announcement.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function Announcement() {
  return <HtmlFragment markup={markup} />;
}
