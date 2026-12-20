// Launch content is stored in store_settings.data. These defaults keep a fresh
// store usable before an admin edits anything; none of them are demo copy.
export const defaultSettings = {
  heroTop: 'STYLE THAT',
  heroEm: 'SPEAKS.',
  heroSub: 'Everyday essentials. Elevated streetwear. Made for your movement.',
  announcement: 'NEW DROP · FIND YOUR FIT',
  dropNote: 'Fresh styles. Same attitude.',
  heroOffer: 'FLAT 25% OFF',
  heroCashback: '+10% CASHBACK',
  shipping: 'Free Shipping',
  returns: 'Easy 7-Day Returns',
  cod: 'COD Available',
  heroVoucher: 'FLAT 25% OFF',
  heroVoucherAmount: '₹500',
  couponCode: 'ROXR25',
  supportWhatsapp: '',
  supportEmail: '',
  categoryChips: [
    { q: 'Round Neck', a: 'CORE TEE' },
    { q: 'Oversized', a: 'OVERSIZED' },
    { q: 'French Terry', a: 'FRENCH TERRY' },
    { q: 'Crop Top', a: 'CROP TOP' },
    { q: 'Polo', a: 'POLO' },
  ],
  faq: [
    {
      q: 'How do I choose my size?',
      a: 'Open Fit Studio for an estimate, then check the product fit notes and size guide before ordering.'
    },
    {
      q: 'How do I track my order?',
      a: 'Sign in, open My Account and use Track Order with your ROXR reference and the phone number used at checkout.'
    },
    {
      q: 'Can I pay with cash on delivery?',
      a: 'COD is selected at checkout. The confirmed total is shown before you place the order.'
    },
    {
      q: 'Can I cancel an order?',
      a: 'Unpaid orders that are pending or confirmed can be cancelled from My Account. Paid orders need ROXR support.'
    },
    {
      q: 'How do I request an exchange or return?',
      a: 'Open Returns & Exchanges, sign in and send your order number with the item and size you need.'
    },
    {
      q: 'How do I use a coupon?',
      a: 'Enter an active code at checkout. The discount is calculated from the final item total on the server.'
    }
  ],
  policies: [
    {
      q: 'Shipping',
      a: 'Shipping and taxes, if any, are included in the confirmed checkout total before payment. Delivery timing depends on your PIN code and carrier.'
    },
    {
      q: 'Returns & exchanges',
      a: 'Sign in and submit a request through Returns & Exchanges with your order reference. The ROXR team will respond with next steps.'
    },
    { q: 'Refunds', a: 'Refunds for paid orders are handled by ROXR support through the original payment method.' },
    {
      q: 'Privacy',
      a: 'ROXR stores the account, order and contact details needed to fulfil your order. Use the contact form for account or data requests.'
    },
    {
      q: 'Terms',
      a: 'Prices, availability and order acceptance are confirmed at checkout. Orders are subject to stock confirmation.'
    }
  ],
  // Commerce settings (paise where suffixed Paise). Empty serviceablePins means no PIN restriction.
  freeShippingThresholdPaise: 0,
  shippingPaise: 0,
  codEnabled: true,
  codLimitPaise: 0,
  serviceablePins: [],
  supportPhone: '',
  instagramUrl: '',
  sellerLegalName: '',
  sellerAddress: '',
  sellerGst: '',
  grievanceOfficer: '',
};

export const commerceFields = [
  'freeShippingThresholdPaise', 'shippingPaise', 'codEnabled', 'codLimitPaise', 'serviceablePins',
  'supportPhone', 'sellerLegalName', 'sellerAddress', 'sellerGst', 'grievanceOfficer',
];
export const contentFields = Object.keys(defaultSettings).filter(key => !commerceFields.includes(key));

// Admin textareas use "Question | Answer" lines; the browser stores arrays.
export function parsePairs(value, fallback = []) {
  if (!value) return [];
  const pairs = Array.isArray(value)
    ? value.map(item => ({ q: String(item?.q ?? '').trim(), a: String(item?.a ?? '').trim() }))
    : String(value)
        .split(/\r?\n/)
        .map(line => {
          const split = line.indexOf('|');
          return split < 0 ? null : { q: line.slice(0, split).trim(), a: line.slice(split + 1).trim() };
        });
  const valid = (pairs || []).filter(pair => pair?.q && pair?.a);
  return valid.length ? valid : fallback;
}

export const formatPairs = value =>
  parsePairs(value, [])
    .map(pair => `${pair.q} | ${pair.a}`)
    .join('\n');

export const whatsappLink = value => {
  const digits = String(value || '').replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : '';
};
