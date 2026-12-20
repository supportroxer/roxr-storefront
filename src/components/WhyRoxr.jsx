const ITEMS = [
  { n: '01', title: 'PREMIUM FABRIC', desc: 'Combed yarn chosen for a smoother feel.' },
  { n: '02', title: 'RIGHT WEIGHT', desc: 'GSM and drape designed around each fit.' },
  { n: '03', title: 'BETTER FIT', desc: 'Comfort and movement, your way.' },
  { n: '04', title: 'BUILT TO LAST', desc: 'Thoughtful construction in every piece.' },
];

export default function WhyRoxr() {
  return (
    <section className="rx-why section-wrap" aria-label="The ROXR code">
      <p className="eyebrow">THE ROXR CODE</p>
      <h2>BUILT FOR YOUR <em>CHAOS.</em></h2>
      <div className="rx-why-grid">
        {ITEMS.map(item => (
          <article className="rx-why-item" key={item.n}>
            <b>{item.n}</b>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </article>
        ))}
      </div>
      <small className="rx-claim">Product fabric and garment specifications are illustrative until confirmed for each live product.</small>
    </section>
  );
}
