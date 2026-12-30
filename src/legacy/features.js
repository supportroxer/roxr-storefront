import { escapeHtml as esc, safeColor, safeImageUrl as safeUrl } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { resolvePictureMarkup } from '../lib/picture.js';
import { defaultSettings, parsePairs, whatsappLink } from '../lib/settings.js';
import { SIZE_ORDER, chartRowsForDisplay, convertMeasurement, getSizeChart, recommendSize } from '../lib/size-finder.js';

(() => {
  const authClient = () => import('../lib/auth.js').then(module => module.authClient()).then(client => {
    window.dispatchEvent(new CustomEvent('roxr:auth-ready', { detail: client }));
    return client;
  });
  const storeSettings = () => window.ROXRStore?.getSettings?.() || defaultSettings;
  const whatsappUrl = () => whatsappLink(storeSettings().supportWhatsapp);
  const slugOf = (product) => product?.slug || `${String(product?.name || 'product').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product'}-${product?.id ?? ''}`;
  const pageMode = Boolean(document.querySelector('#product-page-root'));
  const productToken = () => {
    const pathMatch = /^\/products?\/([^/]+)$/.exec(location.pathname || '');
    const raw = pathMatch?.[1];
    const match = raw ? null : /^#\/product\/([^/]+)$/.exec(location.hash || '');
    const token = raw || match?.[1] || '';
    if (!token) return '';
    try { return decodeURIComponent(token); } catch { return token; }
  };
  const clearProductHash = () => {
    if ((location.hash || '').startsWith('#/product/')) history.pushState(null, '', location.pathname + location.search);
  };
  const drawer = document.querySelector('#feature-drawer');
  const content = document.querySelector('#feature-content');
  const detailRoot = pageMode ? document.querySelector('#product-page-root') : content;
  const title = document.querySelector('#feature-title');
  const overlay = document.querySelector('#overlay');
  let productGalleryTimer;
  const note = text => { const el=document.querySelector('#toast'); el.textContent=text; el.classList.add('show'); clearTimeout(window.roxrToast); window.roxrToast=setTimeout(()=>el.classList.remove('show'),3400); };
  let openSeq=0;
  const open = (heading, html) => {
    openSeq++;
    clearInterval(productGalleryTimer);
    if (!heading.startsWith('product:')) clearProductHash();
    window.ROXRStore?.rememberDrawerFocus?.();
    document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true');d.inert=true});
    drawer.classList.toggle('product-mode', heading.startsWith('product:'));
    title.textContent=heading.startsWith('product:')?'':heading; content.innerHTML=resolvePictureMarkup(html); overlay.classList.add('show'); drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); drawer.inert=false; document.body.style.overflow='hidden'; window.ROXRStore?.focusDrawer?.(drawer);
  };
  const field=(label,name,type='text',placeholder='',attrs='',required=true)=>`<label class="service-field">${label}<input name="${name}" type="${type}" placeholder="${esc(placeholder)}" ${attrs} ${required?'required':''}></label>`;
  const pwField=(label,name,auto='current-password',extra='',placeholder='Your password')=>`<label class="service-field">${label}<span class="pw-wrap"><input name="${name}" type="password" autocomplete="${auto}" placeholder="${placeholder}" required ${extra}><button type="button" class="pw-toggle" data-password-toggle aria-pressed="false" aria-label="Show password">SHOW</button></span></label>`;
  const AUTH_LEDES={signin:'Welcome back. Sign in to track orders, manage exchanges and check out faster.',signup:'Create your ROXR account to track orders, exchange sizes and save your bag.',reset:'Enter your account email and we will send you a link to set a new password.'};
  const showAuthPanel=mode=>{
    const panels=content.querySelectorAll('[data-auth-panel]'); if(!panels.length)return;
    const currentEmail=content.querySelector('[data-auth-panel]:not([hidden]) [name="email"]')?.value||'';
    panels.forEach(panel=>{panel.hidden=panel.dataset.authPanel!==mode});
    content.querySelectorAll('[data-auth-tab]').forEach(tab=>{const on=tab.dataset.authTab===mode||(mode==='reset'&&tab.dataset.authTab==='signin');tab.classList.toggle('active',on);tab.setAttribute('aria-selected',String(on))});
    const lede=content.querySelector('[data-auth-lede]'); if(lede)lede.textContent=AUTH_LEDES[mode]||AUTH_LEDES.signin;
    const target=content.querySelector(`[data-auth-panel="${mode}"] [name="email"]`); if(target&&!target.value&&currentEmail)target.value=currentEmail;
    const result=content.querySelector('#account-result'); if(result){result.textContent='';result.className='auth-result'}
    content.querySelector(`[data-auth-panel="${mode}"] input`)?.focus({preventScroll:true});
  };
  const razorpayPublicKey=import.meta.env.VITE_RAZORPAY_KEY_ID||'';
  let razorpayScript;
  const loadRazorpay=()=>{
    if(window.Razorpay)return Promise.resolve();
    razorpayScript ||= new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.async=true;
      script.onload=resolve;script.onerror=()=>reject(new Error('Payment checkout could not load. Check your connection and try again.'));
      document.head.append(script);
    });
    return razorpayScript;
  };
  const callFunction=async(client,name,body)=>{
    const {data,error}=await client.functions.invoke(name,{body});
    if(!error)return data;
    let message=error.message;
    if(error.context&&typeof error.context.json==='function'){
      try{const details=await error.context.json();message=details.error||message}
      catch(parseError){console.warn('Could not read function error details:',parseError)}
    }
    throw new Error(message||'Request could not be completed.');
  };
  const confirmationItems=()=>{const items=window.ROXRStore?.getCart?.()||[];const products=window.ROXRStore?.getProducts?.()||[];return items.map(item=>({...item,name:products.find(p=>String(p.id)===String(item.id))?.name||'ROXR item'}))};
  const showConfirmation=(order,paymentMethod)=>{
    try{sessionStorage.setItem('roxr-last-order',JSON.stringify({...order,payment_method:paymentMethod,items:confirmationItems()}))}catch(error){console.warn('Could not keep a local order confirmation copy:',error)}
    window.ROXRStore?.clearCart?.();
    location.assign('/order-confirmation');
  };
  const pairsHtml=(value,fallback)=>{const pairs=parsePairs(value,fallback);return pairs.length?`<div class="faq-list">${pairs.map(pair=>`<details><summary>${esc(pair.q)}</summary><p>${esc(pair.a)}</p></details>`).join('')}</div>`:''};
  const waitForPayment=async(client,orderId)=>{
    for(let attempt=0;attempt<25;attempt++){
      const {data,error}=await client.from('orders').select('id,reference,status,payment_status,total_paise,discount_paise,coupon_code,created_at').eq('id',orderId).maybeSingle();
      if(error)throw error;
      if(data?.payment_status==='paid')return data;
      await new Promise(resolve=>setTimeout(resolve,1400));
    }
    return null;
  };
  const startPage={
    track:()=>open('TRACK YOUR ORDER',`<p class="service-lede">Enter your ROXR order number and the phone used at checkout. Sign in to see tracking events.</p><form data-service-form="track">${field('ORDER NUMBER','order','text','e.g. ROXR-A1B2C3D4','pattern="ROXR-[A-Za-z0-9]{8}"')}${field('PHONE NUMBER','phone','tel','10-digit mobile number','pattern="[6-9][0-9]{9}"')}<button type="submit" class="button button-dark service-submit">CHECK ORDER STATUS ↗</button></form><div id="service-result" aria-live="polite"></div>`),
    returns:()=>open('RETURNS & EXCHANGES',`<p class="service-lede">Start a size exchange or return request. Sign in to send your request to ROXR.</p><form data-service-form="returns">${field('ORDER NUMBER','order','text','e.g. ROXR-A1B2C3D4','pattern="ROXR-[A-Za-z0-9]{8}"')}${field('PHONE NUMBER','phone','tel','Phone used for the order','pattern="[6-9][0-9]{9}"')}<label class="service-field">WHAT DO YOU NEED?<select name="reason"><option>Change size</option><option>Return an item</option><option>Damaged or incorrect item</option></select></label><label class="service-field">NOTES<textarea name="notes" rows="3" placeholder="Tell us which item and size you need"></textarea></label><button type="submit" class="button button-dark service-submit">SEND REQUEST ↗</button></form><p class="service-footnote">${esc(parsePairs(storeSettings().policies,defaultSettings.policies).find(pair=>/return/i.test(pair.q))?.a||'Include the item and size you need so the team can help.')}</p><div id="service-result" aria-live="polite"></div>`),
    size:()=>{open('FIND YOUR PERFECT FIT',`<p class="service-lede">Use ROXR Fit Studio for an on-device estimate, then compare the garment's actual measurements before ordering.</p><h3 class="service-subhead">HOW TO MEASURE</h3><div class="measurement-steps"><span>01 · CHEST</span><span>02 · SHOULDER</span><span>03 · LENGTH</span><span>04 · SLEEVE</span></div><div class="notice-box">Use a flexible tape measure, keep it level and record centimetres. Regular and oversized fits can feel different even at the same label size.</div><p>Between sizes? Choose based on the fit you want: relaxed or closer to body. Check the product fit notes before ordering.</p>`);requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('roxr:open-fit-calculator')));},
    faq:()=>open('QUICK ANSWERS',`<p class="service-lede">Answers about orders, sizing, payment and coupons.</p>${pairsHtml(storeSettings().faq,defaultSettings.faq)}`),
    policies:()=>open('POLICIES',`<p class="service-lede">How ROXR handles delivery, returns, refunds, privacy and orders.</p>${pairsHtml(storeSettings().policies,defaultSettings.policies)}`),
    contact:()=>{
      const settings=storeSettings(),wa=whatsappUrl();
      open('CONTACT ROXR',`<p class="service-lede">Need help with a fit, order or exchange? Send ROXR a message and we will reply to your email.</p><div class="contact-options">${wa?`<button type="button" class="service-action" data-contact="whatsapp">WHATSAPP THE TEAM ↗</button>`:''}${settings.supportEmail?`<a class="service-action" href="mailto:${esc(settings.supportEmail)}">EMAIL SUPPORT ↗</a>`:''}${settings.supportPhone?`<a class="service-action" href="tel:${esc(String(settings.supportPhone).replace(/[^\d+]/g,''))}">CALL SUPPORT · ${esc(settings.supportPhone)}</a>`:''}</div><form data-service-form="contact">${field('YOUR NAME','name','text','Full name')}${field('EMAIL','email','email','you@example.com')}${field('PHONE (OPTIONAL)','phone','tel','10-digit mobile number','',false)}<label class="service-field">MESSAGE<textarea name="message" rows="4" placeholder="Tell us how we can help" required></textarea></label><button type="submit" class="button button-dark service-submit">SEND MESSAGE ↗</button></form><div id="service-result" aria-live="polite"></div>`);
    },
    about:()=>open('ABOUT ROXR',`<div class="about-panel"><p class="eyebrow">WEAR WHO YOU ARE.</p><h3>OWN YOUR CHAOS.</h3><p>ROXR is for people who move differently, think differently and choose their own way. Clothing should bring comfort, confidence and room to express yourself.</p><p>From fabric choices to confident fits, every piece is imagined for everyday movement—without following someone else's rules.</p><strong>BE COMFORTABLE. BE CONFIDENT. BE ROXR.</strong></div>`),
    account:async()=>{
      open('YOUR ROXR ACCOUNT', '<p class="service-lede">Loading account…</p>');const seq=openSeq;
      try {
        const client = await authClient();
        const { data, error } = await client.auth.getUser();
        if (error && error.name !== 'AuthSessionMissingError') throw error;
        if (data.user) {
          const orders=await client.from('orders').select('id,reference,status,payment_status,total_paise,created_at').order('created_at',{ascending:false});
          const history=orders.error?'<p>Order history is unavailable.</p>':orders.data.length?orders.data.map(o=>`<div class="notice-box">Order ${esc(o.reference||o.id)}<br>₹${(Number(o.total_paise)/100).toLocaleString('en-IN')} · ${esc(o.status)} · Payment ${esc(o.payment_status)}<br><button class="service-action" data-track-order="${esc(o.reference||'')}">TRACK ORDER ↗</button>${o.payment_status!=='paid'&&['pending','confirmed'].includes(o.status)?`<button class="service-action" data-cancel-order="${esc(o.reference||'')}">CANCEL ORDER</button>`:''}</div>`).join(''):'<p>No orders yet.</p>';
          const membership=await client.from('admin_users').select('role').eq('user_id',data.user.id).maybeSingle();
          const adminRole=membership.error?null:membership.data?.role;
          if(seq!==openSeq)return;
          open('YOUR ROXR ACCOUNT', `<p class="service-lede">Signed in as ${esc(data.user.email)}</p>${adminRole?`<a class="button button-dark service-submit" href="/admin">OPEN ADMIN PANEL ↗</a>`:''}<button class="service-action" data-account-logout>LOG OUT</button><h3 class="service-subhead">YOUR ORDERS</h3>${history}`);
        } else {
          if(seq!==openSeq)return;
          open('YOUR ROXR ACCOUNT', `<div class="auth-brand"><p class="eyebrow">ROXR® · MEMBERS</p><p class="auth-tagline" data-auth-lede>${AUTH_LEDES.signin}</p></div><div class="auth-tabs" role="tablist" aria-label="Account access"><button type="button" role="tab" data-auth-tab="signin" aria-selected="true" class="auth-tab active">SIGN IN</button><button type="button" role="tab" data-auth-tab="signup" aria-selected="false" class="auth-tab">SIGN UP</button></div><form data-auth-form="signin" data-auth-panel="signin">${field('EMAIL','email','email','you@example.com','autocomplete="email"')}${pwField('PASSWORD','password')}<div class="auth-row"><button type="button" class="text-link" data-auth-goto="reset">FORGOT PASSWORD?</button></div><button type="submit" class="button button-dark service-submit">SIGN IN ↗</button><p class="auth-switch">New to ROXR? <button type="button" class="text-link" data-auth-goto="signup">Create an account</button></p></form><form data-auth-form="signup" data-auth-panel="signup" hidden>${field('FULL NAME','name','text','Your full name','autocomplete="name"')}${field('EMAIL','email','email','you@example.com','autocomplete="email"')}${pwField('PASSWORD','password','new-password','data-strength-input','Create a password')}<p class="pw-strength" data-strength data-level="weak" hidden><span class="pw-strength-bar"><i></i></span><small data-strength-label>Weak</small></p>${pwField('CONFIRM PASSWORD','confirm','new-password','data-confirm-input','Confirm your password')}<button type="submit" class="button button-dark service-submit">CREATE ACCOUNT ↗</button><p class="auth-switch">Already have an account? <button type="button" class="text-link" data-auth-goto="signin">Sign in</button></p></form><form data-auth-form="reset" data-auth-panel="reset" hidden>${field('EMAIL','email','email','you@example.com','autocomplete="email"')}<button type="submit" class="button button-dark service-submit">SEND RESET LINK ↗</button><p class="auth-switch"><button type="button" class="text-link" data-auth-goto="signin">← Back to sign in</button></p></form><p id="account-result" class="auth-result" role="status" aria-live="polite"></p>`);
        }
      } catch (error) { if(seq!==openSeq)return; open('YOUR ROXR ACCOUNT', `<p class="service-lede">${esc(error.message || 'Account service is unavailable.')}</p>`); }
    },
    orders:async()=>{await startPage.account();requestAnimationFrame(()=>content.querySelector('.service-subhead')?.scrollIntoView({block:'start'}))},
    password:()=>open('SET A NEW PASSWORD',`<p class="service-lede">Choose a new password for your ROXR account.</p><form data-password-form>${pwField('NEW PASSWORD','password','new-password','minlength="6"','Your new password')}<button type="submit" class="button button-dark service-submit">SAVE PASSWORD ↗</button></form><p id="password-result" class="auth-result" role="status" aria-live="polite"></p>`),
    checkout:async()=>{
      const items=window.ROXRStore?.getCart?.()||[];
      if(!items.length){open('SECURE CHECKOUT','<p class="service-lede">Your bag is empty. Add a ROXR piece before checking out.</p><button class="service-action" data-feature="shop">BROWSE THE COLLECTION ↗</button>');return}
      open('SECURE CHECKOUT','<p class="service-lede">Preparing your checkout…</p>');
      try{
        const client=await authClient();
        const {data}=await client.auth.getUser();
        if(!data.user){open('SECURE CHECKOUT','<p class="service-lede">Sign in to place your order. Your bag is saved while you sign in.</p><button class="service-action" data-feature="account">SIGN IN ↗</button>');return}
        open('SECURE CHECKOUT',`<p class="service-lede">${items.length} item${items.length===1?'':'s'} in your bag. The final total, shipping and taxes are calculated securely before payment.</p><form data-service-form="checkout"><h3 class="service-subhead">01 · CONTACT</h3>${field('MOBILE NUMBER','phone','tel','10-digit mobile number','pattern="[6-9][0-9]{9}" maxlength="10" autocomplete="tel"')}${field('EMAIL','email','email','you@example.com','autocomplete="email"')}<h3 class="service-subhead">02 · DELIVERY ADDRESS</h3>${field('FULL NAME','name','text','Name for delivery','autocomplete="name"')}${field('PIN CODE','pin','text','6-digit PIN code','pattern="[1-9][0-9]{5}" maxlength="6" inputmode="numeric" autocomplete="postal-code"')}${field('HOUSE / STREET','address','text','House number and street','autocomplete="street-address"')}${field('AREA, CITY & STATE','city','text','Area, city and state','autocomplete="address-level2"')}<h3 class="service-subhead">03 · PAYMENT</h3><label class="pay-choice"><input type="radio" name="payment" value="razorpay" checked> UPI / card / wallet (Razorpay)</label>${storeSettings().codEnabled===false?'':'<label class="pay-choice"><input type="radio" name="payment" value="cod"> Cash on delivery</label>'}${field('COUPON CODE (OPTIONAL)','coupon','text',storeSettings().couponCode||'ROXR25','',false)}<div class="notice-box">Shipping, coupon discounts, taxes and the final payable total are calculated on the server. The confirmed amount is shown before payment.</div><button type="submit" class="button button-dark service-submit">PLACE ORDER ↗</button></form><p id="service-result" role="status" aria-live="polite"></p>`);
      }catch(error){open('SECURE CHECKOUT',`<p class="service-lede">${esc(error.message||'Checkout is unavailable.')}</p>`)}
    }
  };
  const productDetails = (card, override) => {
    const id=override?.id??card.dataset.product;
    const stored=override||(window.ROXRStore?.getProducts?.()||[]).find(p=>String(p.id)===String(id))||{};
    const name=stored.name||card.querySelector('.product-name')?.textContent||'ROXR piece';
    const price=Number(stored.price)||Number((card.querySelector('.product-price')?.textContent||'').replace(/[^0-9]/g,''))||0;
    const fit=stored.fit||card.querySelector('.product-meta')?.textContent||'Everyday fit';
    const rawImages=Array.isArray(stored.images)&&stored.images.length?stored.images:(stored.image?[stored.image]:[card.querySelector('.product-photo img')?.src||'']);
    const photos=rawImages.filter(Boolean).map(src=>imageUrl(src,1400)).filter(Boolean);
    if(!photos.length)photos.push(card.querySelector('.product-photo img')?.src||'/images/neutral-640.webp');
    const colours=(Array.isArray(stored.colors)&&stored.colors.length?stored.colors:['#171715']).map(c=>safeColor(c));
    const COLOR_NAMES={'#171715':'Onyx Black','#151514':'Black','#f4f0e9':'Cream','#747b74':'Sage Grey','#e2ded3':'Bone','#35433f':'Forest Green','#9c978a':'Stone','#843c35':'Rust','#eee9dd':'Ivory','#f1ede4':'Sand','#243c37':'Deep Teal','#555b50':'Moss Grey','#ede9e0':'Ecru','#f1eee6':'Pearl'};
    const colorName=hex=>COLOR_NAMES[String(hex||'').toLowerCase()]||hex;
    const all=window.ROXRStore?.getProducts?.()||[];
    const candidates=all.filter(p=>String(p.id)!==String(id)&&p.published!==false);
    const related=candidates.filter(p=>p.gender===stored.gender||p.tag===stored.tag).concat(candidates).filter((p,i,a)=>a.findIndex(x=>String(x.id)===String(p.id))===i).slice(0,6);
    const srcOf=p=>imageUrl(Array.isArray(p.images)&&p.images.length?p.images[0]:p.image||'',500);
    const sizeStock=s=>stored.sizes&&Object.prototype.hasOwnProperty.call(stored.sizes,s)?Number(stored.sizes[s]):Number(stored.stock)>0?Number(stored.stock):0;
    const availableSizes=['S','M','L','XL','XXL'].filter(s=>sizeStock(s)>0);
    const gallery=photos.map((src,i)=>`<button type="button" class="detail-thumb ${i===0?'active':''}" data-gallery-pick="${i}" aria-label="View product photo ${i+1}" aria-pressed="${i===0}"><img data-img-context="pdp-thumb" data-product-id="${esc(id)}" src="${esc(src)}" alt="${esc(name)} view ${i+1}" loading="lazy"></button>`).join('');
    const details=`<div class="product-page" data-product-detail="${esc(id)}" data-size-chart-category="${esc(stored.sizeChartCategory||'')}">
      <div class="product-detail-layout">
        <section class="detail-gallery" aria-label="Product images">
          <div class="detail-main-photo"><img data-gallery-main data-img-context="pdp-main" data-product-id="${esc(id)}" src="${esc(photos[0])}" alt="${esc(name)}"/><span class="detail-drop-tag">ROXR · DROP 01</span>${photos.length>1?`<button type="button" class="detail-gallery-arrow prev" data-gallery-step="-1" aria-label="Previous photo">‹</button><button type="button" class="detail-gallery-arrow next" data-gallery-step="1" aria-label="Next photo">›</button>`:''}</div>
          ${photos.length>1?`<div class="detail-thumbs">${gallery}</div><p class="detail-gallery-hint">${photos.length} PRODUCT VIEWS · SWIPE TO EXPLORE</p>`:''}
        </section>
        <section class="detail-buy">
          <p class="eyebrow">ROXR · ${esc(stored.tag||'DROP 01')}</p><h1>${esc(name)}</h1>
          <div class="detail-price-row"><strong>₹${price.toLocaleString('en-IN')}</strong>${Number(stored.compareAtPaise)>price*100?`<s>₹${Number(stored.compareAtPaise/100).toLocaleString('en-IN')}</s><b class="detail-discount">-${Math.round((1-(price*100)/Number(stored.compareAtPaise))*100)}%</b>`:''}<span>Inclusive of taxes</span></div>
          <p class="detail-fit-copy">${esc(fit)}</p><div class="detail-promo"><span>ROXR EVERYDAY</span><b>Made to move. Built to wear.</b></div>
          <div class="detail-option-head"><b>COLOUR</b><span data-colour-label>${esc(colorName(colours[0]))}</span></div>
          <div class="detail-colours" role="radiogroup" aria-label="Choose colour">${colours.map((c,i)=>`<button type="button" class="detail-colour ${i===0?'selected':''}" style="--swatch:${c}" data-detail-colour="${c}" role="radio" aria-checked="${i===0}" aria-label="Colour ${esc(colorName(c))}"><span></span></button>`).join('')}</div>
          <div class="detail-option-head size-title"><b>SELECT SIZE</b><span class="size-head-actions"><button type="button" class="text-link" data-size-finder>FIND MY SIZE ↗</button><button type="button" class="text-link" data-size-guide>SIZE GUIDE ↗</button></span></div>
          <div class="size-choices" role="group" aria-label="Select a size">${['S','M','L','XL','XXL'].map(s=>`<button type="button" data-detail-size="${s}" aria-pressed="false" ${sizeStock(s)<=0?'disabled aria-label="'+s+' sold out"':''}>${s}</button>`).join('')}</div>
          <div class="size-guide-panel" data-size-guide-panel hidden></div>
          <div class="size-finder-panel" data-size-finder-panel hidden></div>
          <div class="detail-qty-row"><span>QUANTITY</span><div class="detail-qty"><button type="button" data-qty-minus aria-label="Decrease quantity">−</button><span data-qty-value aria-live="polite">1</span><button type="button" data-qty-plus aria-label="Increase quantity">+</button></div><button type="button" class="text-link" data-detail-wishlist aria-pressed="false">♡ SAVE</button></div><button class="button button-dark detail-add" data-detail-add="${esc(id)}" disabled>${availableSizes.length?'ADD TO BAG <span>↗</span>':'SOLD OUT'}</button>
          <div class="detail-stickybar"><span class="detail-sticky-price">₹${price.toLocaleString('en-IN')}</span><button type="button" class="button button-dark detail-add-clone" data-detail-add-clone="${esc(id)}" disabled>${availableSizes.length?'ADD TO BAG <span>↗</span>':'SOLD OUT'}</button></div>
          <button class="text-link detail-fit" data-size-finder>NOT SURE ABOUT YOUR SIZE? FIND MY SIZE ↗</button>
          <div class="detail-accordions"><details open><summary>PRODUCT DETAILS</summary><p>${esc(fit)}. Designed for everyday movement. Check the garment label for confirmed fabric and wash-care details.</p></details><details><summary>DELIVERY & RETURNS</summary><p>Delivery estimates depend on your PIN code. Contact ROXR support for help with an order or size exchange.</p>${storeSettings().codEnabled===false?'':'<p>Cash on delivery (COD) is available on this order.</p>'}</details><details><summary>FABRIC & FIT</summary><p>${esc(fit)}. ${esc(stored.tag||'ROXR essentials')} — check the garment label for confirmed fabric composition and wash-care details.</p></details><details><summary>CARE</summary><p>Follow the care instructions on the product label to keep your ROXR piece looking its best.</p></details></div>
        </section>
      </div>
      ${related.length?`<section class="detail-related"><div class="detail-related-heading"><div><p class="eyebrow">MORE TO EXPLORE</p><h3>YOU MAY ALSO LIKE.</h3></div><span>ROXR FAVOURITES</span></div><div class="detail-related-rail">${related.map(p=>`<button class="detail-related-card" type="button" data-related-product="${esc(p.id)}"><img data-img-context="pdp-related" data-product-id="${esc(p.id)}" src="${esc(srcOf(p))}" alt="${esc(p.name)}" loading="lazy"><span><b>${esc(p.name)}</b><strong>₹${Number(p.price||0).toLocaleString('en-IN')}</strong></span><small>${esc(p.fit||p.tag||'ROXR')}</small></button>`).join('')}</div></section>`:''}
    </div>`;
    if(pageMode){
      detailRoot.innerHTML=resolvePictureMarkup(details);
      const crumb=document.querySelector('[data-breadcrumb-product]');if(crumb)crumb.textContent=name;
      document.title=`${name} - ROXR`;
    }else{
      open(`product:${name.toUpperCase()}`,details);
    }
    let selectedSize='';let selectedColour=colours[0]||'';let activeImage=0;let detailQty=1;
    let imageChangeRequest=0;const showImage=async index=>{const next=(index+photos.length)%photos.length;const request=++imageChangeRequest;const preload=new Image();preload.src=photos[next];try{if(!preload.complete)await new Promise((resolve,reject)=>{preload.onload=resolve;preload.onerror=reject});if(preload.naturalWidth===0||request!==imageChangeRequest)return;const main=detailRoot.querySelector('[data-gallery-main]');if(main){main.closest('picture')?.querySelectorAll('source').forEach(source=>source.remove());main.removeAttribute('srcset');main.src=photos[next];detailRoot.querySelector('.detail-main-photo')?.classList.remove('is-zoomed')}activeImage=next;detailRoot.querySelectorAll('[data-gallery-pick]').forEach((b,i)=>{b.classList.toggle('active',i===activeImage);b.setAttribute('aria-pressed',String(i===activeImage))})}catch(error){console.warn('Product image could not load:',error)}};
    detailRoot.querySelectorAll('[data-gallery-pick]').forEach(b=>b.addEventListener('click',()=>showImage(Number(b.dataset.galleryPick))));
    detailRoot.querySelectorAll('[data-gallery-step]').forEach(b=>b.addEventListener('click',()=>showImage(activeImage+Number(b.dataset.galleryStep))));
    const mainPhoto=detailRoot.querySelector('.detail-main-photo');let touchStart=0;mainPhoto?.addEventListener('touchstart',e=>{touchStart=e.changedTouches[0].clientX},{passive:true});mainPhoto?.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchStart;if(Math.abs(delta)>45)showImage(activeImage+(delta<0?1:-1))},{passive:true});
    mainPhoto?.addEventListener('click',e=>{if(e.target.closest('button'))return;mainPhoto.classList.toggle('is-zoomed')});
    mainPhoto?.addEventListener('pointermove',e=>{if(!mainPhoto.classList.contains('is-zoomed'))return;const r=mainPhoto.getBoundingClientRect();if(r.width&&r.height){mainPhoto.style.setProperty('--zoom-x',(((e.clientX-r.left)/r.width)*100)+'%');mainPhoto.style.setProperty('--zoom-y',(((e.clientY-r.top)/r.height)*100)+'%')}});
    if(photos.length>1)productGalleryTimer=setInterval(()=>{if(pageMode?!detailRoot.querySelector(`[data-product-detail="${CSS.escape(String(id))}"]`):(!drawer.classList.contains('open')||!content.querySelector(`[data-product-detail="${CSS.escape(String(id))}"]`))){clearInterval(productGalleryTimer);return}if(document.hidden)return;showImage(activeImage+1)},3000);
    detailRoot.querySelectorAll('[data-detail-size]').forEach(b=>b.addEventListener('click',()=>selectSize(b.dataset.detailSize)));
    detailRoot.querySelectorAll('[data-detail-colour]').forEach(b=>b.addEventListener('click',()=>{selectedColour=b.dataset.detailColour;detailRoot.querySelectorAll('[data-detail-colour]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-checked',String(x===b))});const label=detailRoot.querySelector('[data-colour-label]');if(label)label.textContent=colorName(selectedColour)}));
    const selectSize=(size,{scroll=false}={})=>{if(!size||sizeStock(size)<=0)return false;selectedSize=size;detailRoot.querySelectorAll('[data-detail-size]').forEach(x=>{const on=x.dataset.detailSize===size;x.classList.toggle('selected',on);x.setAttribute('aria-pressed',String(on))});detailRoot.querySelectorAll('[data-detail-add],[data-detail-add-clone]').forEach(b=>{b.disabled=false});if(scroll)detailRoot.querySelector('.size-title')?.scrollIntoView({behavior:'smooth',block:'center'});return true};
    const chartCategory=stored.sizeChartCategory||'';
    const chart=getSizeChart(chartCategory);
    const guidePanel=detailRoot.querySelector('[data-size-guide-panel]');
    const finderPanel=detailRoot.querySelector('[data-size-finder-panel]');
    let guideUnit='in';
    const renderGuide=()=>{
      if(!guidePanel)return;
      if(!chart){guidePanel.innerHTML=`<b>SIZE GUIDE</b><p>A verified ROXR size chart is not assigned to this product yet. Please check the garment label or contact ROXR support.</p>`;return}
      const rows=chartRowsForDisplay(chart,guideUnit);
      guidePanel.innerHTML=`<div class="size-guide-head"><b>${esc(chart.title)}</b><span role="group" aria-label="Measurement units"><button type="button" data-guide-unit="in" aria-pressed="${guideUnit==='in'}">IN</button><button type="button" data-guide-unit="cm" aria-pressed="${guideUnit==='cm'}">CM</button></span></div><p>${chart.basis==='body'?'Chest is a body measurement on this chart. Shoulder and length are garment measurements.':'Measurements are finished garment measurements.'}</p><div class="size-table-wrap"><table class="size-table"><thead><tr><th scope="col">MEASUREMENT</th>${SIZE_ORDER.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${esc(row.label)}${row.basis==='body'?' (body)':''}</th>${row.values.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="size-measure-help"><b>How to measure:</b> Chest — around the fullest part, under the arms. Shoulder — seam to seam across the back. Length — shoulder point to hem. For garment comparison, lay the item flat and measure pit to pit ×2 for chest.</p>`;
      guidePanel.querySelectorAll('[data-guide-unit]').forEach(b=>b.addEventListener('click',()=>{guideUnit=b.dataset.guideUnit;renderGuide()}));
    };
    const renderFinder=(step='method',result=null)=>{
      if(!finderPanel)return;
      if(!chart){finderPanel.innerHTML=`<b>FIND MY SIZE</b><p>A verified ROXR size chart is not assigned to this product yet, so Smart Size Finder is unavailable for this item. Please check the garment label or contact ROXR support.</p><button type="button" class="text-link" data-finder-close>CLOSE</button><button type="button" class="text-link" data-finder-guide>VIEW SIZE GUIDE</button>`;return}
      const audience=stored.gender==='Women'?'Women':stored.gender==='Men'?'Men':chart.audience;
      if(step==='method'){
        finderPanel.innerHTML=`<b>FIND MY SIZE</b><p>How would you like to find your size?</p><div class="finder-methods"><button type="button" class="button button-dark" data-finder-method="body">ENTER MY BODY MEASUREMENTS</button>${chart.basis==='body'?'':'<button type="button" class="button button-outline-dark" data-finder-method="garment">COMPARE WITH A T-SHIRT I OWN</button>'}</div><p class="finder-note">${chart.basis==='body'?'This chart uses body measurements.':'For garment comparison, lay a similar garment flat and measure chest pit-to-pit ×2, shoulder seam-to-seam, and length.'}</p><button type="button" class="text-link" data-finder-close>CLOSE</button>`;
      }else if(step==='measurements'){
        const method=finderPanel.dataset.method||'body';
        const isBodyChart=chart.basis==='body';
        const garmentMode=method==='garment';
        finderPanel.innerHTML=`<b>${esc(chart.title)}</b><p>${garmentMode?'Measure a similar garment laid flat.':(isBodyChart?'Enter your body chest measurement.':'Enter body measurements — we’ll apply your ease allowance against garment sizes.')}</p><form data-finder-form><label class="service-field">UNIT<select name="unit"><option value="in" ${finderPanel.dataset.unit!=='cm'?'selected':''}>Inches</option><option value="cm" ${finderPanel.dataset.unit==='cm'?'selected':''}>Centimetres</option></select></label><label class="service-field">${garmentMode?'GARMENT CHEST (LAYING FLAT ×2)':'BODY CHEST'}<input name="chest" type="number" inputmode="decimal" step="0.1" min="1" required value="${esc(finderPanel.dataset.chest||'')}"></label><label class="service-field">SHOULDER (OPTIONAL)<input name="shoulder" type="number" inputmode="decimal" step="0.1" min="1" value="${esc(finderPanel.dataset.shoulder||'')}"></label><label class="service-field">HEIGHT (OPTIONAL — FOR REFERENCE ONLY)<input name="height" type="number" inputmode="decimal" step="0.1" min="1" value="${esc(finderPanel.dataset.height||'')}"></label>${method==='body'&&!isBodyChart?`<label class="service-field">EASE ALLOWANCE YOU WANT ADDED TO BODY CHEST<input name="allowance" type="number" inputmode="decimal" step="0.5" min="0" max="12" required value="${esc(finderPanel.dataset.allowance||'2')}"></label><p class="finder-note">ROXR charts don’t publish a universal ease allowance. Enter the extra room you want beyond your body measurement, or use garment comparison instead.</p>`:''}<label class="service-field">PREFERRED FIT<select name="fit"><option value="Regular">Regular</option><option value="Relaxed">Relaxed</option><option value="Oversized">Oversized</option></select></label><p class="finder-error" data-finder-error role="status"></p><div class="finder-actions"><button type="button" class="button button-outline-dark" data-finder-back>BACK</button><button type="submit" class="button button-dark">FIND MY SIZE</button></div></form>`;
      }else if(step==='result'&&result){
        finderPanel.innerHTML=`<b>YOUR RECOMMENDED SIZE</b><div class="finder-result-size">${esc(result.recommendedSize)}</div><p><b>${esc(result.confidence)}.</b> ${esc(result.explanation)}</p><p class="finder-note">Fit: ${esc(result.fitLabel)}${result.preferredFit?` · You prefer ${esc(result.preferredFit)}`:''}${result.allowanceNote?`<br>${esc(result.allowanceNote)}`:''}</p>${result.alternativeSize?`<p><b>Alternative:</b> ${esc(result.alternativeSize)} — ${esc(result.alternativeReason||'')}</p>`:''}${result.recommendedAvailable===false?`<p class="finder-warning">Size ${esc(result.recommendedSize)} is currently unavailable. You can still compare neighbouring sizes.</p>`:''}<div class="finder-actions"><button type="button" class="button button-dark" data-finder-select="${esc(result.recommendedSize)}" ${result.recommendedAvailable===false?'disabled':''}>SELECT SIZE ${esc(result.recommendedSize)}</button><button type="button" class="button button-outline-dark" data-finder-compare>COMPARE SIZES</button><button type="button" class="button button-outline-dark" data-finder-edit>EDIT MEASUREMENTS</button></div>`;
      }
      finderPanel.querySelector('[data-finder-close]')?.addEventListener('click',()=>{finderPanel.hidden=true;finderPanel.innerHTML=''});
      finderPanel.querySelector('[data-finder-guide]')?.addEventListener('click',()=>{finderPanel.hidden=true;renderGuide();guidePanel.hidden=false;guidePanel.scrollIntoView({behavior:'smooth',block:'nearest'})});
      finderPanel.querySelectorAll('[data-finder-method]').forEach(b=>b.addEventListener('click',()=>{finderPanel.dataset.method=b.dataset.finderMethod;renderFinder('measurements')}));
      finderPanel.querySelector('[data-finder-back]')?.addEventListener('click',()=>renderFinder('method'));
      finderPanel.querySelector('[data-finder-edit]')?.addEventListener('click',()=>renderFinder('measurements'));
      finderPanel.querySelector('[data-finder-compare]')?.addEventListener('click',()=>{renderGuide();guidePanel.hidden=false;guidePanel.scrollIntoView({behavior:'smooth',block:'nearest'})});
      finderPanel.querySelector('[data-finder-select]')?.addEventListener('click',e=>{if(selectSize(e.currentTarget.dataset.finderSelect,{scroll:true})){finderPanel.hidden=true;note(`Size ${e.currentTarget.dataset.finderSelect} selected.`)}});
      const form=finderPanel.querySelector('[data-finder-form]');
      form?.addEventListener('submit',e=>{
        e.preventDefault();
        const values=new FormData(form);
        const err=finderPanel.querySelector('[data-finder-error]');
        const unit=String(values.get('unit')||'in');
        const chestRaw=String(values.get('chest')||'').trim();
        const shoulderRaw=String(values.get('shoulder')||'').trim();
        const allowanceRaw=String(values.get('allowance')||'').trim();
        const method=finderPanel.dataset.method||'body';
        finderPanel.dataset.unit=unit;finderPanel.dataset.chest=chestRaw;finderPanel.dataset.shoulder=shoulderRaw;finderPanel.dataset.height=String(values.get('height')||'');finderPanel.dataset.allowance=allowanceRaw;
        if(!chestRaw){if(err)err.textContent='Enter a chest measurement.';return}
        const chestIn=convertMeasurement(chestRaw,unit);
        const shoulderIn=shoulderRaw?convertMeasurement(shoulderRaw,unit):null;
        const allowanceIn=method==='body'&&chart.basis!=='body'?Number(convertMeasurement(allowanceRaw,unit)):null;
        if(method==='body'&&chart.basis!=='body'&&(!Number.isFinite(allowanceIn)||allowanceIn<0)){if(err)err.textContent='Enter your ease allowance (0–12"), or go back and compare a garment you own.';return}
        const result=recommendSize({chartCategory,audience,method,chestIn,shoulderIn,allowanceIn,preferredFit:String(values.get('fit')||'Regular'),availableSizes});
        if(result.status!=='ok'){if(err)err.textContent=result.message||'Please check your measurements and try again.';return}
        renderFinder('result',result);
      });
    };
    detailRoot.querySelector('[data-size-guide]')?.addEventListener('click',()=>{renderGuide();guidePanel.hidden=!guidePanel.hidden;if(!guidePanel.hidden)finderPanel.hidden=true});
    detailRoot.querySelectorAll('[data-size-finder]').forEach(b=>b.addEventListener('click',()=>{finderPanel.hidden=false;guidePanel.hidden=true;renderFinder('method');finderPanel.scrollIntoView({behavior:'smooth',block:'nearest'})}));
    const addCurrent=()=>{if(!selectedSize){note('Choose a size first.');detailRoot.querySelector('.size-title')?.scrollIntoView({behavior:'smooth',block:'center'});return}if(window.ROXRStore?.addToCart(id,selectedSize,selectedColour,detailQty)){if(!pageMode)overlay.click()}/* addToCart already toasted the specific reason */};
    detailRoot.querySelectorAll('[data-detail-add],[data-detail-add-clone]').forEach(b=>b.addEventListener('click',addCurrent));
    detailRoot.querySelector('[data-qty-minus]')?.addEventListener('click',()=>{detailQty=Math.max(1,detailQty-1);const el=detailRoot.querySelector('[data-qty-value]');if(el)el.textContent=detailQty});
    detailRoot.querySelector('[data-qty-plus]')?.addEventListener('click',()=>{detailQty=Math.min(10,detailQty+1);const el=detailRoot.querySelector('[data-qty-value]');if(el)el.textContent=detailQty});
    const wishBtn=detailRoot.querySelector('[data-detail-wishlist]');
    const syncWish=()=>{const s=window.ROXRStore?.isSaved?.(id);if(wishBtn){wishBtn.textContent=s?'♥ SAVED':'♡ SAVE';wishBtn.setAttribute('aria-pressed',String(!!s))}};
    syncWish();
    wishBtn?.addEventListener('click',async()=>{await window.ROXRStore?.toggleWishlist?.(id,wishBtn);syncWish()});
    detailRoot.querySelectorAll('[data-related-product]').forEach(b=>b.addEventListener('click',()=>{openProduct(b.dataset.relatedProduct);if(pageMode)scrollTo(0,0);else content.scrollTop=0}));
  };
  const findProduct = token => (window.ROXRStore?.getProducts?.()||[]).find(product=>
    String(product.id)===String(token)||product.slug===token||slugOf(product)===token);
  const openProduct = token => {
    const product=findProduct(token);
    if(!product){
      if(pageMode){
        // Cold deep-link: products may not have loaded yet (the
        // roxr:products-loaded listener re-invokes openProductFromHash).
        // Only declare not-found once the catalogue itself has loaded.
        if(!(window.ROXRStore?.getProducts?.()||[]).length)return false;
        detailRoot.innerHTML='<div class="product-notfound"><p class="eyebrow">404</p><h2>Product not found.</h2><p>This piece may have moved or sold out.</p><a class="button button-dark" href="/collections/all">CONTINUE SHOPPING</a></div>';
        document.title='Product not found - ROXR';
      }
      return false;
    }
    if(!pageMode){location.assign(`/products/${encodeURIComponent(slugOf(product))}`);return true}
    const card=document.querySelector(`[data-product="${CSS.escape(String(product.id))}"]`)||{dataset:{product:product.id},querySelector:()=>null};
    const alreadyOpen=drawer.classList.contains('open')&&content.querySelector(`[data-product-detail="${CSS.escape(String(product.id))}"]`);
    if(!alreadyOpen)productDetails(card,product);
    if(pageMode){
      const path=`/products/${encodeURIComponent(slugOf(product))}`;
      if(location.pathname!==path)history.pushState(null,'',path+location.search);
    }else{
      const hash=`#/product/${encodeURIComponent(slugOf(product))}`;
      if((location.hash||'')!==hash)history.pushState(null,'',location.pathname+location.search+hash);
    }
    const images=Array.isArray(product.images)&&product.images.length?product.images:(product.image?[product.image]:[]);
    document.dispatchEvent(new CustomEvent('roxr:product-viewed',{detail:{id:product.id,productId:product.id,name:product.name,price:Number(product.price)||0,compareAtPaise:Number(product.compareAtPaise)||0,image:imageUrl(images[0]||'',500),slug:slugOf(product)}}));
    if(pageMode)scrollTo(0,0);else content.scrollTop=0;
    return true;
  };
  if(window.ROXRStore)window.ROXRStore.openProduct=openProduct;
  const openProductFromHash=()=>{
    const token=productToken();
    if(!token)return;
    const product=findProduct(token);
    const openDetail=content.querySelector('[data-product-detail]');
    if(product&&openDetail&&drawer.classList.contains('open')){
      const renderedCategory=openDetail.dataset.sizeChartCategory||'';
      if(String(openDetail.dataset.productDetail)===String(product.id)&&renderedCategory!==(product.sizeChartCategory||''))productDetails(document.querySelector(`[data-product="${CSS.escape(String(product.id))}"]`)||{dataset:{product:product.id},querySelector:()=>null},product);
    }
    openProduct(token);
  };
  const syncProductFromUrl=()=>{
    const token=productToken();
    if(token){openProduct(token);return}
    if(!pageMode&&drawer.classList.contains('open')&&content.querySelector('[data-product-detail]')){
      window.dispatchEvent(new CustomEvent('roxr:close-drawers'));
    }
  };
  window.addEventListener('hashchange',syncProductFromUrl);
  window.addEventListener('popstate',syncProductFromUrl);
  document.addEventListener('roxr:products-loaded',openProductFromHash);
  openProductFromHash();
  // Only boot the auth client on page load for a recovery link; account actions load it lazily.
  if(/type=recovery|access_token=/.test(location.hash))authClient().then(db=>db.auth.onAuthStateChange((event)=>{
    if(event==='PASSWORD_RECOVERY')startPage.password();
  })).catch(error=>console.warn('Password recovery could not start:',error));
  document.addEventListener('click',async e=>{
    if(e.target.closest('[data-account-logout]')) { authClient().then(client=>client.auth.signOut()).then(()=>{window.ROXRStore?.clearSaved?.();return startPage.account()}).catch(error=>note(error.message)); return; }
    if(e.target.closest('[data-feature="shop"]')){e.preventDefault();overlay.click();const bestSection=document.querySelector('#best');if(bestSection)bestSection.scrollIntoView({behavior:'smooth'});else location.assign('/collections/all');return}
    const trackOrder=e.target.closest('[data-track-order]');if(trackOrder&&trackOrder.dataset.trackOrder){e.preventDefault();startPage.track();const field=content.querySelector('[name="order"]');if(field)field.value=trackOrder.dataset.trackOrder;return}
    const cancel=e.target.closest('[data-cancel-order]');if(cancel){e.preventDefault();const reference=cancel.dataset.cancelOrder;if(!reference)return;if(!confirm(`Cancel order ${reference}?`))return;cancel.disabled=true;try{const client=await authClient();await callFunction(client,'cancel-order',{reference});await startPage.account();note('Order cancelled. Reserved stock has been released.')}catch(error){note(error.message);cancel.disabled=false}return}
    const authTab=e.target.closest('[data-auth-tab]'); if(authTab){e.preventDefault();showAuthPanel(authTab.dataset.authTab);return}
    const authGoto=e.target.closest('[data-auth-goto]'); if(authGoto){e.preventDefault();showAuthPanel(authGoto.dataset.authGoto);return}
    const pwToggle=e.target.closest('[data-password-toggle]'); if(pwToggle){const input=pwToggle.closest('.pw-wrap')?.querySelector('input');if(input){const show=input.type==='password';input.type=show?'text':'password';pwToggle.textContent=show?'HIDE':'SHOW';pwToggle.setAttribute('aria-pressed',String(show));pwToggle.setAttribute('aria-label',show?'Hide password':'Show password');input.focus()}return}
    const link=e.target.closest('[data-feature]'); if(link){e.preventDefault();const page=link.dataset.feature;(startPage[page]||startPage.faq)();return}
    if(e.target.closest('.support-bubble,[data-support-open]')){open('HOW CAN WE HELP?',`<p class="service-lede">Choose how you would like to reach ROXR.</p><div class="support-menu"><button data-feature="track">📦 TRACK MY ORDER</button><button data-feature="returns">🔄 SIZE EXCHANGE OR RETURN</button><button data-feature="size">📏 HELP ME FIND MY SIZE</button><button data-feature="faq">💸 COD, PAYMENTS & FAQ</button>${whatsappUrl()?'<button data-contact="whatsapp">TALK TO THE ROXR TEAM ↗</button>':''}<button data-feature="contact">✉️ SEND A MESSAGE</button></div>`);return}
    if(e.target.closest('[data-open-fit]')){e.preventDefault();window.dispatchEvent(new CustomEvent('roxr:open-fit-calculator'));return}
    if(e.target.closest('.fit-open')){e.preventDefault();window.dispatchEvent(new CustomEvent('roxr:open-fit-calculator'));return}
    const card=e.target.closest('.product-card'); if(card&&!e.target.closest('button')){openProduct(card.dataset.product);return}
    if(e.target.closest('[data-contact="whatsapp"]')){const url=whatsappUrl();if(url)window.open(url,'_blank','noopener,noreferrer');}
  });
  document.addEventListener('roxr:checkout',()=>startPage.checkout());
  document.addEventListener('input',e=>{
    if(e.target.closest?.('[data-service-form="checkout"]')){const f=e.target.closest('[data-service-form="checkout"]');delete f.dataset.idempotencyKey}
    if(!e.target.closest?.('[data-strength-input]'))return;
    const meter=content.querySelector('[data-strength]'); if(!meter)return;
    const value=e.target.value; let score=0;
    if(value.length>=6)score++; if(value.length>=10)score++; if(/[a-z]/.test(value)&&/[A-Z]/.test(value))score++; if(/\d/.test(value))score++; if(/[^A-Za-z0-9]/.test(value))score++;
    meter.hidden=!value; meter.dataset.level=score<=1?'weak':score===2?'fair':score===3?'good':'strong';
    meter.querySelector('[data-strength-label]').textContent=value.length<6?'Use at least 6 characters.':`Password strength: ${meter.dataset.level[0].toUpperCase()+meter.dataset.level.slice(1)}`;
  });
  content.addEventListener('submit',async e=>{
    const accountForm=e.target.closest('[data-auth-form]');
    if(accountForm) {
      e.preventDefault(); if(accountForm.dataset.submitting)return; accountForm.dataset.submitting='1';
      const mode=accountForm.dataset.authForm; const result=content.querySelector('#account-result');
      const button=accountForm.querySelector('button[type="submit"]'); const label=button?.textContent||'';
      const say=(message,isError)=>{result.textContent=message;result.className=`auth-result ${isError?'is-error':'is-success'}`};
      if(button){button.disabled=true;button.textContent={signin:'SIGNING IN…',signup:'CREATING ACCOUNT…',reset:'SENDING…'}[mode]||'WORKING…'}
      try {
        const client=await authClient(); const values=new FormData(accountForm);
        const email=String(values.get('email')||'').trim().toLowerCase();
        if(!email) throw new Error('Enter your email address.');
        if(mode==='reset'){
          const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/'});
          if(error) throw error; say('Check your email for a password reset link.',false); return;
        }
        const password=String(values.get('password')||''); if(!password) throw new Error('Enter your password.');
        if(mode==='signup'){
          const name=String(values.get('name')||'').trim(); if(!name) throw new Error('Enter your full name.');
          if(password.length<6) throw new Error('Use a password of at least 6 characters.');
          if(password!==String(values.get('confirm')||'')) throw new Error('Passwords do not match.');
          const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/',data:{full_name:name}}});
          if(error) throw error;
          accountForm.elements.password.value=''; accountForm.elements.confirm.value='';
          if(data.session){await startPage.account();return}
          showAuthPanel('signin'); say('Account created. Check your email to confirm your account, then sign in.',false); return;
        }
        const {error}=await client.auth.signInWithPassword({email,password});
        if(error) throw error; accountForm.elements.password.value='';
        await startPage.account();
      } catch(error) {
        let message=error.message||'Unable to continue.';
        if(/invalid login credentials/i.test(message))message='Email or password is incorrect. Please try again.';
        else if(/already registered/i.test(message))message='If an account exists for this email, try signing in — or use Reset Password if you have forgotten it.';
        else if(/email not confirmed/i.test(message))message='Check your inbox for a confirmation link, then sign in.';
        else if(/rate limit/i.test(message))message='Too many attempts. Please wait a moment and try again.';
        else if(/password should be/i.test(message))message='Use a password of at least 6 characters.';
        say(message,true);
      } finally { if(button){button.disabled=false;button.textContent=label} delete accountForm.dataset.submitting; }
      return;
    }
    const passwordForm=e.target.closest('[data-password-form]');
    if(passwordForm){
      e.preventDefault();const result=content.querySelector('#password-result'),button=passwordForm.querySelector('button[type="submit"],.service-submit'),label=button?button.textContent:'';if(button){button.disabled=true;button.textContent='Saving…'}result.textContent='Saving…';result.className='auth-result';
      try{const client=await authClient();const {error}=await client.auth.updateUser({password:passwordForm.elements.password.value});if(error)throw error;result.textContent='Password updated.';result.classList.add('is-success');passwordForm.reset();await startPage.account()}
      catch(error){result.textContent=error.message||'Could not update your password.';result.classList.add('is-error')}finally{if(button){button.disabled=false;button.textContent=label}}
      return;
    }
    const form=e.target.closest('[data-service-form]'); if(!form)return;e.preventDefault();if(form.dataset.submitting)return;form.dataset.submitting='1';const data=Object.fromEntries(new FormData(form));const result=content.querySelector('#service-result');
    if(form.dataset.serviceForm==='track'){
      const button=form.querySelector('button[type="submit"],.service-submit');if(button)button.disabled=true;result.textContent='Looking up your order…';
      try{
        const client=await authClient();const {data:session}=await client.auth.getUser();
        if(!session.user)throw new Error('Sign in to your ROXR account to track an order.');
        const reference=String(data.order||'').trim().toUpperCase();
        const {data:order,error}=await client.from('orders').select('id,reference,status,payment_status,total_paise,phone,awb,tracking_url,created_at').eq('reference',reference).maybeSingle();
        if(error)throw error;
        if(!order||String(order.phone).replace(/\D/g,'')!==String(data.phone||'').replace(/\D/g,''))throw new Error('No order matched that number and phone. Check both and try again.');
        const {data:events}=await client.from('order_events').select('status,payment_status,note,created_at').eq('order_id',order.id).order('created_at',{ascending:false});
        const timeline=(events||[]).map(event=>`<div class="notice-box"><b>${esc(event.status||event.payment_status||'UPDATE')}</b><br>${esc(event.note||'')}<br><small>${esc(new Date(event.created_at).toLocaleString())}</small></div>`).join('');
        result.innerHTML=`<div class="notice-box"><b>${esc(order.reference)}</b><br>${esc(order.status)} · Payment ${esc(order.payment_status)} · ₹${(Number(order.total_paise)/100).toLocaleString('en-IN')}</div>${order.awb?`<div class="notice-box">AWB ${esc(order.awb)}${order.tracking_url?` · <a href="${esc(safeUrl(order.tracking_url))}" target="_blank" rel="noopener">TRACK PARCEL ↗</a>`:''}</div>`:''}<h3 class="service-subhead">ORDER UPDATES</h3>${timeline||'<p>No updates yet.</p>'}`;
        form.reset();
      }catch(error){result.innerHTML=`<div class="notice-box">${esc(error.message||'Could not look up this order.')}</div>`}
      finally{if(button)button.disabled=false;delete form.dataset.submitting}
      return;
    }
    if(form.dataset.serviceForm==='returns'||form.dataset.serviceForm==='contact'){
      const button=form.querySelector('button[type="submit"],.service-submit');if(!button){result.textContent='This form could not be opened. Please refresh and try again.';delete form.dataset.submitting;return}const label=button.textContent;
      button.disabled=true;button.textContent='SENDING…';result.textContent='Sending your message…';
      try{
        const db=await authClient();const {data:session}=await db.auth.getUser();
        if(form.dataset.serviceForm==='returns'){
          if(!session.user)throw Error('Please sign in to your ROXR account before submitting a request.');
          const {error}=await db.from('support_requests').insert({order_reference:String(data.order||'').trim().toUpperCase(),reason:data.reason,notes:String(data.notes||'').trim(),phone:String(data.phone||'').trim()});
          if(error)throw error;
          result.textContent='Your request was sent to ROXR.';
        }else{
          const message={name:String(data.name||'').trim(),email:String(data.email||'').trim().toLowerCase(),phone:String(data.phone||'').trim(),subject:'Storefront enquiry',message:String(data.message||'').trim()};
          if(session.user)message.user_id=session.user.id;
          const {error}=await db.from('contact_messages').insert(message);
          if(error)throw error;
          result.textContent='Your message was sent to ROXR.';
        }
        form.reset();
      }catch(error){result.textContent=error.message||'Could not send your message. Please try again.'}
      finally{if(button){button.disabled=false;button.textContent=label}delete form.dataset.submitting}
      return;
    }
    if(form.dataset.serviceForm==='checkout'){
      const button=form.querySelector('button[type="submit"],.service-submit');
      try{
        if(!button)throw new Error('Checkout could not be opened. Refresh and try again.');button.disabled=true;button.textContent='PLACING ORDER…';result.textContent='Creating your order securely…';
        const client=await authClient();const {data:session}=await client.auth.getUser();if(!session.user)throw new Error('Sign in before placing an order.');
        const items=window.ROXRStore?.getCart?.()||[];if(!items.length)throw new Error('Your bag is empty.');
        form.dataset.idempotencyKey ||= globalThis.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,char=>{const random=Math.floor(Math.random()*16);return (char==='x'?random:(random&3)|8).toString(16)});
        const values=Object.fromEntries(new FormData(form));
        const isCod=values.payment==='cod';
        const order=await callFunction(client,isCod?'cod-order':'create-order',{...values,items,idempotency_key:form.dataset.idempotencyKey});
        if(isCod){showConfirmation(order,'Cash on delivery');form.reset();return}
        const keyId=order.key_id||razorpayPublicKey;if(!keyId)throw new Error('Payments are not configured yet. Add VITE_RAZORPAY_KEY_ID to .env or RAZORPAY_KEY_ID to the create-order Edge Function.');
        await loadRazorpay();result.textContent='Choose a payment method in the secure Razorpay window…';
        let paid=false;
        await new Promise(resolve=>{
          const checkout=new window.Razorpay({
            key_id:keyId,amount:order.amount,currency:order.currency||'INR',order_id:order.razorpay_order_id,
            name:'ROXR',description:`Order ${order.reference}`,prefill:{name:values.name,email:values.email,contact:values.phone},
            theme:{color:'#d8ff4d'},handler:()=>{paid=true;resolve()},modal:{ondismiss:resolve}
          });
          checkout.on('payment.failed',()=>{result.textContent='That payment attempt failed. You can retry in the secure window, or close it to cancel.'});
          checkout.open();
        });
        if(!paid){delete form.dataset.idempotencyKey;result.innerHTML='<div class="notice-box">Payment was not completed. No amount was captured; try again when ready.</div>';return}
        result.textContent='Payment received. Confirming your order…';
        const confirmed=await waitForPayment(client,order.id);
        if(confirmed){showConfirmation({...order,...confirmed,total_paise:order.total_paise??confirmed.total_paise,discount_paise:order.discount_paise??confirmed.discount_paise,coupon_code:order.coupon_code??confirmed.coupon_code},'Razorpay');form.reset()}
        else result.innerHTML=`<div class="notice-box">Payment received for ${esc(order.reference)}. Confirmation may take a few minutes; check My Account shortly.</div>`;
      }catch(error){result.innerHTML=`<div class="notice-box">${esc(error.message||'Could not place the order.')}</div>`}
      finally{if(button){button.disabled=false;button.textContent='PLACE ORDER ↗'}delete form.dataset.submitting}
      return;
    }
  });
  document.addEventListener('keydown',e=>{const card=e.target.closest?.('.product-card');if(card&&!e.target.closest('button')&&e.key==='Enter'){e.preventDefault();openProduct(card.dataset.product)}});
  document.documentElement.dataset.roxrFeaturesReady='1';
})();
