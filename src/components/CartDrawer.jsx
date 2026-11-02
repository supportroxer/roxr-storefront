import markup from '../templates/cart-drawer.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function CartDrawer() {
  return <HtmlFragment markup={markup} />;
}
