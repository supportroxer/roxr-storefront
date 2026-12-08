-- Idempotent catalog seed. Run after migrations 0001-0008.
-- Prices are rupees here and are stored as paise. Product images reference the
-- generated local manifest keys in src/lib/image-manifest.js (originals in assets-src/).

begin;

with seed(id, name, price_rupees, tag, gender, fit, image, colors, badge) as (
  values
    (1,  'Classic Round Neck Tee',   599,  'CORE TEE',      'Men',     'Regular fit · 220 GSM',       'categories/men-core-tee',        array['#f4f0e9','#171715','#747b74'], 'BESTSELLER'),
    (2,  'Oversized ROXR Tee',       799,  'OVERSIZED',     'Men',     'Relaxed fit · Drop shoulder',  'categories/men-urban-tee',      array['#151514','#e2ded3','#35433f'], 'NEW DROP'),
    (3,  'French Terry Hoodie',      1099, 'FRENCH TERRY',  'Men',     'Heavyweight · Brushed inside', 'categories/men-black-hoodie',   array['#35433f','#171715','#9c978a'],  'LIMITED'),
    (4,  'Ribbed Crop Tee',          799,  'WOMEN',         'Women',   'Soft stretch · Cropped',       'categories/women-crop-top',     array['#171715','#eee9dd','#843c35'],  'JUST IN'),
    (5,  'Everyday Polo',            999,  'POLO',          'Men',     'Structured collar · Regular fit','categories/men-polo',          array['#171715','#f1ede4','#243c37'],  ''),
    (6,  'Graphic Back Tee',         899,  'CORE TEE',      'Unisex',  'Relaxed fit · Screen print',   'categories/men-graphic-tee',                  array['#f1eee6','#171715'],             'ROXR ORIGINAL'),
    (7,  'Boxy Heavy Tee',           899,  'OVERSIZED',     'Women',   'Boxy fit · 260 GSM',           'categories/women-oversized-tee',array['#555b50','#171715','#ede9e0'],  ''),
    (8,  'Essential Polo Tee',       999,  'POLO',          'Unisex',  'Easy fit · Soft cotton',       'categories/men-polo',                          array['#171715','#e9e4d8'],             ''),
    (9,  'Chaos Graphic Tee',        1299, 'GRAPHIC TEE',   'Men',     'Heavyweight · 240 GSM',        'categories/men-graphic-tee',   array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (10, 'Loft Fleece Hoodie',       1499, 'HOODIE',        'Men',     'Warm fleece · Relaxed fit',    'categories/men-black-hoodie',   array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (11, 'Night Run Street Tee',     999,  'CORE TEE',      'Men',     'Soft cotton · Everyday fit',   'categories/men-street-fit',    array['#171715','#eee9dd','#747b74'],  ''),
    (12, 'Essential Black Tee',      799,  'CORE TEE',      'Men',     'Regular fit · 220 GSM',        'categories/men-core-tee',      array['#171715','#eee9dd','#747b74'],  ''),
    (13, 'Urban Graphic Tee',        1099, 'GRAPHIC TEE',   'Men',     'Printed · Easy fit',           'categories/men-urban-tee',     array['#171715','#eee9dd','#747b74'],  ''),
    (14, 'Forest Fleece Hoodie',     1599, 'HOODIE',        'Men',     'Brushed fleece · Relaxed fit', 'categories/men-green-hoodie',  array['#171715','#eee9dd','#747b74'],  ''),
    (15, 'Essential Polo',           999,  'POLO',          'Men',     'Structured collar · Soft cotton','categories/men-polo',         array['#171715','#eee9dd','#747b74'],  ''),
    (16, 'ROXR Green Hoodie',        1699, 'HOODIE',        'Men',     'Heavyweight · Made to move',   'categories/men-hoodie',        array['#171715','#eee9dd','#747b74'],  ''),
    (17, 'Relaxed Cotton Tee',       699,  'CORE TEE',      'Men',     'Lightweight · Regular fit',    'categories/men-core-tee',      array['#171715','#eee9dd','#747b74'],  ''),
    (18, 'Oversized Street Tee',     899,  'OVERSIZED',     'Men',     'Drop shoulder · 240 GSM',      'categories/men-street-fit',    array['#171715','#eee9dd','#747b74'],  ''),
    (19, 'ROXR Back Print Tee',      999,  'GRAPHIC TEE',   'Men',     'Screen print · Relaxed fit',   'categories/men-graphic-tee',   array['#171715','#eee9dd','#747b74'],  ''),
    (20, 'Daily Wear Polo',          1099, 'POLO',          'Men',     'Easy fit · Smooth cotton',     'categories/men-polo',          array['#171715','#eee9dd','#747b74'],  ''),
    (21, 'City Layer Tee',           849,  'CORE TEE',      'Men',     'Soft hand feel · Regular fit', 'categories/men-urban-tee',     array['#171715','#eee9dd','#747b74'],  ''),
    (22, 'Heavyweight Box Tee',      1199, 'OVERSIZED',     'Men',     'Boxy shape · 260 GSM',         'categories/men-street-fit',    array['#171715','#eee9dd','#747b74'],  ''),
    (23, 'Weekend Graphic Tee',      949,  'GRAPHIC TEE',   'Men',     'Relaxed fit · Screen print',   'categories/men-graphic-tee',   array['#171715','#eee9dd','#747b74'],  ''),
    (25, 'Tie-neck Blouse',          1299, 'BLOUSE',        'Women',   'Soft weave · Easy drape',      'categories/women-yellow-tie',  array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (26, 'Chocolate Ruffle Blouse',  1199, 'BLOUSE',        'Women',   'Textured · Button front',      'categories/women-ruffle-blouse',array['#171715','#eee9dd','#747b74'], 'NEW DROP'),
    (27, 'Gingham Vest Top',         999,  'TOPS',          'Women',   'Lightweight · Layer-ready',    'categories/women-check-vest',  array['#171715','#eee9dd','#747b74'],  ''),
    (28, 'Polka Ruffle Halter',      1099, 'TOPS',          'Women',   'Statement shape · Soft feel',  'categories/women-polka-halter',array['#171715','#eee9dd','#747b74'],  ''),
    (29, 'Classic White Tee',        699,  'CORE TEE',      'Women',   'Soft cotton · Regular fit',    'categories/women-classic-tee', array['#171715','#eee9dd','#747b74'],  ''),
    (30, 'Relaxed Crop Tee',         799,  'CROP TOP',      'Women',   'Easy stretch · Everyday fit',  'categories/women-crop-top',    array['#171715','#eee9dd','#747b74'],  ''),
    (31, 'Oversized Street Tee',     899,  'OVERSIZED',     'Women',   'Roomy fit · 240 GSM',          'categories/women-oversized-tee',array['#171715','#eee9dd','#747b74'], ''),
    (32, 'Golden Hour Top',          1499, 'TOPS',          'Women',   'Going-out style · Soft lining','categories/women-hero-ai',    array['#171715','#eee9dd','#747b74'],  ''),
    (33, 'Everyday Rib Tee',         749,  'CORE TEE',      'Women',   'Stretch rib · Close fit',      'categories/women-classic-tee', array['#171715','#eee9dd','#747b74'],  ''),
    (34, 'City Layer Shirt',         1199, 'SHIRTS',        'Women',   'Relaxed drape · Button front', 'categories/women-yellow-tie',  array['#171715','#eee9dd','#747b74'],  ''),
    (35, 'Weekend Crop Tee',         799,  'CROP TOP',      'Women',   'Soft cotton · Cropped length', 'categories/women-crop-top',    array['#171715','#eee9dd','#747b74'],  ''),
    (36, 'Streetwear Graphic Tee',   999,  'GRAPHIC TEE',   'Women',   'Printed · Relaxed fit',        'categories/women-oversized-tee',array['#171715','#eee9dd','#747b74'], ''),
    (37, 'Soft Jersey Tee',          699,  'CORE TEE',      'Women',   'Lightweight · Easy care',      'categories/women-classic-tee', array['#171715','#eee9dd','#747b74'],  ''),
    (38, 'Relaxed Button Shirt',     1299, 'SHIRTS',        'Women',   'Airy weave · Easy fit',        'categories/women-yellow-tie',  array['#171715','#eee9dd','#747b74'],  ''),
    (39, 'Modern Boxy Tee',          849,  'OVERSIZED',     'Women',   'Boxy fit · Soft cotton',       'categories/women-oversized-tee',array['#171715','#eee9dd','#747b74'], ''),
    (40, 'Everyday Layer Top',       899,  'TOPS',          'Women',   'Versatile · Light layering',   'categories/women-check-vest',  array['#171715','#eee9dd','#747b74'],  ''),
    (41, 'Casual Cotton Shirt',      1399, 'SHIRTS',        'Women',   'Comfort fit · Button front',   'categories/women-ruffle-blouse',array['#171715','#eee9dd','#747b74'], ''),
    (42, 'Easy Fit Crop Top',        749,  'CROP TOP',      'Women',   'Soft stretch · Everyday wear', 'categories/women-polka-halter',array['#171715','#eee9dd','#747b74'],  ''),
    (43, 'Utility Cargo Joggers',    1399, 'CARGO PANTS',   'Men',     'Relaxed taper · Utility pockets','categories/men-cargo-joggers-ai',array['#171715','#747b74'],        'NEW DROP')
)
insert into public.products (id, slug, name, price_paise, gender, tag, fit, colors, images, badge, published)
select id,
       regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g') || '-' || id,
       name, price_rupees * 100, gender, tag, fit, colors, array[image], badge, true
from seed
on conflict (id) do update set
  name = excluded.name,
  price_paise = excluded.price_paise,
  gender = excluded.gender,
  tag = excluded.tag,
  fit = excluded.fit,
  colors = excluded.colors,
  images = excluded.images,
  badge = excluded.badge,
  published = true;

-- The insert trigger creates all five size rows; this sets their opening stock.
-- products.stock is recalculated automatically by the sync trigger.
insert into public.product_variants (product_id, size, stock)
select p.id, v.size, v.stock
from public.products p
cross join (values ('S',4), ('M',6), ('L',5), ('XL',3), ('XXL',2)) as v(size, stock)
on conflict (product_id, size) do update set stock = excluded.stock;

insert into public.store_settings (id, data)
values ('storefront', '{
  "heroTop": "OWN YOUR",
  "heroEm": "CHAOS.",
  "heroSub": "Built for those who don’t follow the crowd.",
  "announcement": "NEW DROP · FIND YOUR FIT",
  "dropNote": "Fresh styles. Same attitude.",
  "heroOffer": "FLAT 25% OFF",
  "heroCashback": "",
  "heroVoucher": "FLAT 25% OFF",
  "couponCode": "ROXR25",
  "supportWhatsapp": "",
  "supportEmail": "",
  "faq": [
    {"q":"How do I choose my size?","a":"Open Fit Studio for an estimate, then check the product fit notes and size guide before ordering."},
    {"q":"How do I track my order?","a":"Sign in, open My Account and use Track Order with your ROXR reference and the phone number used at checkout."},
    {"q":"Can I pay with cash on delivery?","a":"COD is selected at checkout. The confirmed total is shown before you place the order."},
    {"q":"Can I cancel an order?","a":"Unpaid orders that are pending or confirmed can be cancelled from My Account. Paid orders need ROXR support."},
    {"q":"How do I request an exchange or return?","a":"Open Returns & Exchanges, sign in and send your order number with the item and size you need."},
    {"q":"How do I use a coupon?","a":"Enter an active code at checkout. The discount is calculated from the final item total on the server."}
  ],
  "policies": [
    {"q":"Shipping","a":"Shipping and taxes, if any, are included in the confirmed checkout total before payment. Delivery timing depends on your PIN code and carrier."},
    {"q":"Returns & exchanges","a":"Sign in and submit a request through Returns & Exchanges with your order reference. The ROXR team will respond with next steps."},
    {"q":"Refunds","a":"Refunds for paid orders are handled by ROXR support through the original payment method."},
    {"q":"Privacy","a":"ROXR stores the account, order and contact details needed to fulfil your order. Use the contact form for account or data requests."},
    {"q":"Terms","a":"Prices, availability and order acceptance are confirmed at checkout. Orders are subject to stock confirmation."}
  ]
}'::jsonb)
on conflict (id) do update set data = public.store_settings.data || excluded.data;

insert into public.coupons (code, type, value, min_order_paise, active)
values ('ROXR25', 'percent', 25, 0, true)
on conflict (code) do update set
  type = excluded.type,
  value = excluded.value,
  min_order_paise = excluded.min_order_paise,
  active = true;

commit;
