import markup from '../templates/full-look.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
const men = '/images/campaign/look-men.webp';
const women = '/images/campaign/look-women.webp';
const hoodie = '/images/campaign/look-hoodie.webp';
const offDuty = '/images/categories/men-street-fit.webp';

export default function FullLook() {
  const withImages = markup
    .replace('campaign:men', men)
    .replace('campaign:women', women)
    .replace('campaign:hoodie', hoodie)
    .replace('campaign:off-duty', offDuty);
  return <HtmlFragment markup={withImages} />;
}
