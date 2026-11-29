import { authClient } from '../lib/auth.js';
import { escapeHtml } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { contentFields, defaultSettings, formatPairs, parsePairs } from '../lib/settings.js';

(() => {
  let products = [];
  const settings={...defaultSettings};
  const productImages=p=>Array.isArray(p?.images)&&p.images.length?p.images.filter(Boolean):p?.image?[p.image]:[];
  const SIZES=['S','M','L','XL','XXL'];
  const slugFor=(name,id)=>`${String(name||'product').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'product'}-${id}`;
  const fromRow=(row,variants=[])=>({id:row.id,name:row.name,price:Number(row.price_paise)/100,tag:row.tag||'',gender:row.gender||'Unisex',fit:row.fit||'',colors:row.colors||[],images:row.images||[],image:(row.images||[])[0]||'',badge:row.badge||'',description:row.description||'',slug:row.slug||'',stock:Number(row.stock)||0,published:row.published,sizes:Object.fromEntries(variants.filter(v=>String(v.product_id)===String(row.id)).map(v=>[v.size,Number(v.stock)])),reserved:Object.fromEntries(variants.filter(v=>String(v.product_id)===String(row.id)).map(v=>[v.size,Number(v.reserved)]))});
  const $=s=>document.querySelector(s);let toastTimer;
  const contentLabels={heroTop:'Hero heading, first line',heroEm:'Hero heading, second line',heroSub:'Hero subtitle',announcement:'Announcement bar',dropNote:'Promo / collection note',heroOffer:'Hero offer',heroCashback:'Hero cashback line (leave blank to hide)',heroVoucher:'Hero voucher text',couponCode:'Checkout coupon code',supportWhatsapp:'Support WhatsApp number (with country code)',supportEmail:'Support email',faq:'Frequently asked questions',policies:'Policies'};
  function renderContentFields(){
    const host=$('#content-fields');if(!host)return;
    host.innerHTML=contentFields.map(key=>{
      const label=contentLabels[key]||key;
      if(key==='faq'||key==='policies')return `<label>${label}<textarea name="${key}" rows="6">${escapeHtml(formatPairs(settings[key]))}</textarea><small>One "Question | Answer" per line.</small></label>`;
      return `<label>${label}<input name="${key}" maxlength="${key==='supportWhatsapp'||key==='supportEmail'?120:160}" value="${escapeHtml(settings[key]||'')}"/></label>`;
    }).join('');
  }
  function notify(message){const el=$('#admin-toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
  let sharedCatalog = false;
  let requests=[];
  let orders=[];
  async function loadCatalog(){
    try { const db=await authClient(); const {data,error}=await db.from('products').select('id,name,price_paise,stock,gender,tag,fit,colors,images,badge,description,slug,published,updated_at').order('updated_at',{ascending:false}); if(error)throw error;
      const {data:variantRows,error:variantError}=await db.from('product_variants').select('product_id,size,stock,reserved'); if(variantError)throw variantError;
      products=data.map(row=>fromRow(row,variantRows)); sharedCatalog=true; render();
      const saved=await db.from('store_settings').select('data').eq('id','storefront').maybeSingle(); if(saved.error)throw saved.error; if(saved.data)Object.assign(settings,saved.data.data);
      const support=await db.from('support_requests').select('*').order('created_at',{ascending:false}); if(support.error)throw support.error; requests=support.data; render();
      const sales=await db.from('orders').select('*').order('created_at',{ascending:false}); if(sales.error)throw sales.error; orders=sales.data; render();
    } catch(error){sharedCatalog=false; notify('Could not load shared catalog: '+error.message);}
  }
  window.addEventListener('roxr:admin-authenticated',loadCatalog);
  async function saveProduct(product){
    if(!sharedCatalog){notify('Shared catalog is not connected.');return false}
    try {
      const db=await authClient();
      const id=String(product.id);
      const pricePaise=Math.round(Number(product.price)*100);
      if(!Number.isFinite(pricePaise)||pricePaise<0)throw new Error('Enter a valid price.');
      const {error}=await db.from('products').upsert({id,name:String(product.name||'').trim(),price_paise:pricePaise,tag:String(product.tag||'').toUpperCase(),gender:product.gender||'Unisex',fit:String(product.fit||''),colors:product.colors||[],images:productImages(product),badge:product.badge||'',description:product.description||'',slug:product.slug||slugFor(product.name,id),published:product.published!==false},{onConflict:'id'});
      if(error)throw error;
      const {error:variantError}=await db.from('product_variants').upsert(SIZES.map(size=>({product_id:id,size,stock:Math.max(0,Math.floor(Number(product.sizes?.[size]||0)))})),{onConflict:'product_id,size'});
      if(variantError)throw variantError;
      await loadCatalog();return true;
    }catch(error){notify('Could not save product: '+error.message);return false}
  }
  async function deleteProduct(id){
    if(!sharedCatalog){notify('Shared catalog is not connected.');return false}
    try {const db=await authClient();const {error}=await db.from('products').delete().eq('id',String(id));if(error)throw error;await loadCatalog();return true}catch(error){notify('Could not delete product: '+error.message);return false}
  }
  function filtered(){const q=$('#product-search')?.value.trim().toLowerCase()||'',filter=$('#stock-filter')?.value||'all';return products.filter(p=>{const match=`${p.name} ${p.tag} ${p.fit}`.toLowerCase().includes(q);return match&&(filter==='all'||(filter==='low'&&Number(p.stock)<=5)||(filter==='hidden'&&p.published===false))})}
  function productRows(){return filtered().map(p=>{const status=p.published===false?'<span class="status hidden-status">HIDDEN</span>':Number(p.stock)<=5?'<span class="status low">LOW STOCK</span>':'<span class="status">PUBLISHED</span>';return `<tr><td><div class="product-cell"><img src="${escapeHtml(imageUrl(p.image))}" alt=""><div><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.tag)} · ${escapeHtml(p.fit)}</small></div></div></td><td>₹${Number(p.price).toLocaleString('en-IN')}</td><td>${Number(p.stock)||0}</td><td>${status}</td><td class="row-actions"><button data-stock="${escapeHtml(p.id)}" data-step="-1" aria-label="Reduce stock">−</button><button data-stock="${escapeHtml(p.id)}" data-step="1" aria-label="Increase stock">＋</button><button data-edit="${escapeHtml(p.id)}">EDIT</button></td></tr>`}).join('')||'<tr><td colspan="5">No products match this filter.</td></tr>'}
  function mobileRows(){return filtered().map(p=>`<article class="mobile-product"><img src="${escapeHtml(imageUrl(p.image))}" alt=""><div><b>${escapeHtml(p.name)}</b><small>₹${Number(p.price).toLocaleString('en-IN')} · ${Number(p.stock)||0} in stock</small><br>${p.published===false?'<span class="status hidden-status">HIDDEN</span>':Number(p.stock)<=5?'<span class="status low">LOW STOCK</span>':'<span class="status">PUBLISHED</span>'}</div><div class="row-actions"><button data-stock="${escapeHtml(p.id)}" data-step="-1">−</button><button data-stock="${escapeHtml(p.id)}" data-step="1">＋</button><button data-edit="${escapeHtml(p.id)}">EDIT</button></div></article>`).join('')||'<p class="page-footnote">No matching products.</p>'}
  function render(){
    $('#products-table').innerHTML=productRows();$('#mobile-products').innerHTML=mobileRows();
    const published=products.filter(p=>p.published!==false),low=products.filter(p=>p.published!==false&&Number(p.stock)<=5);
    $('#stat-products').textContent=published.length;$('#stat-low').textContent=low.length;$('#stat-orders').textContent=orders.length;
    $('#low-stock-list').innerHTML=low.length?low.map(p=>`<div class="compact-row"><b>${escapeHtml(p.name)}</b><span class="stock-warning">${Number(p.stock)} left</span><button class="text-button" data-edit="${escapeHtml(p.id)}">EDIT</button></div>`).join(''):'<p class="page-footnote">All published products have more than 5 pieces in stock.</p>';
    $('#stat-support').textContent=requests.filter(r=>r.status==='open').length;
    $('#orders-list').innerHTML=orders.length?orders.map(o=>`<article class="support-card"><div><h3>Order ${escapeHtml(o.reference||o.id)}</h3><p>${escapeHtml(o.customer_name)} · ${escapeHtml(o.email)} · ${escapeHtml(o.phone)}</p><p>₹${(Number(o.total_paise)/100).toLocaleString('en-IN')} · Payment: ${escapeHtml(o.payment_status)} · ${escapeHtml(new Date(o.created_at).toLocaleString())}</p><p>${escapeHtml(JSON.stringify(o.delivery_address))}</p><p>${escapeHtml(JSON.stringify(o.items))}</p></div><label>Fulfilment <select data-order-status="${escapeHtml(o.id)}">${['pending','confirmed','shipped','delivered','cancelled'].map(status=>`<option value="${status}" ${o.status===status?'selected':''}>${status}</option>`).join('')}</select></label></article>`).join(''):'<div class="empty-state"><h3>No orders yet</h3><p>Orders appear here as soon as customers check out.</p></div>';
    $('#support-list').innerHTML=requests.length?requests.map(d=>`<article class="support-card"><div><h3>${escapeHtml(d.reason)}</h3><p>Order ${escapeHtml(d.order_reference)} · ${escapeHtml(d.notes||'No notes')}</p><small>${escapeHtml(d.status)} · ${escapeHtml(new Date(d.created_at).toLocaleString())}</small></div><button data-close-support="${escapeHtml(d.id)}" ${d.status==='closed'?'disabled':''}>${d.status==='closed'?'CLOSED':'CLOSE REQUEST'}</button></article>`).join(''):'<div class="empty-state"><h3>No support requests</h3></div>';
    const form=$('#content-form');for(const key of contentFields){const el=form.elements[key];if(el)el.value=(key==='faq'||key==='policies')?formatPairs(settings[key]):(settings[key]||'')}
  }
  function showPage(name){document.querySelectorAll('.admin-page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name));const names={overview:'Overview',products:'Products & stock',orders:'Orders',content:'Storefront content',support:'Support requests'};$('#page-title').textContent=names[name]||'Overview';if(name==='overview')render()}
  function openEditor(product){const form=$('#product-form');form.reset();form.elements.id.value=product?.id||'';form.elements.name.value=product?.name||'';form.elements.price.value=product?.price??'';SIZES.forEach(size=>form.elements[`stock-${size}`].value=product?.sizes?.[size]??0);form.elements.tag.value=product?.tag||'';form.elements.gender.value=product?.gender||'Men';form.elements.fit.value=product?.fit||'';form.elements.images.value=productImages(product).join('\n');form.elements.colors.value=(product?.colors||[]).join(',');form.elements.published.checked=product?.published!==false;$('#product-dialog-title').textContent=product?'Edit product':'Add product';$('#delete-product').hidden=!product;$('#product-dialog').showModal()}
  $('#product-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,old=products.find(p=>String(p.id)===String(f.elements.id.value));const images=f.elements.images.value.split(/[\n,]+/).map(value=>value.trim()).filter(Boolean);if(!images.length||images.some(image=>!image.startsWith('https://')&&!/^photo-[a-zA-Z0-9-]+$/.test(image)&&!/^storage:product-images\/[A-Za-z0-9._-]+$/.test(image))){notify('Add one or more HTTPS URLs, Unsplash photo IDs or storage:product-images/<file> paths, one per line.');return}const price=Number(f.elements.price.value);if(!Number.isFinite(price)||price<0){notify('Enter a valid price.');return}const sizes=Object.fromEntries(SIZES.map(size=>[size,Math.max(0,Math.floor(Number(f.elements[`stock-${size}`].value)||0))]));const colors=f.elements.colors.value.split(',').map(x=>x.trim()).filter(x=>/^#[0-9a-fA-F]{6}$/.test(x));const item={...(old||{}),id:old?.id||Date.now(),name:f.elements.name.value.trim(),price,tag:f.elements.tag.value.trim().toUpperCase(),gender:f.elements.gender.value,fit:f.elements.fit.value.trim(),images,image:images[0],colors,sizes,published:f.elements.published.checked,badge:old?.badge||''};if(!await saveProduct(item))return;$('#product-dialog').close();notify('Product saved to the shared catalog.')});
  $('#delete-product').addEventListener('click',async ()=>{const id=$('#product-form').elements.id.value;if(!id)return;if(!confirm('Delete this product from the shared catalog?'))return;if(!await deleteProduct(id))return;$('#product-dialog').close();notify('Product deleted from the shared catalog.')});
  document.addEventListener('click',async e=>{
    const nav=e.target.closest('[data-page]');if(nav){showPage(nav.dataset.page);return}
    const go=e.target.closest('[data-goto]');if(go){showPage(go.dataset.goto);return}
    if(e.target.closest('#add-product')){openEditor();return}
    const edit=e.target.closest('[data-edit]');if(edit){const p=products.find(x=>String(x.id)===String(edit.dataset.edit));if(p)openEditor(p);return}
    const stock=e.target.closest('[data-stock]');if(stock){const p=products.find(x=>String(x.id)===String(stock.dataset.stock));if(p){const target=Math.max(0,Number(p.stock||0)+Number(stock.dataset.step));const current=SIZES.reduce((sum,size)=>sum+Number(p.sizes?.[size]||0),0)||Number(p.stock)||0;const delta=target-current;if(delta){const sizes={...(p.sizes||{})};SIZES.forEach((size,i)=>{const share=Math.floor(Math.abs(delta)/SIZES.length)+(i<Math.abs(delta)%SIZES.length?1:0);sizes[size]=Math.max(Number(p.reserved?.[size]||0),Math.max(0,Number(sizes[size]||0)+Math.sign(delta)*share))});await saveProduct({...p,sizes})}}return}
    const close=e.target.closest('[data-close-support]');if(close){try{const db=await authClient();const {error}=await db.from('support_requests').update({status:'closed'}).eq('id',close.dataset.closeSupport);if(error)throw error;await loadCatalog();notify('Request closed.')}catch(error){notify(error.message)}return}
  });
  $('#product-search').addEventListener('input',()=>{$('#products-table').innerHTML=productRows();$('#mobile-products').innerHTML=mobileRows()});$('#stock-filter').addEventListener('change',()=>{$('#products-table').innerHTML=productRows();$('#mobile-products').innerHTML=mobileRows()});
  $('#orders-list').addEventListener('change',async e=>{const select=e.target.closest('[data-order-status]');if(!select)return;select.disabled=true;try{const db=await authClient();const {error}=await db.from('orders').update({status:select.value}).eq('id',select.dataset.orderStatus);if(error)throw error;await loadCatalog();notify('Order status updated.')}catch(error){notify(error.message);render()}finally{select.disabled=false}});
  $('#content-form').addEventListener('submit',async e=>{e.preventDefault();if(!sharedCatalog){notify('Store is not connected.');return}const button=e.target.querySelector('button[type="submit"]'),status=$('#content-saved');button.disabled=true;status.textContent='Saving…';const data={};for(const key of contentFields){const raw=e.target.elements[key]?.value||'';data[key]=(key==='faq'||key==='policies')?parsePairs(raw,defaultSettings[key]):String(raw).trim()}try{const db=await authClient();const {error}=await db.from('store_settings').upsert({id:'storefront',data});if(error)throw error;Object.assign(settings,data);status.textContent='Saved to the storefront.';notify('Storefront content saved.')}catch(error){status.textContent=error.message;notify(error.message)}finally{button.disabled=false}});
  $('#export-products').addEventListener('click',()=>{const safe=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`};const lines=[['Name','Tag','Audience','Price INR','Stock','Published','Image URLs'].map(safe).join(','),...products.map(p=>[p.name,p.tag,p.gender,p.price,p.stock,p.published?'Yes':'No',productImages(p).map(image=>imageUrl(image)).join(' | ')].map(safe).join(','))];const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='roxr-product-catalog.csv';a.hidden=true;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Catalog download started.')});
  renderContentFields();render();
})();
