import markup from '../templates/fit-promo.html?raw';
import HtmlFragment from './HtmlFragment.jsx';
const women = '/images/campaign/look-women.webp';

export default function FitPromo() {
  return <HtmlFragment markup={markup.replace('campaign:women', women)} />;
}
