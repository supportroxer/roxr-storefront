import markup from '../templates/trust-strip.html?raw';
import HtmlFragment from './HtmlFragment.jsx';

export default function TrustStrip() {
  return <HtmlFragment markup={markup} className="roxr-trust-strip-wrapper" />;
}
