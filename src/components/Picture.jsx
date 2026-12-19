import { useEffect, useRef } from 'react';
import { pictureHtml, revealLoadedImages } from '../lib/picture.js';

export default function Picture({ name, alt = '', sizes, className = '', width = 640, eager = false, context = '', productId = '' }) {
  const ref = useRef(null);
  useEffect(() => { revealLoadedImages(ref.current || document); }, []);
  return (
    <span
      ref={ref}
      className="roxr-picture-host"
      dangerouslySetInnerHTML={{ __html: pictureHtml(name, { alt, sizes, className, width, eager, context, productId }) }}
    />
  );
}
