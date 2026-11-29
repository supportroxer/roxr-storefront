import markup from '../templates/fit-promo.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import women from '../assets/campaign/look-women.webp';

export default function FitPromo() {
  return <HtmlFragment markup={markup.replace('campaign:women', women)} />;
}
