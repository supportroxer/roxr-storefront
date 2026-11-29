import { authClient } from '../lib/auth.js';
import { escapeHtml as esc, safeColor } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';

(() => {
  // Support channel is intentionally unset until ROXR supplies its real business number.
  const SUPPORT_WHATSAPP = '';
  const drawer = document.querySelector('#feature-drawer');
  const content = document.querySelector('#feature-content');
  const title = document.querySelector('#feature-title');
  const overlay = document.querySelector('#overlay');
  let productGalleryTimer;
  const note = text => { const el=document.querySelector('#toast'); el.textContent=text; el.classList.add('show'); clearTimeout(window.roxrToast); window.roxrToast=setTimeout(()=>el.classList.remove('show'),3400); };
  const open = (heading, html) => {
    clearInterval(productGalleryTimer);
    document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true')});
    drawer.classList.toggle('product-mode', heading.startsWith('product:'));
    title.textContent=heading.startsWith('product:')?'':heading; content.innerHTML=html; overlay.classList.add('show'); drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  };
  const field=(label,name,type='text',placeholder='')=>`<label class="service-field">${label}<input name="${name}" type="${type}" placeholder="${placeholder}" required></label>`;
  const startPage={
    track:()=>open('TRACK YOUR ORDER',`<p class="service-lede">Enter the order number and phone used at checkout. Live carrier tracking activates after ROXR connects a fulfilment provider.</p><form data-service-form="track">${field('ORDER NUMBER','order','text','e.g. ROXR-1001')}${field('PHONE NUMBER','phone','tel','10-digit mobile number')}<button class="button button-dark service-submit">CHECK ORDER STATUS ↗</button></form><p class="service-footnote">This demo does not look up real orders or parcel locations.</p><div id="service-result" aria-live="polite"></div>`),
    returns:()=>open('RETURNS & EXCHANGES',`<p class="service-lede">Start a size exchange or return request. Sign in to send your request to ROXR.</p><form data-service-form="returns">${field('ORDER NUMBER','order','text','Your order number')}${field('PHONE NUMBER','phone','tel','Phone used for the order')}<label class="service-field">WHAT DO YOU NEED?<select name="reason"><option>Change size</option><option>Return an item</option><option>Damaged or incorrect item</option></select></label><label class="service-field">NOTES<textarea name="notes" rows="3" placeholder="Tell us which item and size you need"></textarea></label><button class="button button-dark service-submit">SEND REQUEST ↗</button></form><p class="service-footnote">Draft policy for review: the provided brief suggests a 7-day request window and first size exchange. Confirm final terms before publishing them as a promise.</p><div id="service-result" aria-live="polite"></div>`),
    size:()=>open('FIND YOUR PERFECT FIT',`<p class="service-lede">Use ROXR Fit Studio for an on-device estimate, then compare the garment's actual measurements before ordering.</p><button class="button button-dark" data-open-fit>OPEN SIZE CALCULATOR ↗</button><h3 class="service-subhead">HOW TO MEASURE</h3><div class="measurement-steps"><span>01 · CHEST</span><span>02 · SHOULDER</span><span>03 · LENGTH</span><span>04 · SLEEVE</span></div><div class="notice-box">Regular and oversized fits need separate garment charts. Verified garment measurements and fabric details have not been supplied yet, so this preview does not show an invented size chart.</div><p>Between sizes? Choose based on the fit you want: relaxed or closer to body. Always use the specific product's chart when available.</p>`),
    faq:()=>open('QUICK ANSWERS',`<p class="service-lede">Answers shown here are launch-draft content. Replace delivery, fabric and exchange details with confirmed ROXR terms.</p><div class="faq-list">${[
      ['How do I choose my size?','Open Fit Studio for an estimate and compare against the garment measurements on the product page.'],
      ['How long does delivery take?','Delivery times depend on your PIN code and carrier. Connect a fulfilment provider to show an accurate estimate.'],
      ['Do you offer COD?','Cash on delivery is planned in the supplied brief. Availability and any COD fee must be confirmed at checkout.'],
      ['Can I exchange for another size?','The brief proposes a 7-day exchange window. Final conditions and pickup availability need confirmation before launch.'],
      ['How should I wash my ROXR tee?','Follow the care label on the garment. Product-specific wash instructions should be added when inventory is finalized.'],
      ['How can I cancel an order?','Contact ROXR with your order number. Cancellation actions are not connected in this demo.']
    ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`),
    policies:()=>open('POLICIES · DRAFTS',`<p class="service-lede">The supplied document contains example policy copy. These are editable placeholders, not approved legal or operational terms.</p><div class="faq-list">${[
      ['Shipping','Confirm dispatch times, serviceable areas, prepaid shipping rules, COD fees and tracking provider before publishing.'],
      ['Returns & exchanges','Confirm request window, eligibility, pickup process, exchange charges and refund timing.'],
      ['Refunds','Confirm payment-provider settlement and refund timelines. Do not promise a fixed 48-hour refund until operations support it.'],
      ['Privacy','Add the actual business identity, contact, data collection purposes, retention period and processors.'],
      ['Terms & conditions','Add final pricing, stock, cancellation, delivery and dispute terms before taking orders.']
    ].map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div>`),
    contact:()=>open('CONTACT ROXR',`<p class="service-lede">Need help with a fit, order or exchange? Contact channels will appear here when ROXR supplies its real details.</p><div class="contact-options"><button class="service-action" data-contact="whatsapp">WHATSAPP THE TEAM ↗</button><div class="notice-box">Add ROXR’s verified WhatsApp number and support email before launch. No message is sent from this preview.</div></div>`),
    about:()=>open('ABOUT ROXR',`<div class="about-panel"><p class="eyebrow">WEAR WHO YOU ARE.</p><h3>OWN YOUR CHAOS.</h3><p>ROXR is for people who move differently, think differently and choose their own way. Clothing should bring comfort, confidence and room to express yourself.</p><p>From fabric choices to confident fits, every piece is imagined for everyday movement—without following someone else's rules.</p><strong>BE COMFORTABLE. BE CONFIDENT. BE ROXR.</strong></div>`),
    account:async()=>{
      open('YOUR ROXR ACCOUNT', '<p class="service-lede">Loading account…</p>');
      try {
        const client = await authClient();
        const { data, error } = await client.auth.getUser();
        if (error && error.name !== 'AuthSessionMissingError') throw error;
        if (data.user) {
          const orders=await client.from('orders').select('id,status,payment_status,total_paise,created_at').order('created_at',{ascending:false});
          const history=orders.error?'<p>Order history is unavailable.</p>':orders.data.length?orders.data.map(o=>`<div class="notice-box">Order ${esc(o.id)}<br>₹${(Number(o.total_paise)/100).toLocaleString('en-IN')} · ${esc(o.status)} · Payment ${esc(o.payment_status)}</div>`).join(''):'<p>No orders yet.</p>';
          open('YOUR ROXR ACCOUNT', `<p class="service-lede">Signed in as ${esc(data.user.email)}</p><button class="service-action" data-account-logout>LOG OUT</button><h3 class="service-subhead">YOUR ORDERS</h3>${history}`);
        } else {
          open('YOUR ROXR ACCOUNT', `<p class="service-lede">Sign in or create a customer account.</p><form data-account-form><label class="service-field">EMAIL<input name="email" type="email" autocomplete="email" placeholder="you@example.com" required></label><label class="service-field">PASSWORD<input name="password" type="password" autocomplete="current-password" placeholder="Your password" required></label><button type="submit" name="action" value="signin" class="button button-dark service-submit">SIGN IN</button><button type="submit" name="action" value="signup" class="service-action">CREATE ACCOUNT</button></form><p id="account-result" role="status" aria-live="polite"></p>`);
        }
      } catch (error) { open('YOUR ROXR ACCOUNT', `<p class="service-lede">${esc(error.message || 'Account service is unavailable.')}</p>`); }
    },
    checkout:()=>open('SECURE CHECKOUT',`<p class="service-lede">Demo checkout layout based on the supplied brief. No order or payment is submitted from this preview.</p><form data-service-form="checkout"><h3 class="service-subhead">01 · CONTACT</h3>${field('MOBILE NUMBER','phone','tel','10-digit mobile number')}${field('EMAIL','email','email','you@example.com')}<h3 class="service-subhead">02 · DELIVERY ADDRESS</h3>${field('FULL NAME','name','text','Name for delivery')}${field('PIN CODE','pin','text','6-digit PIN code')}${field('HOUSE / STREET','address','text','Delivery address')}${field('AREA, CITY & STATE','city','text','Area, city, state')}<h3 class="service-subhead">03 · PAYMENT</h3><label class="pay-choice"><input type="radio" name="payment" value="UPI" checked> UPI</label><label class="pay-choice"><input type="radio" name="payment" value="Card"> Credit / debit card</label><label class="pay-choice"><input type="radio" name="payment" value="COD"> Cash on delivery (planned)</label><div class="notice-box">Payment provider, delivery rates, taxes and actual cart totals must be connected before orders can be placed.</div><button class="button button-dark service-submit">REVIEW DEMO CHECKOUT</button></form><p id="service-result" aria-live="polite"></p>`)
  };
  const productDetails = card => {
    const id=card.dataset.product;
    const stored=(window.ROXRStore?.getProducts?.()||[]).find(p=>String(p.id)===String(id))||{};
    const name=stored.name||card.querySelector('.product-name')?.textContent||'ROXR piece';
    const price=Number(stored.price)||Number((card.querySelector('.product-price')?.textContent||'').replace(/[^0-9]/g,''))||0;
    const fit=stored.fit||card.querySelector('.product-meta')?.textContent||'Everyday fit';
    const rawImages=Array.isArray(stored.images)&&stored.images.length?stored.images:(stored.image?[stored.image]:[card.querySelector('.product-photo img')?.src||'']);
    const photos=rawImages.filter(Boolean).map(src=>imageUrl(src,1400)).filter(Boolean);
    if(!photos.length)photos.push(card.querySelector('.product-photo img')?.src||'');
    const colours=(Array.isArray(stored.colors)&&stored.colors.length?stored.colors:['#171715']).map(c=>safeColor(c));
    const all=window.ROXRStore?.getProducts?.()||[];
    const candidates=all.filter(p=>String(p.id)!==String(id)&&p.published!==false);
    const related=candidates.filter(p=>p.gender===stored.gender||p.tag===stored.tag).concat(candidates).filter((p,i,a)=>a.findIndex(x=>String(x.id)===String(p.id))===i).slice(0,6);
    const srcOf=p=>imageUrl(Array.isArray(p.images)&&p.images.length?p.images[0]:p.image||'',500);
    const sizeStock=s=>stored.sizes&&Object.prototype.hasOwnProperty.call(stored.sizes,s)?Number(stored.sizes[s]):Number(stored.stock)>0?Number(stored.stock):0;
    const availableSizes=['S','M','L','XL','XXL'].filter(s=>sizeStock(s)>0);
    const gallery=photos.map((src,i)=>`<button type="button" class="detail-thumb ${i===0?'active':''}" data-gallery-pick="${i}" aria-label="View product photo ${i+1}" aria-pressed="${i===0}"><img src="${esc(src)}" alt="${esc(name)} view ${i+1}" loading="lazy"></button>`).join('');
    const details=`<div class="product-page" data-product-detail="${esc(id)}">
      <div class="product-detail-layout">
        <section class="detail-gallery" aria-label="Product images">
          <div class="detail-main-photo"><img data-gallery-main src="${esc(photos[0])}" alt="${esc(name)}"/><span class="detail-drop-tag">ROXR · DROP 01</span>${photos.length>1?`<button type="button" class="detail-gallery-arrow prev" data-gallery-step="-1" aria-label="Previous photo">‹</button><button type="button" class="detail-gallery-arrow next" data-gallery-step="1" aria-label="Next photo">›</button>`:''}</div>
          ${photos.length>1?`<div class="detail-thumbs">${gallery}</div><p class="detail-gallery-hint">${photos.length} PRODUCT VIEWS · SWIPE TO EXPLORE</p>`:''}
        </section>
        <section class="detail-buy">
          <p class="eyebrow">ROXR · ${esc(stored.tag||'DROP 01')}</p><h2>${esc(name)}</h2>
          <div class="detail-price-row"><strong>₹${price.toLocaleString('en-IN')}</strong><span>Inclusive of taxes</span></div>
          <p class="detail-fit-copy">${esc(fit)}</p><div class="detail-promo"><span>ROXR EVERYDAY</span><b>Made to move. Built to wear.</b></div>
          <div class="detail-option-head"><b>COLOUR</b><span data-colour-label>${esc(colours[0])}</span></div>
          <div class="detail-colours" role="radiogroup" aria-label="Choose colour">${colours.map((c,i)=>`<button type="button" class="detail-colour ${i===0?'selected':''}" style="--swatch:${c}" data-detail-colour="${c}" role="radio" aria-checked="${i===0}" aria-label="Colour ${i+1}"><span></span></button>`).join('')}</div>
          <div class="detail-option-head size-title"><b>SELECT SIZE</b><button type="button" class="text-link" data-size-guide>SIZE GUIDE ↗</button></div>
          <div class="size-choices" role="group" aria-label="Select a size">${['S','M','L','XL','XXL'].map(s=>`<button type="button" data-detail-size="${s}" aria-pressed="false" ${sizeStock(s)<=0?'disabled aria-label="'+s+' sold out"':''}>${s}</button>`).join('')}</div>
          <div class="size-guide-panel" data-size-guide-panel hidden><b>SIZE GUIDE</b><p>For the best fit, compare your measurements with the garment label. Choose your usual size for a regular fit, or size up for a roomier feel.</p><button type="button" data-open-fit>GET A SIZE ESTIMATE ↗</button></div>
          <button class="button button-dark detail-add" data-detail-add="${esc(id)}" ${availableSizes.length?'':'disabled'}>${availableSizes.length?'ADD TO BAG <span>↗</span>':'SOLD OUT'}</button>
          <button class="text-link detail-fit" data-open-fit>NOT SURE ABOUT YOUR SIZE? FIND YOUR SIZE ↗</button>
          <div class="detail-accordions"><details open><summary>PRODUCT DETAILS</summary><p>${esc(fit)}. Designed for everyday movement. Check the garment label for confirmed fabric and wash-care details.</p></details><details><summary>DELIVERY & RETURNS</summary><p>Delivery estimates depend on your PIN code. Contact ROXR support for help with an order or size exchange.</p></details><details><summary>CARE</summary><p>Follow the care instructions on the product label to keep your ROXR piece looking its best.</p></details></div>
        </section>
      </div>
      ${related.length?`<section class="detail-related"><div class="detail-related-heading"><div><p class="eyebrow">MORE TO EXPLORE</p><h3>YOU MAY ALSO LIKE.</h3></div><span>ROXR FAVOURITES</span></div><div class="detail-related-rail">${related.map(p=>`<button class="detail-related-card" type="button" data-related-product="${esc(p.id)}"><img src="${esc(srcOf(p))}" alt="${esc(p.name)}" loading="lazy"><span><b>${esc(p.name)}</b><strong>₹${Number(p.price||0).toLocaleString('en-IN')}</strong></span><small>${esc(p.fit||p.tag||'ROXR')}</small></button>`).join('')}</div></section>`:''}
    </div>`;
    open(`product:${name.toUpperCase()}`,details);
    let selectedSize='';let selectedColour=colours[0]||'';let activeImage=0;
    let imageChangeRequest=0;const showImage=async index=>{const next=(index+photos.length)%photos.length;const request=++imageChangeRequest;const preload=new Image();preload.src=photos[next];try{if(!preload.complete)await new Promise((resolve,reject)=>{preload.onload=resolve;preload.onerror=reject});if(preload.naturalWidth===0||request!==imageChangeRequest)return;const main=content.querySelector('[data-gallery-main]');if(main)main.src=photos[next];activeImage=next;content.querySelectorAll('[data-gallery-pick]').forEach((b,i)=>{b.classList.toggle('active',i===activeImage);b.setAttribute('aria-pressed',String(i===activeImage))})}catch(error){console.warn('Product image could not load:',error)}};
    content.querySelectorAll('[data-gallery-pick]').forEach(b=>b.addEventListener('click',()=>showImage(Number(b.dataset.galleryPick))));
    content.querySelectorAll('[data-gallery-step]').forEach(b=>b.addEventListener('click',()=>showImage(activeImage+Number(b.dataset.galleryStep))));
    const mainPhoto=content.querySelector('.detail-main-photo');let touchStart=0;mainPhoto?.addEventListener('touchstart',e=>{touchStart=e.changedTouches[0].clientX},{passive:true});mainPhoto?.addEventListener('touchend',e=>{const delta=e.changedTouches[0].clientX-touchStart;if(Math.abs(delta)>45)showImage(activeImage+(delta<0?1:-1))},{passive:true});
    if(photos.length>1)productGalleryTimer=setInterval(()=>{if(!drawer.classList.contains('open')||!content.querySelector(`[data-product-detail="${CSS.escape(String(id))}"]`)){clearInterval(productGalleryTimer);return}if(document.hidden)return;showImage(activeImage+1)},3000);
    content.querySelectorAll('[data-detail-size]').forEach(b=>b.addEventListener('click',()=>{selectedSize=b.dataset.detailSize;content.querySelectorAll('[data-detail-size]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-pressed',String(x===b))})}));
    content.querySelectorAll('[data-detail-colour]').forEach(b=>b.addEventListener('click',()=>{selectedColour=b.dataset.detailColour;content.querySelectorAll('[data-detail-colour]').forEach(x=>{x.classList.toggle('selected',x===b);x.setAttribute('aria-checked',String(x===b))});const label=content.querySelector('[data-colour-label]');if(label)label.textContent=selectedColour}));
    content.querySelector('[data-size-guide]')?.addEventListener('click',()=>{const panel=content.querySelector('[data-size-guide-panel]');panel.hidden=!panel.hidden});
    content.querySelector('[data-detail-add]')?.addEventListener('click',()=>{if(!selectedSize){note('Choose a size first.');content.querySelector('.size-title')?.scrollIntoView({behavior:'smooth',block:'center'});return}if(window.ROXRStore?.addToCart(id,selectedSize,selectedColour))overlay.click();else note('Could not add this item. Please refresh the collection and try again.')});
    content.querySelectorAll('[data-related-product]').forEach(b=>b.addEventListener('click',()=>{productDetails({dataset:{product:b.dataset.relatedProduct},querySelector:()=>null});content.scrollTop=0}));
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-account-logout]')) { authClient().then(client=>client.auth.signOut()).then(()=>startPage.account()).catch(error=>note(error.message)); return; }
    const link=e.target.closest('[data-feature]'); if(link){e.preventDefault();const page=link.dataset.feature;(startPage[page]||startPage.faq)();return}
    if(e.target.closest('.support-bubble')){open('HOW CAN WE HELP?',`<p class="service-lede">Pick a quick option. The support provider is not connected yet.</p><div class="support-menu"><button data-feature="track">📦 TRACK MY ORDER</button><button data-feature="returns">🔄 SIZE EXCHANGE OR RETURN</button><button data-feature="size">📏 HELP ME FIND MY SIZE</button><button data-feature="faq">💸 COD, PAYMENTS & FAQ</button><button data-contact="whatsapp">TALK TO THE ROXR TEAM</button></div><p class="service-footnote">Automatic WhatsApp replies and abandoned-cart messages require a verified business number, customer opt-in and a WhatsApp Business provider. They are not active in this preview.</p>`);return}
    if(e.target.closest('[data-open-fit]')){document.querySelector('#overlay').click();document.querySelector('.fit-open')?.click();return}
    const card=e.target.closest('.product-card'); if(card&&!e.target.closest('button')){document.dispatchEvent(new CustomEvent('roxr:product-viewed',{detail:{productId:card.dataset.product}}));productDetails(card);return}
    if(e.target.closest('[data-contact="whatsapp"]')){if(!SUPPORT_WHATSAPP){note('Add ROXR’s verified WhatsApp number before launch.');return}window.open(`https://wa.me/${SUPPORT_WHATSAPP}`,'_blank','noopener');}
  });
  document.addEventListener('roxr:checkout',()=>startPage.checkout());
  content.addEventListener('submit',async e=>{
    const accountForm=e.target.closest('[data-account-form]');
    if(accountForm) {
      e.preventDefault(); const result=content.querySelector('#account-result'); const values=new FormData(accountForm);
      const action=e.submitter?.value || 'signin'; const buttons=accountForm.querySelectorAll('button'); buttons.forEach(b=>b.disabled=true);
      try { const client=await authClient(); const credentials={email:String(values.get('email')).trim(),password:String(values.get('password'))};
        const {data,error}=action==='signup' ? await client.auth.signUp({ ...credentials, options:{emailRedirectTo:location.origin+'/'} }) : await client.auth.signInWithPassword(credentials);
        if(error) throw error; accountForm.elements.password.value='';
        if(data.session) await startPage.account(); else result.textContent='If registration is available, check your email for a confirmation link.';
      } catch(error) { result.textContent=error.message || 'Unable to sign in.'; } finally { buttons.forEach(b=>b.disabled=false); }
      return;
    }
    const form=e.target.closest('[data-service-form]'); if(!form)return;e.preventDefault();const data=Object.fromEntries(new FormData(form));const result=content.querySelector('#service-result');
    if(form.dataset.serviceForm==='track'){result.innerHTML=`<div class="notice-box"><b>Live tracking is not connected.</b><br>Order ${esc(data.order)} was not looked up. Connect Shiprocket/GoKwik or your order platform to show real parcel events.</div>`;return}
    if(form.dataset.serviceForm==='returns'){try{const db=await authClient();const user=await db.auth.getUser();if(!user.data.user)throw Error('Please sign in to your ROXR account before submitting a request.');const {error}=await db.from('support_requests').insert({order_reference:data.order,reason:data.reason,notes:data.notes||''});if(error)throw error;form.reset();result.textContent='Your request was sent to ROXR.'}catch(error){result.textContent=error.message || 'Could not submit your request.'}return}
    if(form.dataset.serviceForm==='checkout'){result.innerHTML='<div class="notice-box"><b>Demo only — no order was placed and no payment was taken.</b><br>Connect checkout, taxes, stock and fulfilment before launch.</div>';return}
  });
  document.querySelectorAll('.product-card').forEach(card=>card.addEventListener('keydown',e=>{if(e.key==='Enter')productDetails(card)}));
})();
