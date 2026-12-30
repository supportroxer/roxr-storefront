import { escapeHtml, safeColor } from '../lib/sanitize.js';
import { imageUrl } from '../lib/images.js';
import { resolvePictureMarkup } from '../lib/picture.js';
import { defaultSettings } from '../lib/settings.js';
import { COLLECTIONS, slugForFilter, slugForGenderCategory } from '../lib/collections.js';
// Local optimized asset keys (see src/lib/picture.js and IMAGE_GUIDE.md).
const authClient = () => import('../lib/auth.js').then(module => module.authClient());
// Public catalogue reads go straight to the REST endpoint so the 60 KB Supabase
// auth client is only downloaded when an account action needs it.
const storeUrl = import.meta.env.VITE_SUPABASE_URL;
const storeKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const restRows = async path => {
  const response = await fetch(`${storeUrl}/rest/v1/${path}`, {
    headers: { apikey: storeKey, Authorization: `Bearer ${storeKey}`, Accept: 'application/json' }
  });
  if (!response.ok) throw new Error(`Catalogue request failed (${response.status})`);
  return response.json();
};
const heroCampaign = 'campaign/roxr-hero-streetwear';
const mensStreetwearHero = 'categories/mens-streetwear-hero';
const womensTopsHero = 'categories/womens-tops-hero';
const checkVestCategory = 'categories/shop-all-check-vest';
const ruffleBlouseCategory = 'categories/best-seller-ruffle-blouse';
const polkaHalterCategory = 'categories/stylish-polka-halter';
const yellowTieCategory = 'categories/yellow-tie-blouse';
const seedMenGraphic = 'categories/men-graphic-tee';
const seedMenHoodie = 'categories/men-black-hoodie';
const seedMenStreet = 'categories/men-street-fit';
const seedMenCore = 'categories/men-core-tee';
const seedMenUrban = 'categories/men-urban-tee';
const seedMenGreenHoodie = 'categories/men-green-hoodie';
const seedMenPolo = 'categories/men-polo';
const seedMenFleece = 'categories/men-hoodie';
const seedMenCargo = 'categories/men-cargo-joggers-ai';
const seedWomenYellow = 'categories/women-yellow-tie';
const seedWomenRuffle = 'categories/women-ruffle-blouse';
const seedWomenVest = 'categories/women-check-vest';
const seedWomenHalter = 'categories/women-polka-halter';
const seedWomenClassic = 'categories/women-classic-tee';
const seedWomenCrop = 'categories/women-crop-top';
const seedWomenOversized = 'categories/women-oversized-tee';
const seedWomenGold = 'categories/women-hero-ai';

