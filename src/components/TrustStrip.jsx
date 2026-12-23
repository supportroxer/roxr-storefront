const ITEMS = [
  {
    label: 'Premium Quality',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9l4-6z" /><path d="M2 9h20" /><path d="M12 21L8 9l2.6-6M12 21l4-12-2.6-6" /></svg>),
  },
  {
    label: 'Ultra Soft Fabric',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 3.8a6 6 0 0 0-8.5 0L5 10.5V19h8.5l6.7-6.7a6 6 0 0 0 0-8.5z" /><path d="M16 8L2 22" /><path d="M17.5 15H9" /></svg>),
  },
  {
    label: 'Perfect Fit',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12c-1.8-2.4-3.6-3.8-5.5-3.8A3.8 3.8 0 1 0 6.5 15.8c1.9 0 3.7-1.4 5.5-3.8zm0 0c1.8-2.4 3.6-3.8 5.5-3.8a3.8 3.8 0 1 1 0 7.6c-1.9 0-3.7-1.4-5.5-3.8z" /></svg>),
  },
  {
    label: 'Trusted Brand',
    icon: (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.2 8.4-7 10-3.8-1.6-7-5-7-10V6l7-3z" /><path d="M9 12l2 2 4-4" /></svg>),
  },
];

export default function TrustStrip() {
  return (
    <section className="rx-trust" id="benefits" aria-label="Trust signals">
      {ITEMS.map((item, index) => (
        <div className="rx-trust-item" key={item.label}>
          {index > 0 && <span className="rx-trust-divider" aria-hidden="true" />}
          {item.icon}
          <span className="rx-trust-label">{item.label}</span>
        </div>
      ))}
    </section>
  );
}
