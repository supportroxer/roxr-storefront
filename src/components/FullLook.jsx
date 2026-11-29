import markup from '../templates/full-look.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import men from '../assets/campaign/look-men.webp';
import women from '../assets/campaign/look-women.webp';
import hoodie from '../assets/campaign/look-hoodie.webp';
import offDuty from '../assets/categories/men-street-fit.jpg';

export default function FullLook() {
  const withImages = markup
    .replace('campaign:men', men)
    .replace('campaign:women', women)
    .replace('campaign:hoodie', hoodie)
    .replace('campaign:off-duty', offDuty);
  return <HtmlFragment markup={withImages} />;
}