const starterProducts = [
  {id:1,name:'Classic Round Neck Tee',price:599,tag:'CORE TEE',gender:'Men',fit:'Regular fit · 220 GSM',image:seedMenCore,colors:['#f4f0e9','#171715','#747b74'],badge:'BESTSELLER'},
  {id:2,name:'Oversized ROXR Tee',price:799,tag:'OVERSIZED',gender:'Men',fit:'Relaxed fit · Drop shoulder',image:seedMenUrban,colors:['#151514','#e2ded3','#35433f'],badge:'NEW DROP'},
  {id:3,name:'French Terry Hoodie',price:1099,tag:'FRENCH TERRY',gender:'Men',fit:'Heavyweight · Brushed inside',image:seedMenHoodie,colors:['#35433f','#171715','#9c978a'],badge:'LIMITED'},
  {id:4,name:'Ribbed Crop Tee',price:799,tag:'WOMEN',gender:'Women',fit:'Soft stretch · Cropped',image:seedWomenCrop,colors:['#171715','#eee9dd','#843c35'],badge:'JUST IN'},
  {id:5,name:'Everyday Polo',price:999,tag:'POLO',gender:'Men',fit:'Structured collar · Regular fit',image:seedMenPolo,colors:['#171715','#f1ede4','#243c37'],badge:''},
  {id:6,name:'Graphic Back Tee',price:899,tag:'CORE TEE',gender:'Unisex',fit:'Relaxed fit · Screen print',image:'photo-1529139574466-a303027c1d8b',colors:['#f1eee6','#171715'],badge:'ROXR ORIGINAL'},
  {id:7,name:'Boxy Heavy Tee',price:899,tag:'OVERSIZED',gender:'Women',fit:'Boxy fit · 260 GSM',image:seedWomenOversized,colors:['#555b50','#171715','#ede9e0'],badge:''},
  {id:8,name:'Essential Polo Tee',price:999,tag:'POLO',gender:'Unisex',fit:'Easy fit · Soft cotton',image:'photo-1625910513413-5fc45e1a40b5',colors:['#171715','#e9e4d8'],badge:''}
];
const menSeedRows = [
  ['Chaos Graphic Tee',1299,'GRAPHIC TEE','Heavyweight · 240 GSM',seedMenGraphic],
  ['Loft Fleece Hoodie',1499,'HOODIE','Warm fleece · Relaxed fit',seedMenHoodie],
  ['Night Run Street Tee',999,'CORE TEE','Soft cotton · Everyday fit',seedMenStreet],
  ['Essential Black Tee',799,'CORE TEE','Regular fit · 220 GSM',seedMenCore],
  ['Urban Graphic Tee',1099,'GRAPHIC TEE','Printed · Easy fit',seedMenUrban],
  ['Forest Fleece Hoodie',1599,'HOODIE','Brushed fleece · Relaxed fit',seedMenGreenHoodie],
  ['Essential Polo',999,'POLO','Structured collar · Soft cotton',seedMenPolo],
  ['ROXR Green Hoodie',1699,'HOODIE','Heavyweight · Made to move',seedMenFleece],
  ['Relaxed Cotton Tee',699,'CORE TEE','Lightweight · Regular fit',seedMenCore],
  ['Oversized Street Tee',899,'OVERSIZED','Drop shoulder · 240 GSM',seedMenStreet],
  ['ROXR Back Print Tee',999,'GRAPHIC TEE','Screen print · Relaxed fit',seedMenGraphic],
  ['Daily Wear Polo',1099,'POLO','Easy fit · Smooth cotton',seedMenPolo],
  ['City Layer Tee',849,'CORE TEE','Soft hand feel · Regular fit',seedMenUrban],
  ['Heavyweight Box Tee',1199,'OVERSIZED','Boxy shape · 260 GSM',seedMenStreet],
  ['Weekend Graphic Tee',949,'GRAPHIC TEE','Relaxed fit · Screen print',seedMenGraphic],
];
const womenSeedRows = [
  ['Tie-neck Blouse',1299,'BLOUSE','Soft weave · Easy drape',seedWomenYellow],
  ['Chocolate Ruffle Blouse',1199,'BLOUSE','Textured · Button front',seedWomenRuffle],
  ['Gingham Vest Top',999,'TOPS','Lightweight · Layer-ready',seedWomenVest],
  ['Polka Ruffle Halter',1099,'TOPS','Statement shape · Soft feel',seedWomenHalter],
  ['Classic White Tee',699,'CORE TEE','Soft cotton · Regular fit',seedWomenClassic],
  ['Relaxed Crop Tee',799,'CROP TOP','Easy stretch · Everyday fit',seedWomenCrop],
  ['Oversized Street Tee',899,'OVERSIZED','Roomy fit · 240 GSM',seedWomenOversized],
  ['Golden Hour Top',1499,'TOPS','Going-out style · Soft lining',seedWomenGold],
  ['Everyday Rib Tee',749,'CORE TEE','Stretch rib · Close fit',seedWomenClassic],
  ['City Layer Shirt',1199,'SHIRTS','Relaxed drape · Button front',seedWomenYellow],
  ['Weekend Crop Tee',799,'CROP TOP','Soft cotton · Cropped length',seedWomenCrop],
  ['Streetwear Graphic Tee',999,'GRAPHIC TEE','Printed · Relaxed fit',seedWomenOversized],
  ['Soft Jersey Tee',699,'CORE TEE','Lightweight · Easy care',seedWomenClassic],
  ['Relaxed Button Shirt',1299,'SHIRTS','Airy weave · Easy fit',seedWomenYellow],
  ['Modern Boxy Tee',849,'OVERSIZED','Boxy fit · Soft cotton',seedWomenOversized],
  ['Everyday Layer Top',899,'TOPS','Versatile · Light layering',seedWomenVest],
  ['Casual Cotton Shirt',1399,'SHIRTS','Comfort fit · Button front',seedWomenRuffle],
  ['Easy Fit Crop Top',749,'CROP TOP','Soft stretch · Everyday wear',seedWomenHalter],
];
const seededFromRows = (rows, gender, firstId) => rows.map(([name,price,tag,fit,image],index)=>({id:firstId+index,name,price,tag,gender,fit,image,colors:['#171715','#eee9dd','#747b74'],badge:index<2?'NEW DROP':''}));
starterProducts.push(...seededFromRows(menSeedRows,'Men',9),...seededFromRows(womenSeedRows,'Women',25));
starterProducts.push({id:43,name:'Utility Cargo Joggers',price:1399,tag:'CARGO PANTS',gender:'Men',fit:'Relaxed taper · Utility pockets',image:seedMenCargo,colors:['#171715','#747b74'],badge:'NEW DROP',stock:20,published:true});
starterProducts.forEach(p=>{p.stock=20;p.published=true});
const backendConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
let products = backendConfigured ? [] : starterProducts;
let remoteProducts = null;
let variantCache = [];
let currentSort = 'newest';
let remoteSearchTimer;
const settings = { ...defaultSettings };
const productImages=p=>Array.isArray(p.images)&&p.images.length?p.images.filter(Boolean):p.image?[p.image]:[];
const ALL_SIZES=['S','M','L','XL','XXL'];
const sizeStock=(p,size)=>{if(!p)return 0;if(p.sizes&&Object.prototype.hasOwnProperty.call(p.sizes,size))return Number(p.sizes[size]);if(p.sizes&&Object.keys(p.sizes).length)return 0;return Number(p.stock)>0?Number(p.stock):0};
const fromProductRow=(row,variants=[])=>({id:row.id,name:row.name,price:Number(row.price_paise)/100,compareAtPaise:Number(row.compare_at_paise)||0,tag:row.tag||'',gender:row.gender||'Unisex',fit:row.fit||'',colors:row.colors||[],images:row.images||[],image:(row.images||[])[0]||'',badge:row.badge||'',description:row.description||'',slug:row.slug||'',stock:Number(row.stock)||0,published:row.published,updated_at:row.updated_at||'',sizes:Object.fromEntries(variants.filter(v=>String(v.product_id)===String(row.id)).map(v=>[v.size,Math.max(0,Number(v.stock)-Number(v.reserved||0))])),sizeChartCategory:row.size_chart_category||''});
const sortProducts=list=>{const sorted=[...list];if(currentSort==='price-asc')sorted.sort((a,b)=>Number(a.price)-Number(b.price));else if(currentSort==='price-desc')sorted.sort((a,b)=>Number(b.price)-Number(a.price));else if(currentSort==='name-asc')sorted.sort((a,b)=>String(a.name).localeCompare(String(b.name)));else sorted.sort((a,b)=>String(b.updated_at||'').localeCompare(String(a.updated_at||'')));return sorted};
let remoteRefreshSeq=0;
async function refreshRemoteProducts(){
  if(!backendConfigured)return;
  const seq=++remoteRefreshSeq;
  try{
    const params=new URLSearchParams({
      select:'id,name,price_paise,compare_at_paise,stock,gender,tag,fit,colors,images,badge,description,slug,published,updated_at,size_chart_category',
      published:'eq.true',
      order:'updated_at.desc',
      limit:'200'
    });
    if(currentFilter==='Men'||currentFilter==='Women')params.set('gender',`eq.${currentFilter}`);
    if(currentSort==='price-asc')params.set('order','price_paise.asc');
    else if(currentSort==='price-desc')params.set('order','price_paise.desc');
    else if(currentSort==='name-asc')params.set('order','name.asc');
    const data=await restRows(`products?${params}`);
    if(seq!==remoteRefreshSeq)return; // a newer refresh superseded this one
    remoteProducts=data.map(row=>fromProductRow(row,variantCache));
    // Merge into the canonical list so detail/cart/search see fresh rows.
    const byId=new Map(products.map(item=>[String(item.id),item]));
    for(const row of remoteProducts)byId.set(String(row.id),row);
    products=[...byId.values()];
    renderProducts();
  }catch(error){console.error('Could not refresh the collection:',error);showToast('Could not refresh the collection. Please try again.')}
}
const collectionSlides={Men:['photo-1523398002811-999ca8dec234','photo-1529139574466-a303027c1d8b','photo-1521572163474-6864f9cf17ab'],Women:['photo-1539109136881-3be0616acf4b','photo-1503342217505-b0a15ec3261c','photo-1529139574466-a303027c1d8b']};
let collectionSlideGender='';let collectionSlideIndex=0;let collectionSlideTimer;
let collectionSlideRequest=0;
const preloadImage=(src,attempt=0)=>new Promise(resolve=>{const image=new Image();const retry=()=>{if(attempt<2)setTimeout(()=>preloadImage(src,attempt+1).then(resolve),350*(attempt+1));else resolve(false)};image.onload=()=>resolve(true);image.onerror=retry;image.src=attempt?src+(src.includes('?')?'&':'?')+'roxr-retry='+attempt:src;if(image.complete)image.naturalWidth>0?resolve(true):retry()});
async function setCollectionSlide(gender,index,fade=true){const slides=collectionSlides[gender]||[];if(!slides.length)return false;const request=++collectionSlideRequest;const feature=document.querySelector('#collection-feature');const images=[feature?.querySelector('#collection-image-a'),feature?.querySelector('#collection-image-b')];if(!images[0]||!images[1])return false;const next=(index+slides.length)%slides.length;const src=imageUrl(slides[next],2000);if(!await preloadImage(src)||request!==collectionSlideRequest||collectionSlideGender!==gender)return false;const current=images.find(image=>image.classList.contains('active'));const incoming=images.find(image=>image!==current);incoming.closest('picture')?.querySelectorAll('source').forEach(source=>source.remove());incoming.removeAttribute('srcset');incoming.src=src;incoming.dataset.slideIndex=String(next);if(!fade||!current){incoming.classList.add('active');current?.classList.remove('active')}else requestAnimationFrame(()=>requestAnimationFrame(()=>{if(request!==collectionSlideRequest)return;incoming.classList.add('active');current.classList.remove('active')}));collectionSlideIndex=next;const label=document.querySelector('#collection-feature-index');if(label)label.textContent=`${String(next+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;return true}
function runCollectionSlideshow(gender){if(gender&&collectionSlideGender===gender&&collectionSlideTimer)return;clearTimeout(collectionSlideTimer);collectionSlideTimer=null;collectionSlideRequest++;if(!gender){collectionSlideGender='';return}collectionSlideGender=gender;collectionSlideIndex=0;const advance=async()=>{if(collectionSlideGender!==gender){return}if(document.hidden){collectionSlideTimer=setTimeout(advance,1000);return}const slides=collectionSlides[gender]||[];const next=(collectionSlideIndex+1)%slides.length;await setCollectionSlide(gender,next);if(collectionSlideGender===gender)collectionSlideTimer=setTimeout(advance,3000)};setCollectionSlide(gender,0,false).then(()=>{if(collectionSlideGender===gender)collectionSlideTimer=setTimeout(advance,3000)})}
// Keep the homepage campaign carousel separate from the static Men/Women
// category banners below, so the two sections never crossfade into each other.
const heroSlides=[heroCampaign,imageUrl('photo-1529139574466-a303027c1d8b',2000),imageUrl('photo-1539109136881-3be0616acf4b',2000)];
async function startHeroSlideshow(){
  const layers=[...document.querySelectorAll('.hero-image')];
  if(layers.length<2||heroSlides.length<2)return;
  let active=0,next=1,timer,ready=[heroSlides[0]],loading=false;
  const counter=document.querySelector('.hero-index span:first-child');
  const total=document.querySelector('.hero-index span:last-child');
  const hero=document.querySelector('.hero');
  const first=heroSlides[0];
  // A section-level image is the permanent fallback beneath both fade layers.
  // This prevents a blank/black hero if a layer or a remote slide fails.
  if(hero){hero.style.backgroundImage=`url("${first}")`;hero.style.backgroundSize='cover';hero.style.backgroundPosition='center 42%'}
  layers[0].style.backgroundImage=`url("${first}")`;
  layers[0].classList.add('is-active');
  layers[0].style.opacity='1';
  if(total)total.textContent=String(heroSlides.length).padStart(2,'0');
  // Keep the local hero visible while remote campaign photos load. A failed
  // image is simply skipped, so a broken URL can never blank the whole hero.
  Promise.all(heroSlides.slice(1).map(async(src,index)=>({src,index:index+1,ok:await preloadImage(src)})))
    .then(results=>{
      ready=ready.concat(results.filter(result=>result.ok).sort((a,b)=>a.index-b.index).map(result=>result.src));
      if(total)total.textContent=String(ready.length).padStart(2,'0');
    });
  const advance=()=>{
    if(document.hidden){timer=setTimeout(advance,1000);return}
    if(ready.length>1&&!loading){
      const src=ready[next];
      const incoming=layers[1-active];
      loading=true;
      incoming.style.backgroundImage=`url("${src}")`;
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        incoming.classList.add('is-active');
        incoming.style.opacity='1';
        layers[active].classList.remove('is-active');
        layers[active].style.opacity='0';
        active=1-active;
        if(counter)counter.textContent=String(next+1).padStart(2,'0');
        next=(next+1)%ready.length;
        loading=false;
      }));
    }
    timer=setTimeout(advance,4000);
  };
  timer=setTimeout(advance,4000);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clearTimeout(timer);
    else timer=setTimeout(advance,4000);
  });
}
startHeroSlideshow();
const grid=document.querySelector('#product-grid');let currentFilter='All';let collectionFilter='All';let collectionKind='filter';let collectionSearch='';let visibleProductLimit=10;let plpPrice='all',plpSize='all',plpFit='all',plpFabric='all',plpColor='all';let cart=[];let saved=new Set();let toastTimer;const isSaved=id=>[...saved].some(value=>String(value)===String(id));
const CART_KEY='roxr-cart';const SAVED_KEY='roxr-saved';let cartRefs=[];
try{const parsed=JSON.parse(localStorage.getItem(CART_KEY)||'[]');if(Array.isArray(parsed))cartRefs=parsed.filter(item=>item&&ALL_SIZES.includes(String(item.size))&&Number(item.quantity)>0).map(item=>({id:item.id,size:String(item.size),color:String(item.color||''),quantity:Math.max(1,Math.min(20,Math.floor(Number(item.quantity)||1)))})).slice(0,20)}catch(error){console.warn('Ignoring unreadable saved bag:',error)}
try{const parsed=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');if(Array.isArray(parsed))saved=new Set(parsed.map(String).slice(0,50))}catch(error){console.warn('Ignoring unreadable saved items:',error)}
function saveCart(){cartRefs=cart.map(({product,size,color,quantity})=>({id:product.id,size,color,quantity}));try{localStorage.setItem(CART_KEY,JSON.stringify(cartRefs))}catch(error){console.warn('Could not save the bag:',error)}}
function saveSaved(){try{localStorage.setItem(SAVED_KEY,JSON.stringify([...saved]))}catch(error){console.warn('Could not save favourite items:',error)}}
function cartQuantityFor(product,size,except){return cart.reduce((total,item)=>item!==except&&String(item.product.id)===String(product.id)&&item.size===size?total+item.quantity:total,0)}
function hydrateCart(){
  let changed=false;const merged=new Map();
  for(const ref of cartRefs){
    const p=products.find(item=>String(item.id)===String(ref.id));const limit=sizeStock(p,String(ref.size));
    if(!p||limit<=0){changed=true;continue}
    const key=`${ref.id}|${ref.size}|${ref.color||''}`;
    const prev=merged.get(key);
    if(prev)changed=true;
    const base=prev?prev.quantity:0;
    const quantity=Math.min(base+Math.max(1,Math.floor(Number(ref.quantity)||1)),limit);
    if(quantity!==base+Math.max(1,Math.floor(Number(ref.quantity)||1)))changed=true;
    merged.set(key,{product:p,size:String(ref.size),color:String(ref.color||''),quantity,key:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`});
  }
  cart=[...merged.values()];if(changed)saveCart();renderSaved();
}
function applyStoreSettings(s={}){
  Object.assign(settings,defaultSettings,s);
  const h1=document.querySelector('.hero h1')||document.querySelector('.roxr-hero-headline');
  if(h1&&(settings.heroTop||settings.heroEm))h1.innerHTML=`${escapeHtml(settings.heroTop)}<br/><em>${escapeHtml(settings.heroEm)}</em>`;
  const sub=document.querySelector('.hero-sub')||document.querySelector('.roxr-hero-sub')||document.querySelector('.roxr-hero-offer-text');
  if(sub&&settings.heroSub)sub.textContent=settings.heroSub;
  const setText=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value||''};
  setText('.hero-sub, .roxr-hero-sub, #roxr-hero-offer-text',settings.heroSub);
  {const offerEl=document.querySelector('#roxr-hero-offer');if(offerEl){offerEl.hidden=!settings.heroOffer;offerEl.innerHTML=settings.heroOffer?escapeHtml(settings.heroOffer).replace(/(\d+%)/,'<b>$1</b>'):''}}
  {const cashbackEl=document.querySelector('#roxr-hero-cashback');if(cashbackEl){cashbackEl.hidden=!settings.heroCashback;cashbackEl.innerHTML=settings.heroCashback?escapeHtml(settings.heroCashback).replace(/(\d+%)/,'<b>$1</b>'):'';}}
  setText('#roxr-hero-voucher-text',settings.heroVoucher);
  setText('#seller-legal-name',settings.sellerLegalName);
  setText('#seller-legal-address',settings.sellerAddress);
  setText('#seller-legal-gst',settings.sellerGst?`GST: ${settings.sellerGst}`:'');
  setText('#seller-grievance-officer',settings.grievanceOfficer?`Grievance officer: ${settings.grievanceOfficer}`:'');
  const sellerLegal=document.querySelector('#seller-legal');if(sellerLegal)sellerLegal.hidden=!settings.sellerLegalName&&!settings.sellerAddress&&!settings.sellerGst&&!settings.grievanceOfficer;
  const rawInstagram=String(settings.instagramUrl||'').trim();const instagramUrl=/^https?:\/\//i.test(rawInstagram)?rawInstagram:'';document.querySelectorAll('[data-social-link]').forEach(link=>{const isInstagram=/instagram/i.test(link.getAttribute('aria-label')||'');if(isInstagram&&instagramUrl){link.setAttribute('href',instagramUrl);link.setAttribute('target','_blank');link.setAttribute('rel','noopener');link.hidden=false}else{link.removeAttribute('href');link.removeAttribute('target');link.hidden=true}});document.querySelectorAll('[data-social-icon]').forEach(el=>{el.hidden=!instagramUrl});document.dispatchEvent(new CustomEvent('roxr:social-links'));
  setText('#roxr-hero-voucher-amount',settings.heroVoucherAmount||'');
  {const voucherAmount=String(settings.heroVoucherAmount||'').trim();const voucherEl=document.querySelector('#roxr-hero-voucher');if(voucherEl)voucherEl.hidden=!voucherAmount;}
  setText('#roxr-hero-code',settings.couponCode?String(settings.couponCode).toUpperCase():'');
  const offerPill=document.querySelector('#roxr-hero-code-pill');
  if(offerPill)offerPill.hidden=!settings.heroOffer||!settings.couponCode;
  if(settings.shipping){const el=document.querySelector('#roxr-announce-shipping-text');if(el)el.textContent=settings.shipping}
  if(settings.returns){const el=document.querySelector('#roxr-announce-returns-text');if(el)el.textContent=settings.returns}
  if(settings.cod){const el=document.querySelector('#roxr-announce-cod-text');if(el)el.textContent=settings.cod}
}
function productCardHtml(p,cardIndex){const images=productImages(p);const index=(imageIndexes.get(String(p.id))||0)%Math.max(images.length,1);return `<article class="product-card ${p.stock<=0?'out-of-stock':''}" data-product="${escapeHtml(p.id)}" tabindex="0" role="button" aria-label="${escapeHtml(p.name)}"><div class="product-photo"><img class="product-main-image" data-img-context="product-card" data-product-id="${escapeHtml(p.id)}" data-product-image="${escapeHtml(p.id)}" data-next-image="${escapeHtml(images.length>1?imageUrl(images[(index+1)%images.length],640):'')}" loading="${cardIndex<10?'eager':'lazy'}" src="${escapeHtml(imageUrl(images[index]||p.image,640))}" alt="${escapeHtml(p.name)}"/><span class="product-badge ${p.stock<=0?'':'hidden'}">${p.stock<=0?'OUT OF STOCK':escapeHtml(p.badge)}</span><button class="product-heart ${isSaved(p.id)?'saved':''}" aria-label="${isSaved(p.id)?'Remove':'Save'} ${escapeHtml(p.name)}" data-heart="${escapeHtml(p.id)}">${isSaved(p.id)?'♥':'♡'}</button>${images.length>1?`<div class="product-image-dots" aria-label="Product image ${index+1} of ${images.length}">${images.map((_,i)=>`<button type="button" class="product-image-dot ${i===index?'active':''}" data-image-pick="${escapeHtml(p.id)}" data-image-index="${i}" aria-label="Show image ${i+1}" aria-pressed="${i===index}"></button>`).join('')}</div><button class="product-image-step previous" type="button" data-image-step="-1" data-image-product="${escapeHtml(p.id)}" aria-label="Previous image">‹</button><button class="product-image-step next" type="button" data-image-step="1" data-image-product="${escapeHtml(p.id)}" aria-label="Next image">›</button>`:''}<button class="quick-add" data-quick="${escapeHtml(p.id)}" ${p.stock<=0?'disabled':''}>${p.stock<=0?'SOLD OUT':'QUICK ADD ＋'}</button><div class="size-pick" data-size-picker="${escapeHtml(p.id)}" hidden>${ALL_SIZES.map(s=>`<button data-size="${s}" data-add="${escapeHtml(p.id)}" ${sizeStock(p,s)<=0?'disabled':''}>${s}</button>`).join('')}</div></div><div class="product-info"><div class="product-name-row"><span class="product-name">${escapeHtml(p.name)}</span><span class="product-price">₹${Number(p.price).toLocaleString('en-IN')}</span>${p.compareAtPaise>p.price*100?`<s class="product-price-compare">₹${Number(p.compareAtPaise/100).toLocaleString('en-IN')}</s><b class="product-discount">-${Math.round((1-(p.price*100)/p.compareAtPaise)*100)}%</b>`:''}</div><p class="product-meta">${escapeHtml(p.fit)}</p><div class="product-swatches">${(p.colors||[]).map(c=>`<span class="swatch" style="background:${safeColor(c)}" role="img" aria-label="Colour option"></span>`).join('')}</div></div></article>`}
function renderProducts(){
  const isCollection=currentFilter==='Men'||currentFilter==='Women';
  const source=backendConfigured&&isCollection?(remoteProducts||products):products;
  const matches=sortProducts(source.filter(p=>{
    if(p.published===false)return false;
    if(currentFilter==='Men'&&p.gender!=='Men')return false;
    if(currentFilter==='Women'&&p.gender!=='Women')return false;
    if(collectionKind==='new'&&!/new|just in/i.test(`${p.badge||''} ${p.tag||''}`))return false;
    if(collectionKind==='bestseller'&&!/bestseller/i.test(`${p.badge||''}`))return false;
    const searchable=`${p.tag} ${p.name} ${p.fit} ${p.gender} ${p.badge||''}`.toLowerCase();
    if(currentFilter!=='All'&&!isCollection&&!searchable.includes(currentFilter.toLowerCase()))return false;
    if(isCollection&&collectionFilter!=='All'&&!collectionFilter.toLowerCase().split('|').some(term=>searchable.includes(term.trim())))return false;
    if(isCollection&&collectionSearch&&!searchable.includes(collectionSearch))return false;
    if(plpPrice!=='all'){const pr=Number(p.price)||0;if(plpPrice==='under800'&&pr>=800)return false;if(plpPrice==='800-1000'&&(pr<800||pr>1000))return false;if(plpPrice==='1000-1300'&&(pr<=1000||pr>1300))return false;if(plpPrice==='over1300'&&pr<=1300)return false}
    if(plpSize!=='all'){const avail=p.sizes&&Object.prototype.hasOwnProperty.call(p.sizes,plpSize)?Number(p.sizes[plpSize]):Number(p.stock)>0?Number(p.stock):0;if(!(avail>0))return false}
    if(plpFit!=='all'&&!searchable.includes(plpFit))return false;
    if(plpFabric!=='all'){const tag=String(p.tag||'').toUpperCase();const ok=plpFabric==='core'?['CORE TEE','GRAPHIC TEE','CROP TOP'].includes(tag):plpFabric==='heavy'?tag==='OVERSIZED':plpFabric==='fleece'?['HOODIE','FRENCH TERRY'].includes(tag):tag==='POLO';if(!ok)return false}
    if(plpColor!=='all'){const fam={black:['#171715','#151514','#111111','#000000','#1a1a1a'],white:['#ffffff','#f4f0e9','#f1ede4','#eee9dd','#ede9e0','#f1eee6','#e2ded3','#f7f6f3'],green:['#35433f','#243c37','#555b50','#747b74','#35543f','#2f4538'],grey:['#9c978a','#8a897f','#55534c','#a7a7ad'],brown:['#843c35','#5b3a29','#6b4a36','#4a3226']}[plpColor]||[];const owned=(p.colors||[]).map(c=>String(c).toLowerCase());if(!fam.some(c=>owned.includes(c)))return false}
    return true;
  }));
  const shown=matches.slice(0,visibleProductLimit);
  const section=document.querySelector('#best');
  section?.classList.toggle('is-gender-filter',isCollection);
  document.querySelectorAll('.main-nav a[data-filter]').forEach(link=>link.classList.toggle('active',isCollection&&link.dataset.filter===currentFilter));
  document.querySelectorAll('.main-nav a[href="#home"]').forEach(link=>link.classList.toggle('active',!isCollection));
  const feature=document.querySelector('#collection-feature');
  runCollectionSlideshow(isCollection?currentFilter:'');
  const ticker=document.querySelector('#collection-ticker');
  const tools=document.querySelector('#collection-tools');
  if(feature){feature.hidden=!isCollection;feature.dataset.gender=currentFilter;}
  if(ticker)ticker.hidden=!isCollection;
  if(tools)tools.hidden=!isCollection;
  const count=document.querySelector('#collection-count');
  if(count)count.textContent=`${matches.length} ${matches.length===1?'piece':'pieces'}`;
  const shopCount=document.querySelector('#product-count');if(shopCount)shopCount.textContent=`${matches.length} ${matches.length===1?'piece':'pieces'}`;
  const genderSelect=document.querySelector('#plp-gender');if(genderSelect&&document.activeElement!==genderSelect)genderSelect.value=isCollection?currentFilter:'All';
  const loadMore=document.querySelector('#view-all');
  if(loadMore){loadMore.hidden=shown.length>=matches.length;loadMore.innerHTML='LOAD MORE <span>↓</span>';}
  const previous=document.querySelector('#product-prev'),next=document.querySelector('#product-next');
  if(previous)previous.hidden=isCollection;
  if(next)next.hidden=isCollection;
  const setHtml=(selector,value)=>{const el=document.querySelector(selector);if(el)el.innerHTML=value};
  const setTextContent=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value};
  if(isCollection){
    setTextContent('#collection-kicker',`ROXR ${currentFilter.toUpperCase()} · ${currentFilter==='Men'?'STREET':'URBAN'} DIVISION`);
    setHtml('#collection-title',`ROXR ${currentFilter.toUpperCase()}<br/>${currentFilter==='Men'?'STREET':'URBAN'} DIVISION`);
    setTextContent('#collection-copy',currentFilter==='Men'?'Streetwear for the everyday. Made to move.':'Streetwear with edge. Made for your own rules.');
    setTextContent('#products-eyebrow','THE ROXR COLLECTION');
    setHtml('#products-title',`${currentFilter.toUpperCase()} <em>DIVISION.</em>`);
  }else if(collectionKind==='new'){
    setTextContent('#products-eyebrow','JUST LANDED');
    setHtml('#products-title','NEW <em>ARRIVALS.</em>');
  }else if(collectionKind==='bestseller'){
    setTextContent('#products-eyebrow','THE CROWD FAVOURITES');
    setHtml('#products-title','BEST <em>SELLERS.</em>');
  }else if(currentFilter==='All'){
    setTextContent('#products-eyebrow','THE CROWD FAVOURITES');
    setHtml('#products-title','BEST <em>SELLERS.</em>');
  }else{
    setTextContent('#products-eyebrow','ROXR CATEGORY');
    setHtml('#products-title',`${escapeHtml(currentFilter).toUpperCase()} <em>COLLECTION.</em>`);
  }
  // Category banner for tag filters (Men/Women use #collection-feature above).
  const banner=document.querySelector('#category-banner');
  if(banner){
    const showBanner=!isCollection&&(currentFilter!=='All'||collectionKind==='new'||collectionKind==='bestseller')&&matches.length>0;
    banner.hidden=!showBanner;
    if(showBanner){
      const bannerLabel=collectionKind==='new'?'NEW ARRIVALS':collectionKind==='bestseller'?'BESTSELLERS':currentFilter.toUpperCase();
      setTextContent('#category-banner-eyebrow',`ROXR · ${bannerLabel}`);
      setHtml('#category-banner-title',`${escapeHtml(bannerLabel)}.`);
      setTextContent('#category-banner-copy',`${matches.length} ${matches.length===1?'piece':'pieces'} in this category.`);
      const first=matches[0];const src=first?imageUrl(Array.isArray(first.images)&&first.images.length?first.images[0]:first.image||'',960):'';
      const holder=banner.querySelector('.category-banner-image');
      if(holder&&src)holder.innerHTML=resolvePictureMarkup(`<img src="${escapeHtml(src)}" alt="" loading="lazy">`);
    }
  }
  // Skip rebuilding identical cards (e.g. the idle Supabase refresh) to keep the main thread free.
  const cardSignature=shown.map(p=>`${p.id}:${p.price}:${p.stock}:${p.compareAtPaise||0}:${isSaved(p.id)?1:0}:${p.name}|${p.badge||''}|${p.fit||''}|${(p.colors||[]).join(',')}|${ALL_SIZES.map(s=>sizeStock(p,s)).join(',')}:${productImages(p)[0]||p.image}`).join('|');
  if(grid.dataset.cardSignature===cardSignature)return;
  grid.dataset.cardSignature=cardSignature;
  // Append-only path (infinite scroll): keep existing card DOM, append the new slice.
  const appendFrom=plpAppendNext&&grid.dataset.renderedIds?shown.findIndex((item,idx)=>idx>=Number(grid.dataset.renderedCount||0)):-1;
  const canAppend=plpAppendNext&&appendFrom>0&&shown.slice(0,appendFrom).map(item=>item.id).join(',')===(grid.dataset.renderedIds||'');
  plpAppendNext=false;
  if(canAppend){
    const extra=shown.slice(appendFrom);
    grid.insertAdjacentHTML('beforeend',resolvePictureMarkup(extra.map((p,offset)=>productCardHtml(p,appendFrom+offset)).join('')));
    grid.dataset.cardSignature=cardSignature;
    grid.dataset.renderedIds=shown.map(item=>item.id).join(',');
    grid.dataset.renderedCount=String(shown.length);
  }else{
    grid.innerHTML=resolvePictureMarkup(shown.length?shown.map((p,cardIndex)=>productCardHtml(p,cardIndex)).join(''):'<div class="collection-empty">No pieces match this selection. Try another filter or search.</div>');
    grid.dataset.renderedIds=shown.map(item=>item.id).join(',');
    grid.dataset.renderedCount=String(shown.length);
  }
