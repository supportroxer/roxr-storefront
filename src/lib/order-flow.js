// Mirrors orders_status_valid + set_order_status() in migration 0011 so the UI
// does not offer transitions the database will reject. SQL remains authoritative.
const NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  returned: ['refunded'],
  cancelled: [],
  refunded: [],
};

export const ORDER_STATUSES = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned', 'refunded'];
export const canTransition = (from, to) => from === to || (NEXT[from] || []).includes(to);
