import { useEffect, useRef } from 'react';
import { resolvePictureMarkup, revealLoadedImages } from '../lib/picture.js';

export default function HtmlFragment({ markup, className = 'contents' }) {
  const ref = useRef(null);
  useEffect(() => { revealLoadedImages(ref.current || document); }, []);
  return <div ref={ref} className={className} dangerouslySetInnerHTML={{ __html: resolvePictureMarkup(markup) }} />;
}
