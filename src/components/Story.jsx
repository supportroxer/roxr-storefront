import Picture from './Picture.jsx';

const VALUES = [
  { n: '01', top: 'INDIAN ROOTS', bottom: 'GLOBAL VISION' },
  { n: '02', top: 'PREMIUM', bottom: 'QUALITY' },
  { n: '03', top: 'REAL PEOPLE', bottom: 'REAL STORIES' },
  { n: '04', top: 'MADE TO', bottom: 'MOVE FORWARD' },
];

export default function Story() {
  return (
    <section className="rx-story" aria-label="Our story">
      <div className="rx-story-grid">
        <div className="rx-story-image">
          <Picture name="campaign/roxr-hero-streetwear" alt="ROXR streetwear model in a complete dark graphic tee outfit" sizes="(max-width: 767px) 100vw, 55vw" width={1200} />
        </div>
        <div className="rx-story-content">
          <p className="eyebrow">OUR STORY</p>
          <h2>WE ARE THE<br /><em>UNDERDOGS.</em></h2>
          <p>We don’t follow the crowd. We build our own identity. ROXR is a point of view: bold, independent, and made for those who turn chaos into progress.</p>
          <p className="rx-story-mantra">OWN YOUR CHAOS.</p>
          <a className="rx-btn-dark" href="#benefits">THE ROXR CODE <span aria-hidden="true">↗</span></a>
        </div>
      </div>
      <div className="rx-values">
        {VALUES.map((v, i) => (
          <div className="rx-value" key={v.n}>
            {i > 0 && <span className="rx-value-divider" aria-hidden="true" />}
            <b>{v.n}</b>
            <span>{v.top}<br />{v.bottom}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
