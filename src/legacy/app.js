import teeFront from '../assets/products/roxr-black-tee-front.png';
import { authClient } from '../lib/auth.js';
import teeBack from '../assets/products/roxr-black-tee-back.png';
import teeDetail from '../assets/products/roxr-black-tee-detail.png';
import heroCampaign from '../assets/roxr-hero-streetwear.png';
import mensStreetwearHero from '../assets/categories/mens-streetwear-hero.jpg';
import womensTopsHero from '../assets/categories/womens-tops-hero.jpg';
import checkVestCategory from '../assets/categories/shop-all-check-vest.jpg';
import ruffleBlouseCategory from '../assets/categories/best-seller-ruffle-blouse.jpg';
import polkaHalterCategory from '../assets/categories/stylish-polka-halter.jpg';
import yellowTieCategory from '../assets/categories/yellow-tie-blouse.jpg';
import seedMenGraphic from '../assets/categories/men-graphic-tee.jpg';
import seedMenHoodie from '../assets/categories/men-black-hoodie.jpg';
import seedMenStreet from '../assets/categories/men-street-fit.jpg';
import seedMenCore from '../assets/categories/men-core-tee.jpg';
import seedMenUrban from '../assets/categories/men-urban-tee.jpg';
import seedMenGreenHoodie from '../assets/categories/men-green-hoodie.jpg';
import seedMenPolo from '../assets/categories/men-polo.jpg';
import seedMenFleece from '../assets/categories/men-hoodie.jpg';
import seedMenCargo from '../assets/categories/men-cargo-joggers-ai.png';
import seedWomenYellow from '../assets/categories/women-yellow-tie.jpg';
import seedWomenRuffle from '../assets/categories/women-ruffle-blouse.jpg';
import seedWomenVest from '../assets/categories/women-check-vest.jpg';
import seedWomenHalter from '../assets/categories/women-polka-halter.jpg';
import seedWomenClassic from '../assets/categories/women-classic-tee.jpg';
import seedWomenCrop from '../assets/categories/women-crop-top.jpg';
import seedWomenOversized from '../assets/categories/women-oversized-tee.jpg';
import seedWomenGold from '../assets/categories/women-hero-ai.jpg';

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
let products=starterProducts;
try{const saved=JSON.parse(localStorage.getItem('roxr-products')||'null');if(Array.isArray(saved)&&saved.length){const savedById=new Map(saved.map(product=>[String(product.id),product]));const seededIds=new Set(starterProducts.map(product=>String(product.id)));products=starterProducts.map(product=>{const existing=savedById.get(String(product.id));if(!existing)return product;const merged={...product,...existing,gender:product.gender};/* Refresh old demo photos while keeping any custom/admin-uploaded images. */if(typeof existing.image==='string'&&/^photo-[\w-]+$/.test(existing.image))merged.image=product.image;return merged}).concat(saved.filter(product=>!seededIds.has(String(product.id))))}}
catch{}
if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) products=[];
const imageUrl=(id,w=1200)=>{const value=String(id||'');const safeId=value==='photo-1625910513413-5fc45e1a40b5'?'photo-1521572163474-6864f9cf17ab':value;if(/^(https?:|\/|data:|blob:)/i.test(safeId))return safeId;return `https://images.unsplash.com/${safeId}?auto=format&fit=crop&w=${w}&q=90`};
const productImages=p=>Array.isArray(p.images)&&p.images.length?p.images.filter(Boolean):p.image?[p.image]:[];
const collectionSlides={Men:['photo-1523398002811-999ca8dec234','photo-1529139574466-a303027c1d8b','photo-1521572163474-6864f9cf17ab'],Women:['photo-1539109136881-3be0616acf4b','photo-1503342217505-b0a15ec3261c','photo-1529139574466-a303027c1d8b']};
let collectionSlideGender='';let collectionSlideIndex=0;let collectionSlideTimer;
let collectionSlideRequest=0;
const preloadImage=src=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(true);image.onerror=()=>resolve(false);image.src=src;if(image.complete)resolve(image.naturalWidth>0)});
async function setCollectionSlide(gender,index,fade=true){const slides=collectionSlides[gender]||[];if(!slides.length)return false;const request=++collectionSlideRequest;const feature=document.querySelector('#collection-feature');const images=[feature?.querySelector('#collection-image-a'),feature?.querySelector('#collection-image-b')];if(!images[0]||!images[1])return false;const next=(index+slides.length)%slides.length;const src=imageUrl(slides[next],2000);if(!await preloadImage(src)||request!==collectionSlideRequest||collectionSlideGender!==gender)return false;const current=images.find(image=>image.classList.contains('active'));const incoming=images.find(image=>image!==current);incoming.src=src;incoming.dataset.slideIndex=String(next);if(!fade||!current){incoming.classList.add('active');current?.classList.remove('active')}else requestAnimationFrame(()=>requestAnimationFrame(()=>{if(request!==collectionSlideRequest)return;incoming.classList.add('active');current.classList.remove('active')}));collectionSlideIndex=next;const label=document.querySelector('#collection-feature-index');if(label)label.textContent=`${String(next+1).padStart(2,'0')} / ${String(slides.length).padStart(2,'0')}`;return true}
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
const demoProduct=products.find(p=>String(p.id)==='1');
if(demoProduct&&productImages(demoProduct).length<2){demoProduct.image=teeFront;demoProduct.images=[teeFront,teeBack,teeDetail];try{localStorage.setItem('roxr-products',JSON.stringify(products))}catch{}}
const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const grid=document.querySelector('#product-grid');let currentFilter='All';let collectionFilter='All';let collectionSearch='';let visibleProductLimit=10;let cart=[];let saved=new Set();let stream=null;let scanSource=null;let posePromise=null;let toastTimer;const isSaved=id=>[...saved].some(value=>String(value)===String(id));
function applyStoreSettings(s={}){if(s.heroTop||s.heroEm)document.querySelector('.hero h1').innerHTML=`${escapeHtml(s.heroTop||'OWN YOUR')}<br/><em>${escapeHtml(s.heroEm||'CHAOS.')}</em>`;if(s.heroSub)document.querySelector('.hero-sub').textContent=s.heroSub;if(s.announcement)document.querySelector('.announcement span:last-child').textContent=s.announcement;if(s.dropNote)document.querySelector('#drop .drop-copy p:not(.eyebrow)').textContent=s.dropNote}
function renderProducts(){
  const isCollection=currentFilter==='Men'||currentFilter==='Women';
  const matches=products.filter(p=>{
    if(p.published===false)return false;
    if(currentFilter==='Men'&&p.gender!=='Men')return false;
    if(currentFilter==='Women'&&p.gender!=='Women')return false;
    const searchable=`${p.tag} ${p.name} ${p.fit} ${p.gender} ${p.badge||''}`.toLowerCase();
    if(currentFilter!=='All'&&!isCollection&&!searchable.includes(currentFilter.toLowerCase()))return false;
    if(isCollection&&collectionFilter!=='All'&&!collectionFilter.toLowerCase().split('|').some(term=>searchable.includes(term.trim())))return false;
    if(isCollection&&collectionSearch&&!searchable.includes(collectionSearch))return false;
    return true;
  });
  const shown=isCollection?matches.slice(0,visibleProductLimit):matches;
  const section=document.querySelector('#best');
  section.classList.toggle('is-gender-filter',isCollection);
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
  const loadMore=document.querySelector('#view-all');
  if(loadMore){loadMore.hidden=!isCollection||shown.length>=matches.length;loadMore.innerHTML='LOAD MORE <span>↓</span>';}
  const previous=document.querySelector('#product-prev'),next=document.querySelector('#product-next');
  if(previous)previous.hidden=isCollection;
  if(next)next.hidden=isCollection;
  if(isCollection){
    document.querySelector('#collection-kicker').textContent=`ROXR ${currentFilter.toUpperCase()} · ${currentFilter==='Men'?'STREET':'URBAN'} DIVISION`;
    document.querySelector('#collection-title').innerHTML=`ROXR ${currentFilter.toUpperCase()}<br/>${currentFilter==='Men'?'STREET':'URBAN'} DIVISION`;
    document.querySelector('#collection-copy').textContent=currentFilter==='Men'?'Streetwear for the everyday. Made to move.':'Streetwear with edge. Made for your own rules.';
    document.querySelector('#products-eyebrow').textContent='THE ROXR COLLECTION';
    document.querySelector('#products-title').innerHTML=`${currentFilter.toUpperCase()} <em>DIVISION.</em>`;
  }else{
    document.querySelector('#products-eyebrow').textContent='THE CROWD FAVOURITES';
    document.querySelector('#products-title').innerHTML='BEST <em>SELLERS.</em>';
  }
  grid.innerHTML=shown.length?shown.map(p=>{const images=productImages(p);const index=(imageIndexes.get(String(p.id))||0)%Math.max(images.length,1);return `<article class="product-card ${p.stock<=0?'out-of-stock':''}" data-product="${escapeHtml(p.id)}"><div class="product-photo"><img class="product-main-image" data-product-image="${escapeHtml(p.id)}" loading="lazy" src="${escapeHtml(imageUrl(images[index]||p.image))}" alt="${escapeHtml(p.name)}"/><span class="product-badge ${p.stock<=0?'':'hidden'}">${p.stock<=0?'OUT OF STOCK':escapeHtml(p.badge)}</span><button class="product-heart ${isSaved(p.id)?'saved':''}" aria-label="${isSaved(p.id)?'Remove':'Save'} ${escapeHtml(p.name)}" data-heart="${escapeHtml(p.id)}">${isSaved(p.id)?'♥':'♡'}</button>${images.length>1?`<div class="product-image-dots" aria-label="Product image ${index+1} of ${images.length}">${images.map((_,i)=>`<button type="button" class="product-image-dot ${i===index?'active':''}" data-image-pick="${escapeHtml(p.id)}" data-image-index="${i}" aria-label="Show image ${i+1}" aria-pressed="${i===index}"></button>`).join('')}</div><button class="product-image-step previous" type="button" data-image-step="-1" data-image-product="${escapeHtml(p.id)}" aria-label="Previous image">‹</button><button class="product-image-step next" type="button" data-image-step="1" data-image-product="${escapeHtml(p.id)}" aria-label="Next image">›</button>`:''}<button class="quick-add" data-quick="${escapeHtml(p.id)}" ${p.stock<=0?'disabled':''}>${p.stock<=0?'SOLD OUT':'QUICK ADD ＋'}</button><div class="size-pick" data-size-picker="${escapeHtml(p.id)}" hidden>${['S','M','L','XL','XXL'].map(s=>`<button data-size="${s}" data-add="${escapeHtml(p.id)}" ${p.stock<=0?'disabled':''}>${s}</button>`).join('')}</div></div><div class="product-info"><div class="product-name-row"><span class="product-name">${escapeHtml(p.name)}</span><span class="product-price">₹${Number(p.price).toLocaleString('en-IN')}</span></div><p class="product-meta">${escapeHtml(p.fit)}</p><div class="product-swatches">${(p.colors||[]).map(c=>`<span class="swatch" style="background:${escapeHtml(c)}" aria-label="Colour option"></span>`).join('')}</div></div></article>`}).join(''):'<div class="collection-empty">No pieces match this selection. Try another filter or search.</div>';
  grid.scrollLeft=0;updateCarouselButtons();
}
const imageIndexes=new Map();
const productImageRequests=new WeakMap();
async function showProductImage(id,index){const p=products.find(item=>String(item.id)===String(id));if(!p)return;const images=productImages(p);if(images.length<2)return;const next=(index+images.length)%images.length;const card=grid.querySelector(`[data-product="${CSS.escape(String(id))}"]`);if(!card)return;const image=card.querySelector('[data-product-image]');if(!image)return;const request=(productImageRequests.get(card)||0)+1;productImageRequests.set(card,request);const src=imageUrl(images[next]);if(!await preloadImage(src)||productImageRequests.get(card)!==request||!card.isConnected)return;image.src=src;imageIndexes.set(String(id),next);card.querySelectorAll('[data-image-pick]').forEach(dot=>{const active=Number(dot.dataset.imageIndex)===next;dot.classList.toggle('active',active);dot.setAttribute('aria-pressed',String(active))});const dots=card.querySelector('.product-image-dots');if(dots)dots.setAttribute('aria-label',`Product image ${next+1} of ${images.length}`)}
function updateCarouselButtons(){const previous=document.querySelector('#product-prev'),next=document.querySelector('#product-next');if(!previous||!next)return;const overflow=grid.scrollWidth>grid.clientWidth+4;previous.hidden=!overflow||grid.scrollLeft<=4;next.hidden=!overflow;previous.disabled=grid.scrollLeft<=4;next.disabled=grid.scrollLeft+grid.clientWidth>=grid.scrollWidth-4}
function moveProductCarousel(direction){const card=grid.querySelector('.product-card');if(!card)return;const gap=parseFloat(getComputedStyle(grid).columnGap||getComputedStyle(grid).gap)||0;grid.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior:'smooth'})}
grid.addEventListener('scroll',updateCarouselButtons,{passive:true});window.addEventListener('resize',updateCarouselButtons);document.querySelector('#product-prev')?.addEventListener('click',()=>moveProductCarousel(-1));document.querySelector('#product-next')?.addEventListener('click',()=>moveProductCarousel(1));
const lookRail=document.querySelector('#full-look-rail');document.querySelectorAll('[data-look-direction]').forEach(button=>button.addEventListener('click',()=>{const card=lookRail?.querySelector('.look-card');if(!card)return;const gap=parseFloat(getComputedStyle(lookRail).gap)||0;lookRail.scrollBy({left:Number(button.dataset.lookDirection)*(card.getBoundingClientRect().width+gap),behavior:'smooth'})}));
grid.addEventListener('click',e=>{const dot=e.target.closest('[data-image-pick]');if(dot){e.preventDefault();e.stopPropagation();showProductImage(dot.dataset.imagePick,Number(dot.dataset.imageIndex));return}const step=e.target.closest('[data-image-step]');if(step){e.preventDefault();e.stopPropagation();showProductImage(step.dataset.imageProduct,(imageIndexes.get(String(step.dataset.imageProduct))||0)+Number(step.dataset.imageStep))}},true);
let cardSwipeStart=null;grid.addEventListener('touchstart',e=>{if(e.touches.length!==1||!e.target.closest('.product-photo')){cardSwipeStart=null;return}cardSwipeStart={x:e.touches[0].clientX,y:e.touches[0].clientY,id:e.target.closest('.product-card')?.dataset.product}},{passive:true});grid.addEventListener('touchend',e=>{if(!cardSwipeStart||!cardSwipeStart.id)return;const dx=e.changedTouches[0].clientX-cardSwipeStart.x,dy=e.changedTouches[0].clientY-cardSwipeStart.y;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.2){const index=imageIndexes.get(String(cardSwipeStart.id))||0;showProductImage(cardSwipeStart.id,index+(dx<0?1:-1))}cardSwipeStart=null},{passive:true});
function setFilter(filter){currentFilter=filter;collectionFilter='All';collectionSearch='';visibleProductLimit=10;const search=document.querySelector('#collection-search');if(search)search.value='';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===filter));document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));renderProducts();document.querySelector('#best').scrollIntoView({behavior:'smooth'});}
function closeMegaMenus(){document.querySelectorAll('[data-mega-item].is-open').forEach(item=>{item.classList.remove('is-open');item.querySelector('[data-nav-toggle]')?.setAttribute('aria-expanded','false')})}
document.querySelectorAll('[data-mega-item]').forEach(item=>{const link=item.querySelector('[data-nav-toggle]');item.addEventListener('pointerenter',()=>{if(matchMedia('(min-width: 621px)').matches){item.classList.add('is-open');link?.setAttribute('aria-expanded','true')}});item.addEventListener('pointerleave',e=>{if(matchMedia('(min-width: 621px)').matches&&!item.contains(e.relatedTarget)){item.classList.remove('is-open');link?.setAttribute('aria-expanded','false')}});item.addEventListener('focusin',()=>{item.classList.add('is-open');link?.setAttribute('aria-expanded','true')});item.addEventListener('focusout',e=>{if(!item.contains(e.relatedTarget)){item.classList.remove('is-open');link?.setAttribute('aria-expanded','false')}});link?.addEventListener('click',e=>{if(!matchMedia('(min-width: 621px)').matches){e.preventDefault();e.stopImmediatePropagation();const opened=item.classList.toggle('is-open');link.setAttribute('aria-expanded',String(opened))}})});
document.querySelectorAll('[data-collection-category]').forEach(link=>link.addEventListener('click',e=>{e.preventDefault();currentFilter=link.dataset.gender||'Men';collectionFilter=link.dataset.collectionCategory||'All';collectionSearch='';visibleProductLimit=10;const search=document.querySelector('#collection-search');if(search)search.value='';document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===currentFilter));document.querySelectorAll('.smart-filter').forEach(b=>b.classList.toggle('active',b.dataset.collectionFilter==='All'));closeMegaMenus();closeMenu();renderProducts();document.querySelector('#best').scrollIntoView({behavior:'smooth'})}));
document.querySelectorAll('[data-filter]').forEach(el=>el.addEventListener('click',e=>{const f=el.dataset.filter;if(!el.classList.contains('filter'))e.preventDefault();setFilter(f)}));
document.querySelectorAll('[data-collection-filter]').forEach(button=>button.addEventListener('click',()=>{collectionFilter=button.dataset.collectionFilter;visibleProductLimit=10;document.querySelectorAll('.smart-filter').forEach(item=>item.classList.toggle('active',item===button));renderProducts()}));
document.querySelector('#collection-search')?.addEventListener('input',event=>{collectionSearch=event.target.value.trim().toLowerCase();visibleProductLimit=10;renderProducts()});
document.querySelector('#view-all')?.addEventListener('click',()=>{if(currentFilter==='Men'||currentFilter==='Women'){visibleProductLimit+=10;renderProducts()}else setFilter('All')});
function addToCart(productId,size,color){const p=products.find(x=>String(x.id)===String(productId));if(!p){showToast('This product is no longer available. Refresh the collection and try again.');return false}if(Number(p.stock)<=0){showToast('This item is currently out of stock.');return false}cart.push({product:p,size,color,key:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`});renderCart();showToast(`${p.name} · size ${size} added to your bag`);const picker=[...grid.querySelectorAll('[data-size-picker]')].find(el=>el.dataset.sizePicker===String(p.id));if(picker)picker.hidden=true;return true}
window.ROXRStore={addToCart,showToast,getProducts:()=>products};
grid.addEventListener('click',e=>{const heart=e.target.closest('[data-heart]');if(heart){const id=heart.dataset.heart;const existing=[...saved].find(x=>String(x)===String(id));existing!==undefined?saved.delete(existing):saved.add(id);renderProducts();return}const quick=e.target.closest('[data-quick]');if(quick){const picker=[...grid.querySelectorAll('[data-size-picker]')].find(el=>el.dataset.sizePicker===String(quick.dataset.quick));if(!picker)return;picker.hidden=!picker.hidden;quick.textContent=picker.hidden?'QUICK ADD ＋':'CHOOSE SIZE';return}const add=e.target.closest('[data-add]');if(add){addToCart(add.dataset.add,add.dataset.size);return}});
function openDrawer(id){closeMenu();document.querySelector('#overlay').classList.add('show');document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true')});const drawer=document.getElementById(id);drawer.classList.add('open');drawer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden'}
function closeDrawers(){document.querySelectorAll('.drawer').forEach(d=>{d.classList.remove('open');d.setAttribute('aria-hidden','true')});document.querySelector('#overlay').classList.remove('show');document.body.style.overflow='';stopCamera()}
function closeMenu(){document.querySelector('.main-nav').classList.remove('show')}
document.querySelector('#overlay').addEventListener('click',closeDrawers);document.querySelectorAll('.close-drawer').forEach(b=>b.addEventListener('click',closeDrawers));document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawers()});document.querySelectorAll('.cart-open').forEach(b=>b.addEventListener('click',()=>{renderCart();openDrawer('cart-drawer')}));document.querySelectorAll('.fit-open').forEach(b=>b.addEventListener('click',()=>openDrawer('fit-drawer')));document.querySelectorAll('.search-open').forEach(b=>b.addEventListener('click',()=>{openDrawer('search-drawer');document.querySelector('#search-input').focus()}));document.querySelectorAll('.heart-open').forEach(b=>b.addEventListener('click',()=>{const names=products.filter(p=>isSaved(p.id)).map(p=>p.name);showToast(names.length?`Saved: ${names.join(', ')}`:'Tap the heart on a product to save it.')}));document.querySelector('.menu-toggle').addEventListener('click',()=>document.querySelector('.main-nav').classList.toggle('show'));document.querySelector('.main-nav').addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
function renderCart(){document.querySelector('.cart-count').textContent=cart.length;document.querySelector('.cart-count-text').textContent=`(${cart.length})`;document.querySelector('#cart-empty').classList.toggle('hidden',cart.length>0);document.querySelector('#cart-footer').classList.toggle('hidden',cart.length===0);document.querySelector('#cart-items').innerHTML=cart.map(item=>`<div class="cart-row"><img src="${imageUrl(productImages(item.product)[0]||item.product.image,240)}" alt=""/><div><strong>${item.product.name}</strong><small>Size ${item.size}${item.color?` · Colour ${item.color}`:''} · ₹${item.product.price.toLocaleString('en-IN')}</small><button data-remove="${item.key}">Remove</button></div><span>₹${item.product.price.toLocaleString('en-IN')}</span></div>`).join('');document.querySelector('#cart-subtotal').textContent='₹'+cart.reduce((s,i)=>s+i.product.price,0).toLocaleString('en-IN')}
document.querySelector('#cart-items').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(b){cart=cart.filter(i=>i.key!==b.dataset.remove);renderCart()}});document.querySelector('.cart-shop').addEventListener('click',closeDrawers);document.querySelector('.checkout-button').addEventListener('click',()=>document.dispatchEvent(new CustomEvent('roxr:checkout')));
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
  const categoryMarkup=categories.length?`<section class="search-category-section"><h3>${q?'CATEGORIES':'SHOP BY CATEGORY'}</h3><div class="search-category-grid">${categories.map(category=>{const sample=products.find(p=>p.published!==false&&category.sample(p))||products.find(p=>p.published!==false);const photo=category.image||(sample?productImages(sample)[0]||sample.image:'');return `<button type="button" class="search-category" data-search-category="${escapeHtml(category.filter)}"><img src="${escapeHtml(imageUrl(photo,500))}" alt="" loading="lazy"><span>${escapeHtml(category.name)}</span><b aria-hidden="true">↗</b></button>`}).join('')}</div></section>`:'';
  const found=q?products.filter(p=>p.published!==false&&`${p.name} ${p.tag} ${p.fit} ${p.gender} ${p.badge||''}`.toLowerCase().includes(q)):[];
  const productMarkup=found.length?`<section class="search-product-section"><h3>PRODUCTS</h3>${found.map(p=>`<button type="button" class="search-result" data-search-product="${escapeHtml(p.id)}"><img src="${escapeHtml(imageUrl(productImages(p)[0]||p.image,240))}" alt=""/><span><b>${escapeHtml(p.name)}</b><small>${escapeHtml(p.tag)} · ₹${Number(p.price).toLocaleString('en-IN')}</small></span><i aria-hidden="true">↗</i></button>`).join('')}</section>`:'';
  searchResults.innerHTML=categoryMarkup+productMarkup+(q&&!categories.length&&!found.length?'<p class="fit-intro">No categories or products found. Try “tee”, “hoodie” or “polo”.</p>':'');
}
searchInput.addEventListener('input',renderSearchResults);
searchResults.addEventListener('click',e=>{
  const category=e.target.closest('[data-search-category]');
  if(category){closeDrawers();setFilter(category.dataset.searchCategory);return}
  const product=e.target.closest('[data-search-product]');
  if(product){closeDrawers();setFilter('All');document.querySelector(`[data-product="${product.dataset.searchProduct}"]`)?.scrollIntoView({behavior:'smooth',block:'center'})}
});
document.querySelector('#newsletter').addEventListener('submit',e=>{e.preventDefault();document.querySelector('#newsletter-note').textContent='Newsletter signup is a preview; connect an email service to subscribe.';e.target.reset()});
function showToast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2800)}

// ROXR Fit Studio: pose landmarks are evaluated locally in the browser. No photo is sent to a server.
const photoInput=document.querySelector('#photo-input'),photoPreview=document.querySelector('#photo-preview'),video=document.querySelector('#camera-video'),canvas=document.querySelector('#scan-canvas'),cameraButton=document.querySelector('#camera-button'),captureButton=document.querySelector('#capture-button'),photoButton=document.querySelector('#photo-button'),placeholder=document.querySelector('.fit-placeholder'),cameraGuide=document.querySelector('.camera-guide');
photoButton.addEventListener('click',()=>photoInput.click());photoInput.addEventListener('change',()=>{const file=photoInput.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){showCameraError('Choose an image file to continue.');return}const reader=new FileReader();reader.onload=()=>{photoPreview.src=reader.result;photoPreview.hidden=false;video.hidden=true;placeholder.hidden=true;cameraGuide.hidden=true;scanSource=photoPreview;document.querySelector('#fit-result').hidden=true;document.querySelector('.fit-tab[data-mode="photo"]').click()};reader.readAsDataURL(file)});
cameraButton.addEventListener('click',async()=>{try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera access is unavailable in this browser. Use the photo option instead.');stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});video.srcObject=stream;video.hidden=false;photoPreview.hidden=true;placeholder.hidden=true;cameraGuide.hidden=false;captureButton.hidden=false;cameraButton.hidden=true;document.querySelector('.fit-tab[data-mode="camera"]').classList.add('active');await video.play();showCameraError('')}catch(err){showCameraError(err.message||'Camera permission was blocked. Upload a photo or enter measurements instead.')}});
captureButton.addEventListener('click',()=>{if(!stream||!video.videoWidth)return;canvas.width=video.videoWidth;canvas.height=video.videoHeight;const ctx=canvas.getContext('2d');ctx.save();ctx.translate(canvas.width,0);ctx.scale(-1,1);ctx.drawImage(video,0,0);ctx.restore();scanSource=canvas;photoPreview.src=canvas.toDataURL('image/jpeg',.88);photoPreview.hidden=false;video.hidden=true;cameraGuide.hidden=true;captureButton.hidden=true;cameraButton.hidden=false;showCameraError('Photo captured on this device. Select “Get my size estimate” to continue.')});
function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}video.srcObject=null;if(!video.hidden){video.hidden=true;cameraGuide.hidden=true;cameraButton.hidden=false;captureButton.hidden=true} }
function showCameraError(text){document.querySelector('#camera-error').textContent=text}
function loadPoseLandmarker(){if(!posePromise)posePromise=(async()=>{const vision=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/+esm');const files=await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm');return vision.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'CPU'},runningMode:'IMAGE',numPoses:1,outputSegmentationMasks:false})})();return posePromise}
function findSize(chest,waist){const chart=[{size:'S',chest:94,waist:78},{size:'M',chest:100,waist:84},{size:'L',chest:106,waist:90},{size:'XL',chest:112,waist:96},{size:'XXL',chest:120,waist:104}];return chart.find(r=>(!chest||chest<=r.chest)&&(!waist||waist<=r.waist))?.size||'XXL'}
async function estimate(){const height=Number(document.querySelector('#height-input').value),weight=Number(document.querySelector('#weight-input').value);const manual=document.querySelector('.fit-tab[data-mode="manual"]').classList.contains('active');let chest=Number(document.querySelector('#chest-input').value)||0,waist=Number(document.querySelector('#waist-input').value)||0,sourceLabel='your entered measurements';if(!height||height<120||height>220||!weight||weight<30||weight>220){showCameraError('Enter height (120–220 cm) and weight (30–220 kg) for a rough size estimate.');return}if(!manual){if(!scanSource){showCameraError('Upload a full-length photo or capture a frame from the live camera first.');return}showCameraError('Analyzing locally in your browser…');try{const detector=await loadPoseLandmarker();const result=detector.detect(scanSource);const points=result.landmarks?.[0];if(!points){showCameraError('We couldn’t find a full-body pose. Try a brighter, full-length photo, or enter chest and waist measurements manually.');return}const p=i=>points[i];const ankleY=Math.max(p(27).y,p(28).y);const topY=Math.min(p(0).y,p(11).y,p(12).y);const frameWidth=scanSource.videoWidth||scanSource.width||photoPreview.naturalWidth,frameHeight=scanSource.videoHeight||scanSource.height||photoPreview.naturalHeight;const bodyPixels=Math.max(ankleY-topY,.2)*frameHeight/.9;const shoulderPx=Math.abs(p(11).x-p(12).x)*frameWidth;const hipPx=Math.abs(p(23).x-p(24).x)*frameWidth;if(!bodyPixels||shoulderPx<5||hipPx<5){showCameraError('Pose landmarks were unclear. Try another full-length image or use manual measurements.');return}const scale=height/bodyPixels;chest=chest||Math.round(shoulderPx*scale*2.35);waist=waist||Math.round(hipPx*scale*2.05);sourceLabel='on-device pose estimate';showCameraError('Pose detected. This is a rough estimate; your image remained on this device.')}catch(err){showCameraError('The on-device pose model could not load. Enter chest and waist measurements below for a size recommendation.');return}}
const bmi=weight/((height/100)**2);if(!chest&&!waist){const bands=[{size:'S',max:20},{size:'M',max:23},{size:'L',max:26},{size:'XL',max:30},{size:'XXL',max:99}];sourceLabel='height and weight only (rough estimate)';document.querySelector('#fit-size').textContent=bands.find(r=>bmi<=r.max)?.size||'XXL';document.querySelector('#fit-result-text').textContent='This broad estimate uses height and weight only; it cannot account for body shape or your preferred fit. Compare the product’s actual garment measurements before choosing.'}else{const size=findSize(chest,waist);document.querySelector('#fit-size').textContent=size;document.querySelector('#fit-result-text').textContent=`Rough estimate from ${sourceLabel}${chest?`, estimated chest ${chest} cm`:''}${waist?` and waist ${waist} cm`:''}. Height and weight help contextualize the estimate. For a relaxed oversized look, consider sizing up.`}document.querySelector('#fit-result').hidden=false;document.querySelector('#fit-result').scrollIntoView({behavior:'smooth',block:'nearest'})}
document.querySelector('#estimate-button').addEventListener('click',estimate);
applyStoreSettings();renderProducts();renderCart();renderSearchResults();
authClient().then(async db=>{
  const settings=await db.from('store_settings').select('data').eq('id','storefront').maybeSingle();
  if(!settings.error && settings.data) applyStoreSettings(settings.data.data);
  const {data,error}=await db.from('products').select('id,data,published').eq('published',true).order('updated_at',{ascending:false});
  if(error) throw error;
  products=data.map(row=>({...row.data,id:row.id,published:row.published}));
  renderProducts(); renderSearchResults();
}).catch(()=>{});
