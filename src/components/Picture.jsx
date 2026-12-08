import { pictureHtml } from '../lib/picture.js';

export default function Picture({ name, alt = '', sizes, className = '', width = 640, eager = false }) {
  return (
    <span
      className="roxr-picture-host"
      dangerouslySetInnerHTML={{ __html: pictureHtml(name, { alt, sizes, className, width, eager }) }}
    />
  );
}
