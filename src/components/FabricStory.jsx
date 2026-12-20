import Picture from './Picture.jsx';

const TAGS = ['COMBED YARN', 'SELECTED GSM', 'SOFT HAND FEEL', 'MADE TO MOVE'];

export default function FabricStory() {
  const explore = (e) => {
    e.preventDefault();
    if (typeof window.ROXRStore?.setFilter === 'function') window.ROXRStore.setFilter('All');
  };
  return (
    <section className="rx-fabric" aria-label="Fabric story">
      <div className="rx-fabric-image">
        <Picture name="campaign:fabric" alt="Close-up view of the soft knit texture of a black cotton tee" sizes="(max-width: 767px) 100vw, 55vw" width={1200} />
      </div>
      <div className="rx-fabric-copy">
        <p className="eyebrow">FABRIC STORY</p>
        <h2>FEEL THE<br /><em>DIFFERENCE.</em></h2>
        <p>Softness you feel. Quality you trust. Every ROXR piece starts with carefully selected fabric.</p>
        <div className="rx-fabric-tags">
          {TAGS.map(tag => <span key={tag}>{tag}</span>)}
        </div>
        <a className="rx-btn-dark" href="#best" data-filter="All" onClick={explore}>EXPLORE THE FABRIC <span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}
