import { resolvePictureMarkup } from '../lib/picture.js';

export default function HtmlFragment({ markup, className = 'contents' }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: resolvePictureMarkup(markup) }} />;
}
