import markup from '../templates/fit-promo.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
import women from '../assets/campaign/look-women.png';

export default function FitPromo() {
  return <HtmlFragment markup={markup.replace('campaign:women', women)} />;
}
