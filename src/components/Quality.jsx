const ITEMS = [
  {
    title: 'COMBED COTTON',
    desc: 'Soft feel. Built to last.',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" /></svg>),
  },
  {
    title: 'HEAVYWEIGHT FABRIC',
    desc: 'Substance in every stitch.',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 9 5-9 5-9-5 9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 18 9 5 9-5" opacity="0.45" /></svg>),
  },
  {
    title: 'PRE-SHRUNK',
    desc: 'Made to keep its shape.',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0" /><path d="M3 19c2-4 4-4 6 0s4 4 6 0 4-4 6 0" opacity="0.45" /></svg>),
  },
  {
    title: 'BUILT FOR EVERYDAY',
    desc: 'Comfort without compromise.',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="3.2" /></svg>),
  },
];

export default function Quality() {
  return (
    <section className="rx-quality section-wrap" id="quality" aria-label="Fabric and quality">
      <div className="rx-quality-intro">
        <p className="eyebrow">FABRIC &amp; QUALITY</p>
        <h2>BUILT <em>DIFFERENT.</em></h2>
        <p>Because real comfort never goes out of style.</p>
      </div>
      {ITEMS.map((item, i) => (
        <div className="rx-quality-item" key={item.title}>
          <span className="rx-quality-icon" aria-hidden="true">{item.icon}</span>
          <b>{item.title}</b>
          <small>{item.desc}</small>
          {i < ITEMS.length - 1 && <span className="rx-quality-divider" aria-hidden="true" />}
        </div>
      ))}
    </section>
  );
}