if(!canAppend)grid.scrollLeft=0;updateCarouselButtons();
}
const imageIndexes=new Map();
const productImageRequests=new WeakMap();
async function showProductImage(id,index){const p=products.find(item=>String(item.id)===String(id));if(!p)return;const images=productImages(p);if(images.length<2)return;const next=(index+images.length)%images.length;const card=grid.querySelector(`[data-product="${CSS.escape(String(id))}"]`);if(!card)return;const image=card.querySelector('[data-product-image]');if(!image)return;const request=(productImageRequests.get(card)||0)+1;productImageRequests.set(card,request);const src=imageUrl(images[next],640);if(!await preloadImage(src)||productImageRequests.get(card)!==request||!card.isConnected)return;image.closest('picture')?.querySelectorAll('source').forEach(source=>source.remove());image.removeAttribute('srcset');image.src=src;imageIndexes.set(String(id),next);card.querySelectorAll('[data-image-pick]').forEach(dot=>{const active=Number(dot.dataset.imageIndex)===next;dot.classList.toggle('active',active);dot.setAttribute('aria-pressed',String(active))});const dots=card.querySelector('.product-image-dots');if(dots)dots.setAttribute('aria-label',`Product image ${next+1} of ${images.length}`)}
function updateCarouselButtons(){const previous=document.querySelector('#product-prev'),next=document.querySelector('#product-next');if(!previous||!next)return;const overflow=grid.scrollWidth>grid.clientWidth+4;previous.hidden=!overflow;next.hidden=!overflow;previous.disabled=grid.scrollLeft<=4;next.disabled=grid.scrollLeft+grid.clientWidth>=grid.scrollWidth-4}
function moveProductCarousel(direction){const card=grid.querySelector('.product-card');if(!card)return;const gap=parseFloat(getComputedStyle(grid).columnGap||getComputedStyle(grid).gap)||0;grid.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior:'smooth'})}
grid.addEventListener('scroll',updateCarouselButtons,{passive:true});window.addEventListener('resize',updateCarouselButtons);
const prefetched=new Set();grid.addEventListener('mouseover',e=>{const card=e.target.closest('.product-card');const src=card?.querySelector('[data-next-image]')?.dataset.nextImage;if(src&&!prefetched.has(src)){prefetched.add(src);preloadImage(src)}},{passive:true});grid.addEventListener('focusin',e=>{const src=e.target.closest('.product-card')?.querySelector('[data-next-image]')?.dataset.nextImage;if(src&&!prefetched.has(src)){prefetched.add(src);preloadImage(src)}});document.querySelector('#product-prev')?.addEventListener('click',()=>moveProductCarousel(-1));document.querySelector('#product-next')?.addEventListener('click',()=>moveProductCarousel(1));const syncProductArrows=()=>{const prevBtn=document.querySelector('#product-prev'),nextBtn=document.querySelector('#product-next');if(!prevBtn||!nextBtn)return;const maxScroll=grid.scrollWidth-grid.clientWidth;prevBtn.disabled=grid.scrollLeft<=1;nextBtn.disabled=grid.scrollLeft>=maxScroll-1;};grid.addEventListener('scroll',syncProductArrows,{passive:true});window.addEventListener('resize',syncProductArrows);syncProductArrows();
const lookRail=document.querySelector('#full-look-rail');document.querySelectorAll('[data-look-direction]').forEach(button=>button.addEventListener('click',()=>{const card=lookRail?.querySelector('.look-card');if(!card)return;const gap=parseFloat(getComputedStyle(lookRail).gap)||0;lookRail.scrollBy({left:Number(button.dataset.lookDirection)*(card.getBoundingClientRect().width+gap),behavior:'smooth'})}));
grid.addEventListener('click',e=>{const dot=e.target.closest('[data-image-pick]');if(dot){e.preventDefault();e.stopPropagation();showProductImage(dot.dataset.imagePick,Number(dot.dataset.imageIndex));return}const step=e.target.closest('[data-image-step]');if(step){e.preventDefault();e.stopPropagation();showProductImage(step.dataset.imageProduct,(imageIndexes.get(String(step.dataset.imageProduct))||0)+Number(step.dataset.imageStep))}},true);
let cardSwipeStart=null;grid.addEventListener('touchstart',e=>{if(e.touches.length!==1||!e.target.closest('.product-photo')){cardSwipeStart=null;return}cardSwipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY,id:e.target.closest('.product-card')?.dataset.product}},{passive:true});grid.addEventListener('touchend',e=>{if(!cardSwipeStart||!cardSwipeStart.id)return;const dx=e.changedTouches[0].clientX-cardSwipeStart.x,dy=e.changedTouches[0].clientY-cardSwipeStart.y;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.2){const index=imageIndexes.get(String(cardSwipeStart.id))||0;showProductImage(cardSwipeStart.id,index+(dx<0?1:-1))}cardSwipeStart=null},{passive:true});
function setFilter(filter){if(collectionPageMode){location.assign('/collections/'+slugForFilter(filter));return}collectionKind='filter';currentFilter=filter;collectionFilter='All';collectionSearch='';visibleProductLimit=10;resetPlpFilters();remoteProducts=null;try{history.pushState(null,'','#best?filter='+encodeURIComponent(filter))}catch{ /* decorative hash */ }closeMenu();const search=document.querySelector('#collection-search');if(search)search.value='';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));renderProducts();refreshRemoteProducts();document.querySelector('#best').scrollIntoView({behavior:'smooth'});}
function closeMegaMenus(){document.querySelectorAll('[data-mega-item]').forEach(item=>{item.classList.remove('is-open');item.querySelector('[data-nav-toggle]')?.setAttribute('aria-expanded','false')});document.querySelectorAll('.nav-panel').forEach(panel=>{panel.hidden=true})}
function openCollection(gender,category){location.assign('/collections/'+slugForGenderCategory(gender,category))}
document.addEventListener('click',e=>{const link=e.target.closest?.('[data-collection-category]');if(!link)return;if(String(link.getAttribute('href')||'').startsWith('/collections/'))return;e.preventDefault();currentFilter=link.dataset.gender||'Men';collectionFilter=link.dataset.collectionCategory||'All';collectionSearch='';visibleProductLimit=10;resetPlpFilters();remoteProducts=null;try{history.pushState(null,'','#best?gender='+encodeURIComponent(currentFilter)+'&category='+encodeURIComponent(collectionFilter))}catch{ /* decorative hash */ }const search=document.querySelector('#collection-search');if(search)search.value='';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===currentFilter));document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));closeMegaMenus();closeMenu();renderProducts();refreshRemoteProducts();{const bestSection=document.querySelector('#best');if(bestSection)bestSection.scrollIntoView({behavior:'smooth'})}});
document.addEventListener('click',e=>{const el=e.target.closest?.('[data-filter]');if(!el||el.hasAttribute('data-collection-category'))return;const f=el.dataset.filter;if(!el.classList.contains('filter'))e.preventDefault();setFilter(f)});
document.querySelectorAll('[data-collection-filter]').forEach(button=>button.addEventListener('click',()=>{collectionFilter=button.dataset.collectionFilter;visibleProductLimit=10;document.querySelectorAll('.smart-filter').forEach(item=>item.classList.toggle('active',item===button));renderProducts();refreshRemoteProducts()}));
document.querySelector('#collection-search')?.addEventListener('input',event=>{collectionSearch=event.target.value.trim().toLowerCase();visibleProductLimit=10;renderProducts();clearTimeout(remoteSearchTimer);remoteSearchTimer=setTimeout(refreshRemoteProducts,200)});
document.querySelector('#collection-sort')?.addEventListener('change',event=>{currentSort=event.target.value;visibleProductLimit=10;renderProducts();refreshRemoteProducts()});
function resetPlpFilters(){plpPrice='all';plpSize='all';plpFit='all';plpFabric='all';plpColor='all';for(const sel of ['#plp-price','#plp-size','#plp-fit','#plp-fabric','#plp-color']){const el=document.querySelector(sel);if(el)el.value='all'}}
const plpApply=()=>{visibleProductLimit=10;renderProducts()};
document.querySelector('#plp-price')?.addEventListener('change',event=>{plpPrice=event.target.value;plpApply()});
document.querySelector('#plp-size')?.addEventListener('change',event=>{plpSize=event.target.value;plpApply()});
document.querySelector('#plp-fit')?.addEventListener('change',event=>{plpFit=event.target.value;plpApply()});
document.querySelector('#plp-fabric')?.addEventListener('change',event=>{plpFabric=event.target.value;plpApply()});
document.querySelector('#plp-color')?.addEventListener('change',event=>{plpColor=event.target.value;plpApply()});
const plpFiltersEl=document.querySelector('.shop-filters');
document.querySelector('#plp-filter-toggle')?.addEventListener('click',()=>plpFiltersEl?.classList.add('open'));
document.querySelector('#plp-filter-close')?.addEventListener('click',()=>plpFiltersEl?.classList.remove('open'));
document.querySelector('#plp-gender')?.addEventListener('change',event=>{const v=event.target.value;if(v==='All'){setFilter('All');return}currentFilter=v;collectionFilter='All';collectionSearch='';visibleProductLimit=10;remoteProducts=null;try{history.pushState(null,'','#best?gender='+encodeURIComponent(v))}catch{ /* best-effort */ }renderProducts();refreshRemoteProducts()});
document.querySelector('#view-all')?.addEventListener('click',()=>{visibleProductLimit+=10;plpAppendNext=true;renderProducts()});
// Infinite scroll: grow the visible slice when the sentinel nears the viewport.
// Same renderProducts() path as Load More (filters/sort already applied), so
// appended products are deduped by the card signature. Load More stays as fallback.
let plpLoading=false;let plpAppendNext=false;
const plpSentinel=document.querySelector('#plp-sentinel');
if(plpSentinel&&'IntersectionObserver' in window){
  const plpObserver=new IntersectionObserver(entries=>{
    if(plpLoading||!entries.some(entry=>entry.isIntersecting))return;
    const loadMore=document.querySelector('#view-all');
    if(!loadMore||loadMore.hidden)return;
    plpLoading=true;
    const loader=document.querySelector('#plp-loading');
    if(loader)loader.hidden=false;
    try{visibleProductLimit+=10;plpAppendNext=true;renderProducts()}catch(error){console.warn('Infinite scroll render failed; use Load More:',error)}
    if(loader)loader.hidden=true;
    plpLoading=false;
  },{rootMargin:'600px 0px'});
  plpObserver.observe(plpSentinel);
}
function addToCart(productId,size,color,quantity=1){const p=products.find(x=>String(x.id)===String(productId));if(!p){showToast('This product is no longer available. Refresh the collection and try again.');return false}if(!size||!ALL_SIZES.includes(size)){showToast('Choose a size before adding this item.');return false}const limit=sizeStock(p,size);if(cartQuantityFor(p,size,null)+quantity>limit){showToast(limit?`Only ${limit} available in size ${size}.`:`${size} is sold out. Choose another size.`);return false}const same=cart.find(item=>String(item.product.id)===String(p.id)&&item.size===size&&String(item.color)===String(color||''));if(same)same.quantity+=quantity;else cart.push({product:p,size,color,quantity,key:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`});saveCart();renderCart();showToast(`${p.name} size ${size} added to your bag`);const picker=[...grid.querySelectorAll('[data-size-picker]')].find(el=>el.dataset.sizePicker===String(p.id));if(picker)picker.hidden=true;document.dispatchEvent(new CustomEvent('roxr:cart-changed'));return true}
const wishlistInFlight=new Set();
async function toggleWishlist(id,button){
  const flightKey=String(id);
  if(wishlistInFlight.has(flightKey))return;
  wishlistInFlight.add(flightKey);
  try{
  const existing=[...saved].find(x=>String(x)===String(id));const wasSaved=existing!==undefined;
  button.disabled=true;button.setAttribute('aria-busy','true');
  wasSaved?saved.delete(existing):saved.add(id);saveSaved();renderProducts();renderSaved();
  try{
    if(backendConfigured){
      const db=await authClient();const {data}=await db.auth.getUser();
      if(data.user){
        if(wasSaved){const {error}=await db.from('wishlists').delete().eq('user_id',data.user.id).eq('product_id',String(id));if(error)throw error}
        else{const {error}=await db.from('wishlists').insert({user_id:data.user.id,product_id:String(id)});if(error&&error.code!=='23505')throw error}
      }
    }
    showToast(wasSaved?'Removed from your saved items.':'Saved to your wishlist.');
  }catch(error){
    wasSaved?saved.add(existing):saved.delete(existing??id);saveSaved();renderProducts();renderSaved();showToast(error.message||'Could not update your wishlist.');
  }finally{button.disabled=false;button.removeAttribute('aria-busy');wishlistInFlight.delete(flightKey)}
  }catch(error){wishlistInFlight.delete(flightKey);throw error}
}
async function syncWishlist(db,user){
  const {data,error}=await db.from('wishlists').select('product_id').eq('user_id',user.id);if(error)throw error;
  const serverIds=new Set((data||[]).map(row=>String(row.product_id)));
  // Never prune local ids by the currently loaded catalogue (it may be the
  // starter list or a partial load); upload only ids the server lacks.
  const missing=[...saved].filter(id=>!serverIds.has(String(id)));
  if(missing.length){
    const {error:insertError}=await db.from('wishlists').insert(missing.map(id=>({user_id:user.id,product_id:String(id)})));
    if(insertError&&insertError.code!=='23505')throw insertError;
  }
  saved=new Set([...serverIds,...[...saved].map(String)]);saveSaved();renderProducts();renderSaved();
}
let drawerReturnFocus;
const rememberDrawerFocus=()=>{const active=document.activeElement;if(!active?.closest?.('.drawer.open'))drawerReturnFocus=active};
const drawerFocusables=drawer=>[...drawer.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.getClientRects().length);
const focusDrawer=drawer=>{(drawerFocusables(drawer)[0]||drawer).focus?.()};
window.ROXRStore={addToCart,showToast,getProducts:()=>products,getSettings:()=>settings,getCart:()=>cart.map(({product,size,color,quantity})=>({id:product.id,size,color,quantity})),getSaved:()=>[...saved],toggleWishlist,isSaved:(id)=>isSaved(id),renderSaved,clearCart:()=>{cart=[];saveCart();renderCart();},clearSaved:()=>{saved=new Set();saveSaved();renderProducts();renderSaved();},setFilter:(f)=>setFilter(f),rememberDrawerFocus,focusDrawer,openCollection,openDrawer,closeDrawers};
const collectionPageMode=/^\/collections\/([^/]+)$/.test(location.pathname||'');
let lastRouteWasCollection=false;
function applyRouteFilter({scroll=false}={}){
  const slugMatch=/^\/collections\/([^/]+)$/.exec(location.pathname||'');
  if(collectionPageMode&&slugMatch){
    const spec=COLLECTIONS[slugMatch[1]];
    if(!spec)return false;
    collectionSearch='';visibleProductLimit=10;remoteProducts=null;
    collectionKind=spec.kind;
    if(spec.kind==='gender'){currentFilter=spec.gender;collectionFilter=spec.category||'All';}
    else if(spec.kind==='filter'){currentFilter=spec.filter;collectionFilter='All';}
    else{currentFilter='All';collectionFilter='All';}
    document.title=`${spec.title} - ROXR`;
    const crumb=document.querySelector('[data-breadcrumb-collection]');if(crumb)crumb.textContent=spec.title;
    resetPlpFilters();
    const search=document.querySelector('#collection-search');if(search)search.value='';
    document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===currentFilter));
    document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));
    renderProducts();refreshRemoteProducts();lastRouteWasCollection=true;
    return true;
  }

  const match=/^#best\?(.*)$/.exec(location.hash||'');
  if(!match){if(lastRouteWasCollection&&(currentFilter!=='All'||collectionKind!=='filter')){currentFilter='All';collectionFilter='All';collectionKind='filter';collectionSearch='';visibleProductLimit=10;resetPlpFilters();document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter==='All'));renderProducts();refreshRemoteProducts();}lastRouteWasCollection=false;return false}
  const params=new URLSearchParams(match[1]);const sharedFilter=params.get('filter'),sharedGender=params.get('gender');
  collectionSearch='';visibleProductLimit=10;remoteProducts=null;
  collectionKind='filter';
  if(sharedGender==='Men'||sharedGender==='Women'){currentFilter=sharedGender;collectionFilter=params.get('category')||'All';}
  else{currentFilter=sharedFilter||'All';collectionFilter='All';}
  resetPlpFilters();
  const search=document.querySelector('#collection-search');if(search)search.value='';
  document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===currentFilter));
  document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));
  renderProducts();refreshRemoteProducts();lastRouteWasCollection=true;
  if(scroll)document.querySelector('#best')?.scrollIntoView({behavior:'smooth'});
  return true;
}
try{applyRouteFilter({scroll:true});}catch{ /* shared-link parse is best-effort */ }
window.addEventListener('popstate',()=>applyRouteFilter({scroll:true}));
grid.addEventListener('click',e=>{const heart=e.target.closest('[data-heart]');if(heart){void toggleWishlist(heart.dataset.heart,heart);return}const quick=e.target.closest('[data-quick]');if(quick){const picker=[...grid.querySelectorAll('[data-size-picker]')].find(el=>el.dataset.sizePicker===String(quick.dataset.quick));if(!picker)return;picker.hidden=!picker.hidden;quick.textContent=picker.hidden?'QUICK ADD ＋':'CHOOSE SIZE';return}const add=e.target.closest('[data-add]');if(add){addToCart(add.dataset.add,add.dataset.size);return}});
function openDrawer(id){rememberDrawerFocus();closeMenu();document.querySelector('#overlay').classList.add('show');document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true');d.inert=true});const drawer=document.getElementById(id);drawer.classList.add('open');drawer.setAttribute('aria-hidden','false');drawer.inert=false;document.body.style.overflow='hidden';focusDrawer(drawer)}
function closeDrawers(){document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true');d.inert=true});document.querySelector('#overlay').classList.remove('show');document.body.style.overflow='';const target=drawerReturnFocus;drawerReturnFocus=null;if(target?.isConnected&&target.getClientRects().length)target.focus()}
window.addEventListener('roxr:close-drawers',()=>{if((location.hash||'').startsWith('#/product/'))history.pushState(null,'',location.pathname+location.search);closeDrawers()});
function closeMenu(){document.querySelector('.main-nav')?.classList.remove('show');document.querySelector('#roxr-hamburger')?.setAttribute('aria-expanded','false');document.querySelector('#roxr-hamburger')?.setAttribute('aria-label','Open menu');document.body.classList.remove('menu-open');closeMegaMenus()}
function renderSaved(){const list=document.querySelector('#saved-items');if(!list)return;const items=products.filter(p=>isSaved(p.id));document.querySelector('.saved-count-text').textContent=`(${items.length})`;document.querySelector('#saved-empty')?.classList.toggle('hidden',items.length>0);list.innerHTML=resolvePictureMarkup(items.map(p=>{const available=['S','M','L','XL','XXL'].filter(size=>sizeStock(p,size)>cartQuantityFor(p,size,null));return `<div class="cart-row saved-row"><img data-img-context="wishlist" data-product-id="${escapeHtml(p.id)}" src="${escapeHtml(imageUrl(productImages(p)[0]||p.image,240))}" alt=""/><div><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.tag||p.fit||'ROXR')} · ₹${Number(p.price).toLocaleString('en-IN')}${available.length?` · ${available.join(', ')} available`:' · sold out'}</small><button type="button" data-saved-add="${escapeHtml(p.id)}" ${available.length?'':'disabled'}>ADD TO BAG</button><button type="button" class="remove-item" data-saved-remove="${escapeHtml(p.id)}">REMOVE</button></div><span class="line-price">₹${Number(p.price).toLocaleString('en-IN')}</span></div>`}).join(''));document.querySelectorAll('#roxr-saved-badge').forEach(b=>{b.textContent=String(items.length);b.hidden=items.length===0})}
document.querySelector('#saved-items')?.addEventListener('click',e=>{const add=e.target.closest('[data-saved-add]');if(add){const id=add.dataset.savedAdd;const p=products.find(x=>String(x.id)===String(id));const size=['S','M','L','XL','XXL'].find(s=>sizeStock(p,s)>cartQuantityFor(p,s,null));if(size)addToCart(id,size,(p.colors||[])[0]||'');else showToast('No stock left in this piece.');return}const remove=e.target.closest('[data-saved-remove]');if(remove)void toggleWishlist(remove.dataset.savedRemove,remove)});
document.querySelector('.saved-shop')?.addEventListener('click',closeDrawers);
const requestDrawerClose=()=>window.dispatchEvent(new CustomEvent('roxr:close-drawers'));document.querySelector('#overlay').addEventListener('click',requestDrawerClose);document.querySelectorAll('.close-drawer').forEach(b=>b.addEventListener('click',requestDrawerClose));document.addEventListener('keydown',e=>{if(e.key==='Escape'){requestDrawerClose();return}if(e.key!=='Tab')return;const drawer=document.querySelector('.drawer.open');if(!drawer)return;const items=drawerFocusables(drawer);if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!drawer.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!drawer.contains(document.activeElement))){e.preventDefault();first.focus()}});document.querySelectorAll('.cart-open,.roxr-icon-button.cart-open,#roxr-cart-open,#roxr-nav-cart').forEach(b=>b.addEventListener('click',()=>{renderCart();openDrawer('cart-drawer')}));document.querySelectorAll('.fit-open').forEach(b=>b.addEventListener('click',()=>openDrawer('fit-drawer')));window.addEventListener('roxr:open-fit-calculator',()=>openDrawer('fit-drawer'));document.querySelectorAll('.search-open,.roxr-icon-button.search-open,#roxr-search-open').forEach(b=>b.addEventListener('click',()=>{renderSearchResults();openDrawer('search-drawer');document.querySelector('#search-input').focus()}));document.querySelectorAll('.heart-open').forEach(b=>b.addEventListener('click',()=>{closeMenu();renderSaved();openDrawer('saved-drawer')}));const hamburger=document.querySelector('.menu-toggle')||document.querySelector('.roxr-hamburger')||document.querySelector('#roxr-hamburger');const mainNav=document.querySelector('.main-nav');const setMenuOpen=open=>{mainNav?.classList.toggle('show',open);hamburger?.setAttribute('aria-expanded',String(open));hamburger?.setAttribute('aria-label',open?'Close menu':'Open menu');document.body.classList.toggle('menu-open',open);if(!open)closeMegaMenus()};hamburger?.addEventListener('click',()=>{if(innerWidth<768){openDrawer('mobile-nav-drawer')}else setMenuOpen(!mainNav?.classList.contains('show'))});mainNav?.addEventListener('click',e=>{const toggle=e.target.closest('[data-nav-toggle]');if(toggle){if(toggle.tagName==='A')return;e.preventDefault();e.stopPropagation();const item=toggle.closest('[data-mega-item]');const open=!item.classList.contains('is-open');closeMegaMenus();if(open){item.classList.add('is-open');toggle.setAttribute('aria-expanded','true');item.querySelector('.nav-panel')?.removeAttribute('hidden')}return}if(e.target.closest('a'))setMenuOpen(false)});document.addEventListener('roxr:filter',e=>{if(e.detail&&e.detail.filter)setFilter(e.detail.filter)});document.documentElement.dataset.roxrReady='1';
// Hover / focus mega menus on desktop; tap toggles remain for mobile.
document.querySelectorAll('[data-mega-item]').forEach(item=>{
  const panel=item.querySelector('.nav-panel');if(!panel)return;
  const toggle=item.querySelector('[data-nav-toggle]');
  const show=()=>{if(innerWidth<768)return;document.querySelectorAll('.nav-panel').forEach(other=>{other.hidden=other!==panel});panel.hidden=false;item.classList.add('is-open');toggle?.setAttribute('aria-expanded','true')};
  const hide=()=>{if(!document.querySelector('.main-nav-item.is-open')){panel.hidden=true;toggle?.setAttribute('aria-expanded','false')}};
  item.addEventListener('mouseenter',show);
  item.addEventListener('mouseleave',hide);
  item.addEventListener('focusin',show);
  item.addEventListener('focusout',event=>{if(!item.contains(event.relatedTarget))hide()});
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMegaMenus()});
document.addEventListener('click',e=>{if(!e.target.closest('[data-mega-item]'))closeMegaMenus()});
// Copy-coupon pill in the hero.
(()=>{const pill=document.querySelector('#roxr-hero-code-pill');if(!pill)return;const code=()=>document.querySelector('#roxr-hero-code')?.textContent?.trim();const action=document.querySelector('#roxr-hero-code-action');const reset=()=>{if(action)action.textContent='COPY'};const copy=async text=>{try{await navigator.clipboard.writeText(text);return true}catch{const area=document.createElement('textarea');area.value=text;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';document.body.append(area);area.select();let ok;try{ok=document.execCommand('copy')}catch{ok=false}area.remove();return ok}};pill.addEventListener('click',async()=>{const value=code();if(!value)return;if(action)action.textContent='COPYING…';showToast('Copying coupon code…');const ok=await copy(value);if(action)action.textContent=ok?'COPIED':'COPY FAILED';showToast(ok?'Coupon code copied.':'Copy failed. Select the code manually.');setTimeout(reset,1500)});reset()})();
document.querySelectorAll('.roxr-bottom-nav-item').forEach(item=>item.addEventListener('click',()=>{document.querySelectorAll('.roxr-bottom-nav-item').forEach(other=>{const active=other===item;other.classList.toggle('active',active);if(active)other.setAttribute('aria-current','page');else other.removeAttribute('aria-current')})}));
document.querySelector('#roxr-nav-home')?.addEventListener('click',()=>{setFilter('All');window.scrollTo({top:0,behavior:'smooth'})});
document.querySelector('#roxr-nav-shop')?.addEventListener('click',()=>setFilter('All'));
document.querySelector('#roxr-nav-categories')?.addEventListener('click',()=>openCategorySheet());
// Theme toggle: initial value applied pre-paint in index.html; persist on toggle.
const themeButtons=[...document.querySelectorAll('.roxr-theme-toggle')];
const syncThemeButtons=()=>{const dark=document.documentElement.dataset.roxrTheme==='dark';themeButtons.forEach(b=>{b.setAttribute('aria-pressed',String(dark));b.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme')})};
const setTheme=(theme,persist=true)=>{document.documentElement.dataset.roxrTheme=theme;document.documentElement.style.colorScheme=theme;if(persist){try{localStorage.setItem('roxr-theme',theme)}catch{ /* best-effort */ }}syncThemeButtons()};
themeButtons.forEach(b=>b.addEventListener('click',()=>setTheme(document.documentElement.dataset.roxrTheme==='dark'?'light':'dark')));
syncThemeButtons();
// Default theme is light (see theme-init.js); the toggle is the only switch.
// Mobile category sheet + slide-in drawer (reuse the .drawer overlay/focus system).
// Panels stay inside the React header tree (delegation); rx-ui.css lowers the
// shared overlay below the header stacking context so panels stay clickable.
function openCategorySheet(){openDrawer('mobile-category-sheet')}
document.querySelector('#mobile-nav-drawer')?.addEventListener('click',e=>{
  if(e.target.closest('[data-feature]')){closeDrawers();return}
  if(e.target.closest('[data-mobile-nav-link="new"]')){closeDrawers();setFilter('All');return}
  if(e.target.closest('#mobile-nav-shopall')){openCategorySheet()}
});
function renderCart(){const count=cart.reduce((sum,item)=>sum+Number(item.quantity||1),0);document.querySelector('.cart-count-text').textContent=`(${count})`;document.querySelector('#cart-empty').classList.toggle('hidden',cart.length>0);document.querySelector('#cart-footer').classList.toggle('hidden',cart.length===0);document.querySelector('#cart-items').innerHTML=resolvePictureMarkup(cart.map(item=>{const limit=sizeStock(item.product,item.size);const inCart=cartQuantityFor(item.product,item.size,null);return `<div class="cart-row" data-cart-key="${escapeHtml(item.key)}"><img data-img-context="cart" data-product-id="${escapeHtml(item.product.id)}" src="${escapeHtml(imageUrl(productImages(item.product)[0]||item.product.image,240))}" alt=""/><div><strong>${escapeHtml(item.product.name)}</strong><small>Size ${escapeHtml(item.size)}${item.color?` · Colour ${escapeHtml(item.color)}`:''}</small><div class="cart-qty"><button type="button" data-cart-step="-1" data-cart-key="${escapeHtml(item.key)}" aria-label="Decrease quantity">−</button><span>Qty ${Number(item.quantity)}</span><button type="button" data-cart-step="1" data-cart-key="${escapeHtml(item.key)}" aria-label="Increase quantity" ${inCart>=limit?'disabled':''}>+</button></div><button type="button" class="remove-item" data-remove="${escapeHtml(item.key)}">Remove</button></div><span>₹${(Number(item.product.price)*Number(item.quantity)).toLocaleString('en-IN')}</span></div>`}).join(''));document.querySelector('#cart-subtotal').textContent='₹'+cart.reduce((sum,item)=>sum+Number(item.product.price)*Number(item.quantity),0).toLocaleString('en-IN');document.querySelectorAll('.roxr-badge,#roxr-nav-cart-badge').forEach((b)=>{b.textContent=String(count);b.hidden=count===0})}
document.querySelector('#cart-items').addEventListener('click',e=>{const remove=e.target.closest('[data-remove]');if(remove){cart=cart.filter(i=>i.key!==remove.dataset.remove);saveCart();renderCart();return}const step=e.target.closest('[data-cart-step]');if(step){const item=cart.find(i=>i.key===step.dataset.cartKey);if(!item)return;const delta=Number(step.dataset.cartStep);if(delta>0&&cartQuantityFor(item.product,item.size,null)>=sizeStock(item.product,item.size)){showToast(`Only ${sizeStock(item.product,item.size)} available in ${item.size}.`);return}item.quantity+=delta;if(item.quantity<=0)cart=cart.filter(i=>i!==item);saveCart();renderCart()}});document.querySelector('.cart-shop')?.addEventListener('click',closeDrawers);document.querySelector('.checkout-button')?.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('roxr:checkout')));
const searchCategories=[
  {name:'Men',filter:'Men',terms:['men','mens','streetwear'],image:mensStreetwearHero,sample:p=>p.gender==='Men'},
  {name:'Women',filter:'Women',terms:['women','womens','tops'],image:womensTopsHero,sample:p=>p.gender==='Women'},
  {name:'Shop all tops',filter:'Women',terms:['top','tops','vest'],image:checkVestCategory,sample:p=>p.gender==='Women'},
  {name:'Best sellers',filter:'All',terms:['best seller','bestsellers','favourites'],image:ruffleBlouseCategory,sample:p=>p.badge==='BESTSELLER'},
  {name:'Statement tops',filter:'Women',terms:['halter','statement'],image:polkaHalterCategory,sample:p=>p.gender==='Women'},
  {name:'Shirts & blouses',filter:'Women',terms:['blouse','shirt','shirts'],image:yellowTieCategory,sample:p=>/shirt|tee/i.test(`${p.name} ${p.tag}`)},
  {name:'Hoodies',filter:'Hoodie',terms:['hoodie','hoodies'],sample:p=>/hoodie/i.test(`${p.name} ${p.tag}`)},
  {name:'Polos',filter:'Polo',terms:['polo','polos'],sample:p=>/polo/i.test(`${p.name} ${p.tag}`)},
  {name:'New arrivals',filter:'New',terms:['new','arrival','arrivals'],sample:p=>/new|just in|drop/i.test(`${p.name} ${p.badge||''}`)}
];
const searchInput=document.querySelector('#search-input'),searchResults=document.querySelector('#search-results');
function renderSearchResults(){
  const q=searchInput.value.trim().toLowerCase();
  const categories=searchCategories.filter(category=>!q||category.terms.some(term=>term.includes(q)||q.includes(term)));
  const categoryMarkup=categories.length?`<section class="search-category-section"><h3>${q?'CATEGORIES':'SHOP BY CATEGORY'}</h3><div class="search-category-grid">${categories.map(category=>{const sample=products.find(p=>p.published!==false&&category.sample(p))||products.find(p=>p.published!==false);const photo=category.image||(sample?productImages(sample)[0]||sample.image:'');return `<button type="button" class="search-category" data-search-category="${escapeHtml(category.filter)}"><img data-img-context="search-category" src="${escapeHtml(imageUrl(photo,500))}" alt="" loading="lazy"><span>${escapeHtml(category.name)}</span><b aria-hidden="true">↗</b></button>`}).join('')}</div></section>`:'';
  const found=q?products.filter(p=>p.published!==false&&`${p.name} ${p.tag} ${p.fit} ${p.gender} ${p.badge||''}`.toLowerCase().includes(q)):[];
  const productMarkup=found.length?`<section class="search-product-section"><h3>PRODUCTS</h3>${found.map(p=>`<button type="button" class="search-result" data-search-product="${escapeHtml(p.id)}"><img data-img-context="search-result" data-product-id="${escapeHtml(p.id)}" src="${escapeHtml(imageUrl(productImages(p)[0]||p.image,240))}" alt=""/><span><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.tag)} · ₹${Number(p.price).toLocaleString('en-IN')}</small></span><i aria-hidden="true">↗</i></button>`).join('')}</section>`:'';
  searchResults.innerHTML=resolvePictureMarkup(categoryMarkup+productMarkup+(q&&!categories.length&&!found.length?'<p class="fit-intro">No categories or products found. Try “tee”, “hoodie” or “polo”.</p>':''));
}
let searchDebounce;searchInput.addEventListener('input',()=>{clearTimeout(searchDebounce);searchDebounce=setTimeout(renderSearchResults,200)});
const headerSearchInput=document.querySelector('#roxr-header-search-input');
headerSearchInput?.addEventListener('input',()=>{searchInput.value=headerSearchInput.value;clearTimeout(searchDebounce);searchDebounce=setTimeout(renderSearchResults,200)});
searchInput.addEventListener('input',()=>{if(headerSearchInput)headerSearchInput.value=searchInput.value});
headerSearchInput?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();searchInput.value=headerSearchInput.value;renderSearchResults();openDrawer('search-drawer')}});
searchResults.addEventListener('click',e=>{
  const category=e.target.closest('[data-search-category]');
  if(category){closeDrawers();setFilter(category.dataset.searchCategory);return}
  const product=e.target.closest('[data-search-product]');
  if(product){closeDrawers();setFilter('All');window.ROXRStore?.openProduct?.(product.dataset.searchProduct)}
});
document.querySelector('#newsletter').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.currentTarget,button=form.querySelector('button'),note=document.querySelector('#newsletter-note');
  button.disabled=true;button.textContent='JOINING…';note.textContent='';
  try{
    const db=await authClient();const email=form.elements.email.value.trim().toLowerCase();
    const {error}=await db.from('newsletter_subscribers').insert({email,source:'storefront'});
    if(error&&error.code!=='23505')throw error;
    form.reset();note.textContent=error?'You are already on the list.':'You’re on the list. Watch your inbox for new drops.';
  }catch(error){note.textContent=error.message||'Could not subscribe. Please try again.'}
  finally{button.disabled=false;button.textContent='JOIN ↗'}
});
function showToast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}

document.querySelectorAll('#height-input,#weight-input').forEach(input=>input.addEventListener('input',()=>{document.querySelector('#fit-result').hidden=true;document.querySelector('#fit-error').textContent='';}));
document.querySelector('#height-unit').addEventListener('change',e=>{
  const cm=e.target.value==='cm', input=document.querySelector('#height-input');
  input.value=''; input.placeholder=cm?'e.g. 168':'e.g. 5.6';
  document.querySelector('#height-unit-label').textContent=cm?'cm':'feet.inches';
  document.querySelector('#height-help').textContent=cm?'Enter your height in centimetres.':'Enter feet and inches: 5.6 means 5 feet 6 inches; 5.10 means 5 feet 10 inches.';
  document.querySelector('#fit-result').hidden=true; document.querySelector('#fit-error').textContent='';
});
document.querySelector('#estimate-button').addEventListener('click',()=>{
  const input=document.querySelector('#height-input').value.trim();
  const cm=document.querySelector('#height-unit').value==='cm';
  const match=cm?/^\d{2,3}(?:\.\d+)?$/.exec(input):/^(\d)(?:\.(\d{1,2}))?$/.exec(input);
  const feet=match?Number(match[1]):0, inches=match?Number(match[2]||0):-1;
  const height=cm?Number(input):(feet*12+inches)*2.54, weight=Number(document.querySelector('#weight-input').value);
  const error=document.querySelector('#fit-error'), result=document.querySelector('#fit-result');
  if(!match || (!cm && inches>11) || height<120 || height>220 || !Number.isFinite(weight) || weight<30 || weight>220){
    error.textContent=cm?'Enter height from 120 to 220 cm and weight from 30 to 220 kg.':'Enter height in feet.inches (for example 5.6) and weight from 30 to 220 kg. Inches must be 0 to 11.';result.hidden=true;return;
  }
  error.textContent='';
  const ratio=weight/((height/100)**2);
  const bands=[{size:'S',max:20},{size:'M',max:23},{size:'L',max:26},{size:'XL',max:30},{size:'XXL',max:Infinity}];
  document.querySelector('#fit-size').textContent=bands.find(b=>ratio<=b.max).size;
  result.hidden=false; result.scrollIntoView({behavior:'smooth',block:'nearest'});
});
applyStoreSettings();renderProducts();renderCart();renderSaved();
if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const reveal=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');reveal.unobserve(entry.target)}})},{rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('main > section:not(.roxr-hero-banner)').forEach(section=>{section.classList.add('roxr-reveal');reveal.observe(section)})}
// Mobile announcement strip: drift slowly when the messages do not fit.
(()=>{const strip=document.querySelector('.roxr-announcement');if(!strip)return;const reduce=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>strip.classList.toggle('is-marquee',innerWidth<768&&!reduce.matches&&strip.scrollWidth>strip.clientWidth+4);sync();addEventListener('resize',sync,{passive:true});reduce.addEventListener?.('change',sync);new MutationObserver(sync).observe(strip,{childList:true,subtree:true,characterData:true});let last=0;const tick=now=>{if(!document.hidden&&strip.classList.contains('is-marquee')){if(last&&now-last<250)strip.scrollLeft+=((now-last)/1000)*22;if(strip.scrollLeft>=strip.scrollWidth-strip.clientWidth-2)strip.scrollLeft=0}last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick)})();
// Stale-while-revalidate: paint the last good catalogue immediately, then refresh in the background.
let cachedCatalogue=null;
try{const parsedCache=JSON.parse(localStorage.getItem('roxr-product-cache-v2')||'null');
  if(parsedCache&&Array.isArray(parsedCache.rows)&&parsedCache.rows.every(r=>r&&r.id))cachedCatalogue={rows:parsedCache.rows,variants:Array.isArray(parsedCache.variants)?parsedCache.variants:[]};
}catch(error){console.warn('Ignoring unreadable product cache:',error)}
if(cachedCatalogue?.rows?.length){variantCache=cachedCatalogue.variants||[];products=cachedCatalogue.rows.map(row=>fromProductRow(row,variantCache));hydrateCart();renderProducts();renderCart();renderSaved()}
if(backendConfigured&&!products.length)grid.innerHTML='<div class="collection-empty">Loading collection…</div>';
function loadStorefrontData(){if(!backendConfigured)return;(async()=>{
  // Wishlist sync waits for a real auth action (see the roxr:auth-ready listener).
  // Resources load independently: a settings failure must not block products.
  const [settingsResult,productsResult,variantsResult]=await Promise.allSettled([
    restRows('store_settings?select=data&id=eq.storefront'),
    restRows('products?select=id,name,price_paise,compare_at_paise,stock,gender,tag,fit,colors,images,badge,description,slug,published,updated_at,size_chart_category&published=eq.true&order=updated_at.desc'),
    restRows('product_variants?select=product_id,size,stock,reserved'),
  ]);
  if(settingsResult.status==='fulfilled'&&settingsResult.value?.[0])applyStoreSettings(settingsResult.value[0].data);
  if(productsResult.status==='rejected')throw productsResult.reason;
  const data=productsResult.value||[];
  variantCache=variantsResult.status==='fulfilled'?(variantsResult.value||[]):variantCache;
  // Empty DB = honestly empty shop (starter products are demo-only, and the
  // seeded starter ids would otherwise be sold as if real).
  products=data.map(row=>fromProductRow(row,variantCache));
  if(data.length)try{localStorage.setItem('roxr-product-cache-v2',JSON.stringify({rows:data,variants:variantCache,savedAt:Date.now()}))}catch(error){console.warn('Could not cache the catalogue:',error)}
  hydrateCart(); renderProducts(); renderCart(); renderSaved();
  // Collections may have rendered against starter/empty variant data.
  refreshRemoteProducts();
  document.dispatchEvent(new CustomEvent('roxr:products-loaded'));
})().catch(error=>{
  console.error('Could not load storefront data:',error);
  if(backendConfigured&&!products.length){
    grid.innerHTML='<div class="collection-empty">We could not load the collection. Refresh the page to try again.</div>';
  }
  showToast('Could not load the latest collection.');
})}
// The Supabase auth chunk is only fetched once an account action needs it; sync
// the wishlist then instead of on first paint.
let authSynced=false;
window.addEventListener('roxr:auth-ready',event=>{
  const db=event.detail;
  if(authSynced||!db)return;
  authSynced=true;
  const sync=user=>{if(user)syncWishlist(db,user).catch(syncError=>console.warn('Could not sync wishlist:',syncError))};
  db.auth.getUser().then(({data})=>sync(data?.user)).catch(()=>{});
  db.auth.onAuthStateChange((_event,session)=>sync(session?.user));
});
// Fetch the live catalogue right away; the starter grid keeps the page usable meanwhile.
loadStorefrontData();
