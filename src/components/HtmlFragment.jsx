export default function HtmlFragment({ markup, className = 'contents' }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: markup }} />;
}
