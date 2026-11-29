-- Idempotent catalog seed. Run after migrations 0001-0008.
-- Prices are rupees here and are stored as paise. Product images use the
-- storage: scheme; upload the matching files with scripts/upload-images.mjs.

begin;

with seed(id, name, price_rupees, tag, gender, fit, image, colors, badge) as (
  values
    (1,  'Classic Round Neck Tee',   599,  'CORE TEE',      'Men',     'Regular fit · 220 GSM',       'storage:product-images/men-core-tee.jpg',        array['#f4f0e9','#171715','#747b74'], 'BESTSELLER'),
    (2,  'Oversized ROXR Tee',       799,  'OVERSIZED',     'Men',     'Relaxed fit · Drop shoulder',  'storage:product-images/men-urban-tee.jpg',      array['#151514','#e2ded3','#35433f'], 'NEW DROP'),
    (3,  'French Terry Hoodie',      1099, 'FRENCH TERRY',  'Men',     'Heavyweight · Brushed inside', 'storage:product-images/men-black-hoodie.jpg',   array['#35433f','#171715','#9c978a'],  'LIMITED'),
    (4,  'Ribbed Crop Tee',          799,  'WOMEN',         'Women',   'Soft stretch · Cropped',       'storage:product-images/women-crop-top.jpg',     array['#171715','#eee9dd','#843c35'],  'JUST IN'),
    (5,  'Everyday Polo',            999,  'POLO',          'Men',     'Structured collar · Regular fit','storage:product-images/men-polo.jpg',          array['#171715','#f1ede4','#243c37'],  ''),
    (6,  'Graphic Back Tee',         899,  'CORE TEE',      'Unisex',  'Relaxed fit · Screen print',   'photo-1529139574466-a303027c1d8b',             array['#f1eee6','#171715'],             'ROXR ORIGINAL'),
    (7,  'Boxy Heavy Tee',           899,  'OVERSIZED',     'Women',   'Boxy fit · 260 GSM',           'storage:product-images/women-oversized-tee.jpg',array['#555b50','#171715','#ede9e0'],  ''),
    (8,  'Essential Polo Tee',       999,  'POLO',          'Unisex',  'Easy fit · Soft cotton',       'photo-1521572163474-6864f9cf17ab',             array['#171715','#e9e4d8'],             ''),
    (9,  'Chaos Graphic Tee',        1299, 'GRAPHIC TEE',   'Men',     'Heavyweight · 240 GSM',        'storage:product-images/men-graphic-tee.jpg',   array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (10, 'Loft Fleece Hoodie',       1499, 'HOODIE',        'Men',     'Warm fleece · Relaxed fit',    'storage:product-images/men-black-hoodie.jpg',   array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (11, 'Night Run Street Tee',     999,  'CORE TEE',      'Men',     'Soft cotton · Everyday fit',   'storage:product-images/men-street-fit.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (12, 'Essential Black Tee',      799,  'CORE TEE',      'Men',     'Regular fit · 220 GSM',        'storage:product-images/men-core-tee.jpg',      array['#171715','#eee9dd','#747b74'],  ''),
    (13, 'Urban Graphic Tee',        1099, 'GRAPHIC TEE',   'Men',     'Printed · Easy fit',           'storage:product-images/men-urban-tee.jpg',     array['#171715','#eee9dd','#747b74'],  ''),
    (14, 'Forest Fleece Hoodie',     1599, 'HOODIE',        'Men',     'Brushed fleece · Relaxed fit', 'storage:product-images/men-green-hoodie.jpg',  array['#171715','#eee9dd','#747b74'],  ''),
    (15, 'Essential Polo',           999,  'POLO',          'Men',     'Structured collar · Soft cotton','storage:product-images/men-polo.jpg',         array['#171715','#eee9dd','#747b74'],  ''),
    (16, 'ROXR Green Hoodie',        1699, 'HOODIE',        'Men',     'Heavyweight · Made to move',   'storage:product-images/men-hoodie.jpg',        array['#171715','#eee9dd','#747b74'],  ''),
    (17, 'Relaxed Cotton Tee',       699,  'CORE TEE',      'Men',     'Lightweight · Regular fit',    'storage:product-images/men-core-tee.jpg',      array['#171715','#eee9dd','#747b74'],  ''),
    (18, 'Oversized Street Tee',     899,  'OVERSIZED',     'Men',     'Drop shoulder · 240 GSM',      'storage:product-images/men-street-fit.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (19, 'ROXR Back Print Tee',      999,  'GRAPHIC TEE',   'Men',     'Screen print · Relaxed fit',   'storage:product-images/men-graphic-tee.jpg',   array['#171715','#eee9dd','#747b74'],  ''),
    (20, 'Daily Wear Polo',          1099, 'POLO',          'Men',     'Easy fit · Smooth cotton',     'storage:product-images/men-polo.jpg',          array['#171715','#eee9dd','#747b74'],  ''),
    (21, 'City Layer Tee',           849,  'CORE TEE',      'Men',     'Soft hand feel · Regular fit', 'storage:product-images/men-urban-tee.jpg',     array['#171715','#eee9dd','#747b74'],  ''),
    (22, 'Heavyweight Box Tee',      1199, 'OVERSIZED',     'Men',     'Boxy shape · 260 GSM',         'storage:product-images/men-street-fit.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (23, 'Weekend Graphic Tee',      949,  'GRAPHIC TEE',   'Men',     'Relaxed fit · Screen print',   'storage:product-images/men-graphic-tee.jpg',   array['#171715','#eee9dd','#747b74'],  ''),
    (25, 'Tie-neck Blouse',          1299, 'BLOUSE',        'Women',   'Soft weave · Easy drape',      'storage:product-images/women-yellow-tie.jpg',  array['#171715','#eee9dd','#747b74'],  'NEW DROP'),
    (26, 'Chocolate Ruffle Blouse',  1199, 'BLOUSE',        'Women',   'Textured · Button front',      'storage:product-images/women-ruffle-blouse.jpg',array['#171715','#eee9dd','#747b74'], 'NEW DROP'),
    (27, 'Gingham Vest Top',         999,  'TOPS',          'Women',   'Lightweight · Layer-ready',    'storage:product-images/women-check-vest.jpg',  array['#171715','#eee9dd','#747b74'],  ''),
    (28, 'Polka Ruffle Halter',      1099, 'TOPS',          'Women',   'Statement shape · Soft feel',  'storage:product-images/women-polka-halter.jpg',array['#171715','#eee9dd','#747b74'],  ''),
    (29, 'Classic White Tee',        699,  'CORE TEE',      'Women',   'Soft cotton · Regular fit',    'storage:product-images/women-classic-tee.jpg', array['#171715','#eee9dd','#747b74'],  ''),
    (30, 'Relaxed Crop Tee',         799,  'CROP TOP',      'Women',   'Easy stretch · Everyday fit',  'storage:product-images/women-crop-top.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (31, 'Oversized Street Tee',     899,  'OVERSIZED',     'Women',   'Roomy fit · 240 GSM',          'storage:product-images/women-oversized-tee.jpg',array['#171715','#eee9dd','#747b74'], ''),
    (32, 'Golden Hour Top',          1499, 'TOPS',          'Women',   'Going-out style · Soft lining','storage:product-images/women-hero-ai.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (33, 'Everyday Rib Tee',         749,  'CORE TEE',      'Women',   'Stretch rib · Close fit',      'storage:product-images/women-classic-tee.jpg', array['#171715','#eee9dd','#747b74'],  ''),
    (34, 'City Layer Shirt',         1199, 'SHIRTS',        'Women',   'Relaxed drape · Button front', 'storage:product-images/women-yellow-tie.jpg',  array['#171715','#eee9dd','#747b74'],  ''),
    (35, 'Weekend Crop Tee',         799,  'CROP TOP',      'Women',   'Soft cotton · Cropped length', 'storage:product-images/women-crop-top.jpg',    array['#171715','#eee9dd','#747b74'],  ''),
    (36, 'Streetwear Graphic Tee',   999,  'GRAPHIC TEE',   'Women',   'Printed · Relaxed fit',        'storage:product-images/women-oversized-tee.jpg',array['#171715','#eee9dd','#747b74'], ''),
    (37, 'Soft Jersey Tee',          699,  'CORE TEE',      'Women',   'Lightweight · Easy care',      'storage:product-images/women-classic-tee.jpg', array['#171715','#eee9dd','#747b74'],  ''),
    (38, 'Relaxed Button Shirt',     1299, 'SHIRTS',        'Women',   'Airy weave · Easy fit',        'storage:product-images/women-yellow-tie.jpg',  array['#171715','#eee9dd','#747b74'],  ''),
    (39, 'Modern Boxy Tee',          849,  'OVERSIZED',     'Women',   'Boxy fit · Soft cotton',       'storage:product-images/women-oversized-tee.jpg',array['#171715','#eee9dd','#747b74'], ''),
    (40, 'Everyday Layer Top',       899,  'TOPS',          'Women',   'Versatile · Light layering',   'storage:product-images/women-check-vest.jpg',  array['#171715','#eee9dd','#747b74'],  ''),
    (41, 'Casual Cotton Shirt',      1399, 'SHIRTS',        'Women',   'Comfort fit · Button front',   'storage:product-images/women-ruffle-blouse.jpg',array['#171715','#eee9dd','#747b74'], ''),
    (42, 'Easy Fit Crop Top',        749,  'CROP TOP',      'Women',   'Soft stretch · Everyday wear', 'storage:product-images/women-polka-halter.jpg',array['#171715','#eee9dd','#747b74'],  ''),
    (43, 'Utility Cargo Joggers',    1399, 'CARGO PANTS',   'Men',     'Relaxed taper · Utility pockets','storage:product-images/men-cargo-joggers-ai.png',array['#171715','#747b74'],        'NEW DROP')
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
