import teeFront from '../assets/products/roxr-black-tee-front.png';
import teeBack from '../assets/products/roxr-black-tee-back.png';
import teeDetail from '../assets/products/roxr-black-tee-detail.png';
import { authClient } from '../lib/auth.js';

(() => {
  const starter = [
    {id:1,name:'Classic Round Neck Tee',price:599,tag:'CORE TEE',gender:'Men',fit:'Regular fit · 220 GSM',image:'photo-1521572163474-6864f9cf17ab',colors:['#f4f0e9','#171715','#747b74'],badge:'BESTSELLER',stock:20,published:true},
    {id:2,name:'Oversized ROXR Tee',price:799,tag:'OVERSIZED',gender:'Men',fit:'Relaxed fit · Drop shoulder',image:'photo-1523398002811-999ca8dec234',colors:['#151514','#e2ded3','#35433f'],badge:'NEW DROP',stock:20,published:true},
    {id:3,name:'French Terry Hoodie',price:1099,tag:'FRENCH TERRY',gender:'Men',fit:'Heavyweight · Brushed inside',image:'photo-1556821840-3a63f95609a7',colors:['#35433f','#171715','#9c978a'],badge:'LIMITED',stock:20,published:true},
    {id:4,name:'Ribbed Crop Tee',price:799,tag:'WOMEN',gender:'Women',fit:'Soft stretch · Cropped',image:'photo-1503342217505-b0a15ec3261c',colors:['#171715','#eee9dd','#843c35'],badge:'JUST IN',stock:20,published:true},
    {id:5,name:'Everyday Polo',price:999,tag:'POLO',gender:'Men',fit:'Structured collar · Regular fit',image:'photo-1625910513413-5fc45e1a40b5',colors:['#171715','#f1ede4','#243c37'],badge:'',stock:20,published:true},
    {id:6,name:'Graphic Back Tee',price:899,tag:'CORE TEE',gender:'Unisex',fit:'Relaxed fit · Screen print',image:'photo-1529139574466-a303027c1d8b',colors:['#f1eee6','#171715'],badge:'ROXR ORIGINAL',stock:20,published:true},
    {id:7,name:'Boxy Heavy Tee',price:899,tag:'OVERSIZED',gender:'Women',fit:'Boxy fit · 260 GSM',image:'photo-1529139574466-a303027c1d8b',colors:['#555b50','#171715','#ede9e0'],badge:'',stock:20,published:true},
    {id:8,name:'Essential Polo Tee',price:999,tag:'POLO',gender:'Unisex',fit:'Easy fit · Soft cotton',image:'photo-1625910513413-5fc45e1a40b5',colors:['#171715','#e9e4d8'],badge:'',stock:20,published:true}
  ];
  const read=(key,fallback)=>{try{const value=JSON.parse(localStorage.getItem(key));return value??fallback}catch{return fallback}};
  let products=read('roxr-products',null);if(!Array.isArray(products)||!products.length)products=starter;
  const settings={heroTop:'OWN YOUR',heroEm:'CHAOS.',heroSub:'Built for those who don’t follow the crowd.',announcement:'NEW DROP · FIND YOUR FIT',dropNote:'Fresh styles. Same attitude.',...read('roxr-store-settings',{})};
  const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const productImages=p=>Array.isArray(p?.images)&&p.images.length?p.images.filter(Boolean):p?.image?[p.image]:[];
  const imageUrl=id=>{const value=String(id||'');const safeId=value==='photo-1625910513413-5fc45e1a40b5'?'photo-1521572163474-6864f9cf17ab':value;return /^(https?:|\/|data:|blob:)/i.test(safeId)?safeId:`https://images.unsplash.com/${safeId}?auto=format&fit=crop&w=120&q=80`};
  const demoProduct=products.find(p=>String(p.id)==='1');
  if(demoProduct&&productImages(demoProduct).length<2){demoProduct.image=teeFront;demoProduct.images=[teeFront,teeBack,teeDetail];try{localStorage.setItem('roxr-products',JSON.stringify(products))}catch{}}
  const $=s=>document.querySelector(s);let toastTimer;
  function notify(message){const el=$('#admin-toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600)}
  let sharedCatalog = false;
  let requests=[];
  let orders=[];
  async function loadCatalog(){
    try { const db=await authClient(); const {data,error}=await db.from('products').select('id,data,published').order('updated_at',{ascending:false}); if(error)throw error;
      products=data.map(row=>({...row.data,id:row.id,published:row.published})); sharedCatalog=true; render();
      const saved=await db.from('store_settings').select('data').eq('id','storefront').maybeSingle(); if(saved.error)throw saved.error; if(saved.data)Object.assign(settings,saved.data.data);
      const support=await db.from('support_requests').select('*').order('created_at',{ascending:false}); if(support.error)throw support.error; requests=support.data; render();
      const sales=await db.from('orders').select('*').order('created_at',{ascending:false}); if(sales.error)throw sales.error; orders=sales.data; render();
      document.querySelector('.demo-warning span').textContent='Catalog, content and support are connected. Orders and payments are not connected.';
    } catch(error){sharedCatalog=false; notify('Could not load shared catalog: '+error.message);}
  }
  window.addEventListener('roxr:admin-authenticated',loadCatalog);
  async function saveProduct(product){
    if(!sharedCatalog){notify('Shared catalog is not connected.');return false}
    try {const db=await authClient();const {error}=await db.from('products').upsert({id:String(product.id),data:{...product,id:String(product.id)},published:product.published!==false,updated_at:new Date().toISOString()});if(error)throw error;await loadCatalog();return true}catch(error){notify('Could not save product: '+error.message);return false}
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
    $('#stat-products').textContent=published.length;$('#stat-low').textContent=low.length;
    $('#low-stock-list').innerHTML=low.length?low.map(p=>`<div class="compact-row"><b>${escapeHtml(p.name)}</b><span class="stock-warning">${Number(p.stock)} left</span><button class="text-button" data-edit="${escapeHtml(p.id)}">EDIT</button></div>`).join(''):'<p class="page-footnote">All published products have more than 5 pieces in stock.</p>';
    $('#stat-support').textContent=requests.filter(r=>r.status==='open').length;
    $('#orders-list').innerHTML=orders.length?orders.map(o=>`<article class="support-card"><div><h3>Order ${escapeHtml(o.id)}</h3><p>${escapeHtml(o.customer_name)} · ${escapeHtml(o.email)} · ${escapeHtml(o.phone)}</p><p>₹${(Number(o.total_paise)/100).toLocaleString('en-IN')} · Payment: ${escapeHtml(o.payment_status)} · ${escapeHtml(new Date(o.created_at).toLocaleString())}</p><p>${escapeHtml(JSON.stringify(o.delivery_address))}</p><p>${escapeHtml(JSON.stringify(o.items))}</p></div><label>Fulfilment <select data-order-status="${escapeHtml(o.id)}">${['pending','confirmed','shipped','delivered','cancelled'].map(status=>`<option value="${status}" ${o.status===status?'selected':''}>${status}</option>`).join('')}</select></label></article>`).join(''):'<div class="empty-state"><h3>No orders yet</h3><p>Checkout must be connected before customers can place orders.</p></div>';
    $('#support-list').innerHTML=requests.length?requests.map(d=>`<article class="support-card"><div><h3>${escapeHtml(d.reason)}</h3><p>Order ${escapeHtml(d.order_reference)} · ${escapeHtml(d.notes||'No notes')}</p><small>${escapeHtml(d.status)} · ${escapeHtml(new Date(d.created_at).toLocaleString())}</small></div><button data-close-support="${escapeHtml(d.id)}" ${d.status==='closed'?'disabled':''}>${d.status==='closed'?'CLOSED':'CLOSE REQUEST'}</button></article>`).join(''):'<div class="empty-state"><h3>No support requests</h3></div>';
    const form=$('#content-form');for(const key of ['heroTop','heroEm','heroSub','announcement','dropNote'])form.elements[key].value=settings[key]||'';
  }
  function showPage(name){document.querySelectorAll('.admin-page').forEach(p=>p.classList.toggle('active',p.id===`page-${name}`));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===name));const names={overview:'Overview',products:'Products & stock',orders:'Orders',content:'Storefront content',support:'Support requests'};$('#page-title').textContent=names[name]||'Overview';if(name==='overview')render()}
  function openEditor(product){const form=$('#product-form');form.reset();form.elements.id.value=product?.id||'';form.elements.name.value=product?.name||'';form.elements.price.value=product?.price??'';form.elements.stock.value=product?.stock??0;form.elements.tag.value=product?.tag||'';form.elements.gender.value=product?.gender||'Men';form.elements.fit.value=product?.fit||'';form.elements.images.value=productImages(product).join('\n');form.elements.colors.value=(product?.colors||[]).join(',');form.elements.published.checked=product?.published!==false;$('#product-dialog-title').textContent=product?'Edit product':'Add product';$('#delete-product').hidden=!product;$('#product-dialog').showModal()}
  $('#product-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,old=products.find(p=>String(p.id)===String(f.elements.id.value));const images=f.elements.images.value.split(/[\n,]+/).map(value=>value.trim()).filter(Boolean);if(!images.length||images.some(image=>!image.startsWith('https://')&&!/^photo-[a-zA-Z0-9-]+$/.test(image))){notify('Add one or more HTTPS image URLs or Unsplash photo IDs, one per line.');return}const colors=f.elements.colors.value.split(',').map(x=>x.trim()).filter(x=>/^#[0-9a-fA-F]{6}$/.test(x));const item={...(old||{}),id:old?.id||Date.now(),name:f.elements.name.value.trim(),price:Number(f.elements.price.value),stock:Number(f.elements.stock.value),tag:f.elements.tag.value.trim().toUpperCase(),gender:f.elements.gender.value,fit:f.elements.fit.value.trim(),image:images[0],images,colors,published:f.elements.published.checked,badge:old?.badge||''};if(!await saveProduct(item))return;$('#product-dialog').close();notify('Product saved to the shared catalog.')});
  $('#delete-product').addEventListener('click',async ()=>{const id=$('#product-form').elements.id.value;if(!id)return;if(!confirm('Delete this product from the shared catalog?'))return;if(!await deleteProduct(id))return;$('#product-dialog').close();notify('Product deleted from the shared catalog.')});
  document.addEventListener('click',async e=>{
    const nav=e.target.closest('[data-page]');if(nav){showPage(nav.dataset.page);return}
    const go=e.target.closest('[data-goto]');if(go){showPage(go.dataset.goto);return}
    if(e.target.closest('#add-product')){openEditor();return}
    const edit=e.target.closest('[data-edit]');if(edit){const p=products.find(x=>String(x.id)===String(edit.dataset.edit));if(p)openEditor(p);return}
    const stock=e.target.closest('[data-stock]');if(stock){const p=products.find(x=>String(x.id)===String(stock.dataset.stock));if(p){await saveProduct({...p,stock:Math.max(0,Number(p.stock||0)+Number(stock.dataset.step))})}return}
    const close=e.target.closest('[data-close-support]');if(close){try{const db=await authClient();const {error}=await db.from('support_requests').update({status:'closed'}).eq('id',close.dataset.closeSupport);if(error)throw error;await loadCatalog();notify('Request closed.')}catch(error){notify(error.message)}return}
  });
  $('#product-search').addEventListener('input',()=>{$('#products-table').innerHTML=productRows();$('#mobile-products').innerHTML=mobileRows()});$('#stock-filter').addEventListener('change',()=>{$('#products-table').innerHTML=productRows();$('#mobile-products').innerHTML=mobileRows()});
  $('#orders-list').addEventListener('change',async e=>{const select=e.target.closest('[data-order-status]');if(!select)return;select.disabled=true;try{const db=await authClient();const {error}=await db.from('orders').update({status:select.value}).eq('id',select.dataset.orderStatus);if(error)throw error;await loadCatalog();notify('Order status updated.')}catch(error){notify(error.message);render()}finally{select.disabled=false}});
  $('#content-form').addEventListener('submit',async e=>{e.preventDefault();if(!sharedCatalog){notify('Store is not connected.');return}const data=Object.fromEntries(['heroTop','heroEm','heroSub','announcement','dropNote'].map(key=>[key,e.target.elements[key].value.trim()]));try{const db=await authClient();const {error}=await db.from('store_settings').upsert({id:'storefront',data});if(error)throw error;Object.assign(settings,data);$('#content-saved').textContent='Saved to the storefront.';notify('Storefront content saved.')}catch(error){notify(error.message)}});
  $('#export-products').addEventListener('click',()=>{const safe=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return `"${s.replace(/"/g,'""')}"`};const lines=[['Name','Tag','Audience','Price INR','Stock','Published','Image URLs'].map(safe).join(','),...products.map(p=>[p.name,p.tag,p.gender,p.price,p.stock,p.published?'Yes':'No',productImages(p).map(image=>imageUrl(image)).join(' | ')].map(safe).join(','))];const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='roxr-product-catalog.csv';a.hidden=true;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Catalog download started.')});
  render();
})();
