const money = value => `₹${(Number(value || 0) / 100).toLocaleString('en-IN')}`;

export default function OrderConfirmation() {
  let order;
  try {
    order = JSON.parse(sessionStorage.getItem('roxr-last-order') || '{}');
  } catch {
    order = {};
  }

  if (!order.reference) {
    return (
      <>
        <header className="oc-topbar"><a className="oc-wordmark" href="/">ROXR</a><a href="/">Continue shopping</a></header>
        <main className="order-confirmation" id="order-confirmation">
          <h1>ORDER CONFIRMATION</h1>
          <p>We could not find a recent order in this browser. Check My Account for your order history.</p>
          <a className="button button-dark" href="/">CONTINUE SHOPPING</a>
        </main>
        <footer className="oc-footer">© 2026 ROXR Studio · All rights reserved</footer>
      </>
    );
  }

  const items = Array.isArray(order.items) ? order.items : [];
  const paid = order.payment_status === 'paid';
  const cod = order.payment_method === 'Cash on delivery';

  return (
    <>
      <header className="oc-topbar"><a className="oc-wordmark" href="/">ROXR</a><a href="/">Continue shopping</a></header>
      <main className="order-confirmation" id="order-confirmation">
      <p className="eyebrow">ORDER CONFIRMATION</p>
      <h1>{paid || cod ? 'YOUR ORDER IS CONFIRMED.' : 'ORDER RECEIVED.'}</h1>
      <p className="service-lede">Order <b>{order.reference}</b>. {cod ? 'Cash on delivery' : paid ? 'Payment received' : 'Payment status will update here and in My Account.'}</p>

      <section className="panel order-confirmation-summary" aria-labelledby="order-summary-title">
        <h2 id="order-summary-title">ORDER SUMMARY</h2>
        {items.length > 0 && (
          <ul>
            {items.map((item, index) => (
              <li key={`${item.name || 'item'}-${item.size || ''}-${index}`}>
                <span>{item.name || 'ROXR item'}{item.size ? ` · ${item.size}` : ''}</span>
                <span>× {Number(item.quantity || 1)}</span>
              </li>
            ))}
          </ul>
        )}
        {Number(order.discount_paise || 0) > 0 && <p>Coupon discount: {money(order.discount_paise)}</p>}
        <p><b>Total paid/to pay: {money(order.total_paise)}</b></p>
        <p>Payment method: {order.payment_method || (paid ? 'Razorpay' : 'Payment pending')}</p>
      </section>

      <p>Real tracking appears in My Account as ROXR adds shipment updates.</p>
      <div className="form-actions">
        <a className="button button-dark" href="/">CONTINUE SHOPPING</a>
      </div>
      </main>
      <footer className="oc-footer">© 2026 ROXR Studio · All rights reserved</footer>
    </>
  );
}
