/* Apocalypse Closet / Fourthwall POD catalog + cart. Public Cloudflare Worker URL only. */
(function(){
'use strict';
const API = String(window.AC_FOURTHWALL && window.AC_FOURTHWALL.apiBase || '').replace(/\/+$/, '');
const model = window.ACShopModel;
const CHECKOUT_BASE = 'https://shop.apocalypsecloset.com';
const PRODUCT_SLUG = document.body.dataset.productSlug || '';
const FEATURED_SLUG = PRODUCT_SLUG || 'cathedral-gothic-arch-t-shirt';
const STUDIO_SLUGS = new Set([
  'cathedral-gothic-arch-t-shirt',
  'midnight-moth-heavyweight-gothic-graphic-tee',
  'cathedral-gothic-arch-t-shirt-2',
  'all-seeing-eye-thorn-medallion-tee',
  'crowned-skull-thorns-roses-t-shirt',
  'serpent-blade-coiled-sword-tee',
  'ruins-gate-monochrome-print-tee',
  'hourglass-ruined-tower-graphic-tee'
]);
function studioGallery(slug, color, fwUrls){
  const cleanFw = fwUrls.length >= 6 ? fwUrls.filter((_, i) => i !== 1) : fwUrls;
  if (!STUDIO_SLUGS.has(slug)) return cleanFw;
  const base = '/assets/studio-pack/web/' + slug + '/';
  if (color === 'Black') {
    return [base + 'flatlay-black.webp', base + 'editorial.webp', base + 'macro.webp', ...cleanFw.slice(0, 2)];
  }
  if (color === 'White') {
    return [base + 'flatlay-white.webp', ...cleanFw.slice(0, 3), base + 'macro.webp'];
  }
  return [...cleanFw.slice(0, 4), base + 'macro.webp'];
}
function studioLookbook(slug, color, fwUrls){
  const cleanFw = fwUrls.length >= 6 ? fwUrls.filter((_, i) => i !== 1) : fwUrls;
  if (!STUDIO_SLUGS.has(slug)) return cleanFw;
  const base = '/assets/studio-pack/web/' + slug + '/';
  return [base + 'editorial.webp', base + 'flatlay-black.webp', base + 'macro.webp', base + 'flatlay-white.webp', ...(cleanFw[0] ? [cleanFw[0]] : [])];
}
const productPath = slug => '/products/'+encodeURIComponent((slug === 'cathedral-gothic-arch-t-shirt' ? 'thorn-heart-altar-graphic-tee' : slug))+'/';
const grid = document.querySelector('#ac-product-grid');
const status = document.querySelector('#ac-catalog-status');
const heroVisual = document.querySelector('#ac-store-hero-visual');
const heroPrice = document.querySelector('#ac-feature-price');
const heroSize = document.querySelector('#ac-hero-size');
const heroColor = document.querySelector('#ac-hero-color');
const heroAdd = document.querySelector('#ac-hero-add');
const heroStatus = document.querySelector('#ac-hero-buy-status');
const bagButton = document.querySelector('#ac-cart-button');
const dialog = document.querySelector('#ac-cart-dialog');
const cartList = document.querySelector('#ac-cart-items');
const subtotal = document.querySelector('#ac-cart-subtotal');
const checkout = document.querySelector('#ac-checkout-link');
const cartStatus = document.querySelector('#ac-cart-status');
const mobileToggle = document.querySelector('.ac-menu-toggle');
const nav = document.querySelector('#ac-primary-nav');
const lookbook = document.querySelector('#lookbook');
const lookbookGallery = document.querySelector('#ac-lookbook-gallery');
const lightbox = document.querySelector('#ac-image-lightbox');
const lightboxImg = document.querySelector('#ac-lightbox-image');
const lightboxCounter = document.querySelector('#ac-lightbox-count');
const mobileBuy = document.querySelector('#ac-mobile-buy');
const mobileAdd = document.querySelector('#ac-mobile-add');
const photoStage = document.querySelector('#ac-photo-stage');
const photoZoom = document.querySelector('#ac-photo-zoom');
let lightboxImages = [];
let lightboxIndex = 0;
let mainPhotoIndex = 0;
let photoOpener = null;
const storageKey = 'ac_fourthwall_cart_id';
let cartId = '';
let busy = false;
let currentCart = null;
let cartNeedsRefresh = false;
let featuredProduct = null;
const variantNames = new Map();
const variantPhotos = new Map();
const viewedProducts = new Set();
if(!grid || !dialog || !bagButton || !API || !model) return;
function readBlogAttr(){
  if(window.ACBlogAttribution&&typeof window.ACBlogAttribution.get==='function')return window.ACBlogAttribution.get();
  const ttl=2*60*60*1000;
  function read(key){
    try{const x=JSON.parse(sessionStorage.getItem(key)||'null');return x&&typeof x.path==='string'&&Number.isFinite(x.ts)&&Date.now()-x.ts<=ttl?x:null;}catch(_){return null;}
  }
  const direct=read('ac_blog_attr_v1');
  if(direct)return {from_blog:'yes',blog_source_path:direct.path,blog_source_slug:direct.slug||'',blog_source_lang:direct.lang||'en',blog_cta_placement:direct.placement||'cta'};
  const last=read('ac_last_blog_v1');
  if(last)return {from_blog:'yes',blog_source_path:last.path,blog_source_slug:last.slug||'',blog_source_lang:last.lang||'en',blog_cta_placement:'assisted'};
  return {from_blog:'no',blog_source_path:'(none)',blog_source_slug:'(none)',blog_source_lang:'(none)',blog_cta_placement:'(none)'};
}
function track(name,payload){
  const isProd=['apocalypsecloset.com','www.apocalypsecloset.com'].includes(location.hostname);
  const debug=/(?:^|[?&])ac_ga_debug=1(?:&|$)/.test(location.search);
  if(!isProd&&!debug)return;
  const enriched=Object.assign({},readBlogAttr(),payload||{});
  if(window.acTrack)window.acTrack(name,enriched);
  else if(isProd&&window.gtag)window.gtag('event',name,enriched);
  else if(debug&&window.console&&console.info)console.info('[AC GA4]',name,enriched);
}
function say(element, value){ if(element) element.textContent=value; }
function money(amount,currency){const n=Number(amount);return Number.isFinite(n) ? new Intl.NumberFormat('en-US',{style:'currency',currency:currency||'USD'}).format(n):'Price at checkout';}
function purchaseRoute(ready){
  const direct=document.querySelector('#ac-hero-direct');
  const final=document.querySelector('#ac-final-buy');
  if(direct){
    direct.classList.toggle('ac-btn',!ready);
    direct.classList.toggle('ac-direct-secondary',ready);
    say(direct,ready?'View product ↗':'BUY NOW ↗');
  }
  if(final && PRODUCT_SLUG){
    final.href=ready?'#choose-size':productPath(FEATURED_SLUG);
    say(final,ready?'CHOOSE YOUR SIZE ↗':'BUY NOW ↗');
    final.toggleAttribute('data-return-to-buy',ready);
  }
}
document.addEventListener('click',event=>{
  const link=event.target.closest('[data-return-to-buy]');
  if(!link)return;
  const choice=document.querySelector('.ac-hero-buy-actions input[type="radio"]:checked') || document.querySelector('.ac-hero-buy-actions input[type="radio"]');
  if(choice){requestAnimationFrame(()=>choice.focus({preventScroll:true}));}
});
function errorFallback(message){
  purchaseRoute(false);
  say(status,message || 'Live options are temporarily unavailable. Please reload this page to try again.');
  // Preserve the verified static catalog when the live API cannot connect.
  if(grid.querySelector('.ac-static-product')) return;
  grid.replaceChildren();
  const box=document.createElement('div');box.className='ac-collection-fallback';
  const h=document.createElement('strong');h.textContent='THORN HEART — ALTAR GRAPHIC TEE';
  const p=document.createElement('p');p.textContent='Shop Drop 001 while our live catalog reconnects.';
  const a=document.createElement('a');a.className='ac-btn';a.href=productPath(FEATURED_SLUG);a.textContent='VIEW THE PRODUCT';
  box.append(h,p,a);grid.appendChild(box);
}
async function api(path, options){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(API+'/v1'+path,{...(options||{}),signal:controller.signal});
    if(!response.ok){const error=new Error('Request failed: '+response.status);error.status=response.status;throw error;}
    return response.json();
  }finally{clearTimeout(timer);}
}
function publicProduct(p){return p && typeof p.slug==='string' && p.state?.type==='AVAILABLE' && p.access?.type==='PUBLIC';}
function variants(p){
  return model.available(p);
}
function lowest(p){
  const arr=variants(p);
  if(!arr.length) return null;
  return arr.reduce((a,b)=>Number(b.unitPrice.value)<Number(a.unitPrice.value)?b:a);
}
function imageUrl(p){
  const value=(p.images||[]).find(i=>i&&typeof i.url==='string'&&/^https:\/\//.test(i.url));
  return value?.url||'';
}
function productPhotos(product){
  return (Array.isArray(product?.images)?product.images:[])
    .filter(im=>im && typeof im.url==='string' && /^https:\/\//.test(im.url))
    .filter((im,i,arr)=>arr.findIndex(other=>other.url===im.url)===i)
    .map(im=>im.url);
}
function showLightbox(index){
  if(!lightbox || !lightboxImages.length) return;
  resetPhotoZoom();
  lightboxIndex = (index + lightboxImages.length) % lightboxImages.length;
  lightboxImg.src = lightboxImages[lightboxIndex];
  lightboxImg.alt = shortName(featuredProduct?.name)+': product view ' + (lightboxIndex+1);
  say(lightboxCounter,(lightboxIndex+1)+' / '+lightboxImages.length);
  if(!lightbox.open && typeof lightbox.showModal==='function'){
    photoOpener=document.activeElement;
    lightbox.showModal();
  }
}
function resetPhotoZoom(){
  photoStage?.classList.remove('is-zoomed');
  if(photoStage){photoStage.scrollLeft=0;photoStage.scrollTop=0;}
  photoZoom?.setAttribute('aria-pressed','false');say(photoZoom,'Zoom in');
}
function togglePhotoZoom(){
  if(!photoStage)return;
  const zoomed=photoStage.classList.toggle('is-zoomed');
  photoZoom.setAttribute('aria-pressed',String(zoomed));say(photoZoom,zoomed?'Zoom out':'Zoom in');
  if(zoomed){photoStage.scrollLeft=(photoStage.scrollWidth-photoStage.clientWidth)/2;photoStage.scrollTop=(photoStage.scrollHeight-photoStage.clientHeight)/2;}
  else{photoStage.scrollLeft=0;photoStage.scrollTop=0;}
}
function paintProductPhotos(urls,product,color){
  const main=document.querySelector('#ac-main-photo');
  const thumbnails=document.querySelector('#ac-photo-thumbnails');
  if(!main||!thumbnails)return;
  const displayUrls=studioGallery(product?.slug||PRODUCT_SLUG,color,urls);
  lightboxImages=displayUrls;mainPhotoIndex=0;
  function choose(index){
    mainPhotoIndex=index;
    main.querySelector('img,.ac-visual-placeholder')?.remove();
    if(displayUrls[index]){
      const img=el('img');img.src=displayUrls[index];img.alt=product.name+' — '+color+' — view '+(index+1);
      if(displayUrls[index].startsWith('/assets/studio-pack/'))img.className='is-studio-photo';
      img.width=800;img.height=1000;img.decoding='async';main.prepend(img);
    }else main.prepend(el('span','ac-visual-placeholder','PHOTO PENDING — '+color));
    main.disabled=!displayUrls.length;
    thumbnails.querySelectorAll('button').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }
  thumbnails.replaceChildren();
  displayUrls.slice(0,10).forEach((src,index)=>{
    const button=el('button');button.type='button';button.setAttribute('aria-label','Show product photo '+(index+1));
    button.setAttribute('aria-pressed','false');
    const img=el('img');img.src=src;img.alt='';img.width=68;img.height=68;img.decoding='async';
    if(src.startsWith('/assets/studio-pack/'))img.className='is-studio-photo';
    button.append(img);
    button.addEventListener('click',()=>choose(index));thumbnails.append(button);
  });
  thumbnails.hidden=displayUrls.length<2;
  choose(0);
}
function syncMobileBuy(){
  if(!mobileBuy||!mobileAdd)return;
  const available=featuredProduct&&variants(featuredProduct).length>0;
  mobileBuy.hidden=!featuredProduct;
  const v=available?model.variant(featuredProduct,heroColor.value,heroSize.value):null;
  say(document.querySelector('#ac-mobile-price'),heroPrice.textContent);
  say(document.querySelector('#ac-mobile-selection'),v?model.color(v)+' / '+model.size(v):available?'Choose your size':'Currently unavailable');
  say(mobileAdd,busy?'ADDING…':!available?'UNAVAILABLE':v?'ADD TO BAG':'CHOOSE SIZE');
  mobileAdd.disabled=busy||!available;
}
document.querySelector('#ac-main-photo')?.addEventListener('click',()=>showLightbox(mainPhotoIndex));
if(PRODUCT_SLUG){
  const staticPhoto=document.querySelector('#ac-main-photo img');
  if(staticPhoto?.src)lightboxImages=[staticPhoto.src];
}
photoZoom?.addEventListener('click',togglePhotoZoom);
photoStage?.addEventListener('dblclick',togglePhotoZoom);
let swipeStart=null;
photoStage?.addEventListener('touchstart',event=>{
  swipeStart=event.touches.length===1&&!photoStage.classList.contains('is-zoomed')?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;
},{passive:true});
photoStage?.addEventListener('touchmove',event=>{if(event.touches.length!==1)swipeStart=null;},{passive:true});
photoStage?.addEventListener('touchcancel',()=>{swipeStart=null;},{passive:true});
photoStage?.addEventListener('touchend',event=>{
  if(!swipeStart||!event.changedTouches.length)return;
  const dx=event.changedTouches[0].clientX-swipeStart.x,dy=event.changedTouches[0].clientY-swipeStart.y;
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)showLightbox(lightboxIndex+(dx<0?1:-1));
  swipeStart=null;
},{passive:true});
lightbox?.addEventListener('close',()=>{resetPhotoZoom();photoOpener?.focus({preventScroll:true});});
mobileAdd?.addEventListener('click',()=>{
  if(busy||!featuredProduct)return;
  const v=model.variant(featuredProduct,heroColor.value,heroSize.value);
  if(v){heroAdd.dataset.addSource='mobile_bar';heroAdd.click();return;}
  document.querySelector('#choose-size').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});
  document.querySelector('.ac-hero-buy-actions input[type="radio"]:not(:disabled)')?.focus({preventScroll:true});
});
function renderLookbook(product,chosenColor,chosenVariant){
  if(!lookbook || !lookbookGallery) return;
  const rawUrls=model.colorPhotos(product,chosenColor||model.colors(product)[0],chosenVariant);
  const slug=product?.slug||PRODUCT_SLUG;
  const isStudio=STUDIO_SLUGS.has(slug);
  const urls=isStudio?studioLookbook(slug,chosenColor||model.colors(product)[0],rawUrls):(rawUrls.length>=6?rawUrls.filter((_,i)=>i!==1):rawUrls);
  if(urls.length<2){lookbook.hidden=true;document.querySelectorAll('a[href="#lookbook"]').forEach(a=>a.hidden=true);return;}
  const preferred=isStudio?urls.map((_,i)=>i):(urls.length>=12?[0,1,2,4,6]:urls.length>=5?[0,1,2,3,4]:urls.map((_,i)=>i));
  const picks=preferred.filter(i=>i<urls.length).map(i=>urls[i]);
  if(!PRODUCT_SLUG)lightboxImages=picks;
  lookbookGallery.setAttribute('aria-label',shortName(product.name)+' product photographs');
  lookbookGallery.replaceChildren();
  picks.forEach((src,index)=>{
    const button=document.createElement('button');
    button.type='button';button.className='ac-lookbook-shot';
    button.setAttribute('aria-label','Expand '+shortName(product.name)+' product view '+(index+1));
    const photo=document.createElement('img');
    photo.src=src;
    if(src.startsWith('/assets/studio-pack/'))photo.className='is-studio-photo';
    photo.alt=shortName(product.name)+' — product photograph '+(index+1);
    photo.loading=index<2?'eager':'lazy';photo.decoding='async';photo.width=560;photo.height=740;
    const label=document.createElement('span');
    label.className='ac-lookbook-shot-label';
    label.textContent='FRAME 0'+(index+1)+' / '+String(picks.length).padStart(2,'0');
    button.append(photo,label);
    button.addEventListener('click',()=>{
      if(!lightboxImages.includes(src))lightboxImages=[...lightboxImages,src];
      showLightbox(lightboxImages.indexOf(src));
    });
    lookbookGallery.append(button);
  });
  lookbook.hidden=false;document.querySelectorAll('a[href="#lookbook"]').forEach(a=>a.hidden=false);
}
lightbox?.querySelector('#ac-lightbox-close')?.addEventListener('click',()=>lightbox.close());
lightbox?.querySelector('#ac-lightbox-prev')?.addEventListener('click',()=>showLightbox(lightboxIndex-1));
lightbox?.querySelector('#ac-lightbox-next')?.addEventListener('click',()=>showLightbox(lightboxIndex+1));
lightbox?.addEventListener('click',event=>{if(event.target===lightbox)lightbox.close();});
lightbox?.addEventListener('keydown',event=>{
  if(event.key==='ArrowRight'){event.preventDefault();showLightbox(lightboxIndex+1);}
  if(event.key==='ArrowLeft'){event.preventDefault();showLightbox(lightboxIndex-1);}
});
function el(tag, cls, txt){
  const e=document.createElement(tag);
  if(cls)e.className=cls;
  if(txt!==undefined)e.textContent=txt;
  return e;
}
function priceOf(v){return money(v.unitPrice?.value,v.unitPrice?.currency);}
function shortName(name){return String(name||'Apocalypse Closet item').replace(/\s*\|\s*Apocalypse Closet$/i,'').replace('Gothic Angel Graphic Tee','Angel Tee').replace('Gothic Graphic Tee','Graphic Tee');}
function cleanCartName(v){
  const mapped=variantNames.get(v.id)||(v.sku&&variantNames.get(v.sku));
  if(mapped)return shortName(mapped);
  const cleaned=String(v.name||'Apocalypse Closet item')
    .replace(/\s*-\s*(Dark|Light)(?=\s*-|\s*$)/gi,'')
    .replace(/\s*-\s*[^-]+,\s*(XXS|XS|S|M|L|XL|2XL|3XL|4XL|5XL|One\s*Size)\s*$/i,'')
    .trim();
  return shortName(cleaned||'Apocalypse Closet item');
}
function sizeGuideLink(product){
  const a=el('a','ac-size-link','Size guide ↗');
  a.href='#size-guide';
  a.dataset.sizeGuide=product.slug;
  a.dataset.sizeTitle=shortName(product.name);
  return a;
}
function renderSizeChoices(select,product){
  if(!select._choices){
    const field=el('fieldset','ac-size-choices');
    const legend=el('legend','','SIZE');field.append(legend);
    const link=sizeGuideLink(product);field.append(link);
    select.closest('label').hidden=true;select.closest('label').after(field);select.hidden=true;
    select._choices=field;
  }
  const field=select._choices;
  field.querySelectorAll('label').forEach(n=>n.remove());
  [...select.options].filter(o=>o.value).forEach(o=>{
    const label=el('label','ac-size-choice');
    const radio=el('input');radio.type='radio';radio.name='size-'+(select.id||product.id||product.slug);
    radio.value=o.value;radio.checked=select.value===o.value;radio.disabled=select.disabled;
    radio.setAttribute('aria-label',o.value);radio.title=o.textContent;
    const text=el('span','',o.value);label.append(radio,text);field.append(label);
    radio.addEventListener('change',()=>{select.value=radio.value;select.dispatchEvent(new Event('change',{bubbles:true}));});
  });
}
function syncSizeChoices(select){
  select._choices?.querySelectorAll('input').forEach(r=>{r.checked=r.value===select.value;});
}
function registerVariants(product){
  (product.variants||[]).forEach(v=>{
    variantNames.set(v.id,product.name);
    if(v.sku)variantNames.set(v.sku,product.name);
    const col=model.color(v);
    const photos=studioGallery(product.slug,col,model.colorPhotos(product,col,v));
    if(photos[0]){
      variantPhotos.set(v.id,photos[0]);
      if(v.sku)variantPhotos.set(v.sku,photos[0]);
    }
  });
}
// Exact Comfort Colors 1717 garment chart shared across all tees in the collection.
function setupUnits(container){
  const controls=container.querySelector('.ac-unit-switch');if(!controls)return;
  controls.hidden=false;
  const choose=unit=>{
    container.querySelectorAll('[data-measurements]').forEach(n=>n.hidden=n.dataset.measurements!==unit);
    controls.querySelectorAll('[data-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.unit===unit)));
  };
  controls.addEventListener('click',e=>{const b=e.target.closest('[data-unit]');if(b)choose(b.dataset.unit);});choose('cm');
}
const sizeDialog=document.querySelector('#ac-size-dialog');
setupUnits(document.querySelector('#size-guide'));
document.addEventListener('click',event=>{
  const link=event.target.closest('[data-size-guide]');
  if(!link||!sizeDialog?.showModal)return;
  event.preventDefault();
  const copy=document.querySelector('#size-guide .ac-size-content').cloneNode(true);
  copy.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  document.querySelector('#ac-size-dialog-content').replaceChildren(copy);setupUnits(copy);
  const label=(link.dataset.sizeTitle||'GARMENT').toUpperCase();
  say(document.querySelector('#ac-size-dialog-title'),label+' / SIZE GUIDE');
  if(!sizeDialog.open)sizeDialog.showModal();
});
document.querySelector('#ac-size-close')?.addEventListener('click',()=>sizeDialog.close());
sizeDialog?.addEventListener('click',event=>{if(event.target===sizeDialog)sizeDialog.close();});
function fillSizes(select,product,color,preserve){
  const options=model.sizes(product,color);
  const previous=preserve||'';
  select.replaceChildren(new Option('CHOOSE SIZE',''));
  options.forEach(v=>select.add(new Option(model.size(v)+' · '+priceOf(v),model.size(v))));
  if(options.some(v=>model.size(v)===previous))select.value=previous;
  select.disabled=!options.length;
  renderSizeChoices(select,product);
}
function fillColors(select,product){
  select.replaceChildren();
  model.colors(product).forEach(c=>select.add(new Option(c,c)));
  select.disabled=!select.options.length;
}
function paintCardPhotos(media,product,color,variant,eager){
  const photo=media.querySelector('.ac-product-image');
  photo.replaceChildren();
  media.querySelector('.ac-thumb-rail')?.remove();
  const rawUrls=model.colorPhotos(product,color,variant);
  const urls=rawUrls.length>=6?rawUrls.filter((_,i)=>i!==1):rawUrls;
  if(!urls.length){photo.append(el('span','ac-product-image-placeholder','PHOTO PENDING — '+color));return;}
  const img=el('img');img.src=urls[0];img.alt=product.name+' — '+color;img.width=560;img.height=640;img.loading=eager?'eager':'lazy';img.decoding='async';photo.append(img);
  const rail=el('div','ac-thumb-rail');
  urls.slice(0,5).forEach((src,i)=>{
    const b=el('button','ac-thumb'+(i===0?' is-selected':''));b.type='button';
    b.setAttribute('aria-label','Show '+color+' product photograph '+(i+1));b.setAttribute('aria-pressed',String(i===0));
    const mini=el('img');mini.src=src;mini.alt='';mini.width=90;mini.height=100;mini.loading=eager||i<3?'eager':'lazy';mini.decoding='async';b.append(mini);
    b.addEventListener('click',()=>{img.src=src;img.alt=product.name+' — '+color+' view '+(i+1);rail.querySelectorAll('button').forEach(x=>{x.classList.remove('is-selected');x.setAttribute('aria-pressed','false');});b.classList.add('is-selected');b.setAttribute('aria-pressed','true');});rail.append(b);
  });
  if(urls.length>1)media.append(rail);
}
function variantLabel(v){
  const col=v.attributes?.color?.name, size=v.attributes?.size?.name;
  return [col,size].filter(Boolean).join(' / ') || v.attributes?.description || v.name || 'One size';
}
function createCard(p,index){
  registerVariants(p);
  const card=el('article','ac-product-card');
  const media=el('div','ac-product-media');
  const photo=el('a','ac-product-image');
  photo.href=productPath(p.slug);
  photo.setAttribute('aria-label','View '+p.name);media.append(photo);
  const body=el('div','ac-product-body');
  const title=el('h3','ac-product-title');const link=el('a','',shortName(p.name));link.href=photo.href;title.append(link);body.append(title);
  const min=lowest(p),price=el('strong','ac-product-price',min?'FROM '+priceOf(min):'Unavailable');body.append(price);
  body.append(el('p','ac-product-fit',model.colors(p).join(' / ')+' · Made to order'));
  const controls=el('div','ac-variant-controls');
  const colorLabel=el('label','ac-variant-field','COLOR');
  const color=el('select','ac-product-color');color.setAttribute('aria-label','Choose color for '+p.name);colorLabel.append(color);
  const sizeLabel=el('label','ac-variant-field','SIZE');
  const size=el('select','ac-product-size');size.setAttribute('aria-label','Choose size for '+p.name);sizeLabel.append(size);
  controls.append(colorLabel,sizeLabel);body.append(controls);
  const buy=el('button','ac-product-add','ADD TO BAG');buy.type='button';
  const note=el('p','ac-product-status','Choose color and size · Secure checkout');note.setAttribute('role','status');
  fillColors(color,p);fillSizes(size,p,color.value);
  colorLabel.hidden=color.options.length===1;
  function refresh(colorChanged){
    if(colorChanged)fillSizes(size,p,color.value,size.value);
    const v=model.variant(p,color.value,size.value);
    say(price,v?priceOf(v):min?'FROM '+priceOf(min):'Unavailable');
    buy.disabled=!v;
    syncSizeChoices(size);
    paintCardPhotos(media,p,color.value,v,Boolean(colorChanged));
    say(note,!color.options.length?'Currently unavailable':v?'Selected '+color.value+' / '+model.size(v):'Choose a size for '+color.value+'.');
  }
  color.addEventListener('change',()=>refresh(true));
  size.addEventListener('change',()=>refresh(false));
  buy.addEventListener('click',async()=>{
    const v=model.variant(p,color.value,size.value);
    if(!v){say(note,'Please choose color and size.');size.focus();return;}
    await addToCart(v,buy,note,p.name,'card',p.slug);
    buy.disabled=!model.variant(p,color.value,size.value);
  });
  body.append(buy,note);card.append(media,body);refresh(false);return card;
}
function paintCatalog(products){
  const structured=document.getElementById('ac-product-schema');
  if(structured)structured.textContent=JSON.stringify({
    '@context':'https://schema.org',
    '@type':'ItemList',
    '@id':'https://apocalypsecloset.com/#catalog',
    'itemListElement':products.map((p,index)=>({
      '@type':'ListItem',
      'position':index+1,
      'name':p.name,
      'url':'https://apocalypsecloset.com'+productPath(p.slug)
    }))
  });
  grid.replaceChildren(...products.map(createCard));
  grid.classList.toggle('is-single',products.length===1);
  grid.classList.toggle('is-pair',products.length===2);
  say(status,products.length+' LIVE DESIGN'+(products.length===1?'':'S')+' · PRICES IN USD');
  const items=products.map(p=>{const v=lowest(p);return v?model.ecommerceItem(v,1,p.name):null;}).filter(Boolean);
  if(items.length)track('view_item_list',{item_list_id:'home_catalog',item_list_name:'Home catalog',items});
}
function paintHero(product){
  if(!product || !heroSize || !heroColor || !heroAdd)return;
  featuredProduct=product;
  if(!PRODUCT_SLUG){
    const direct=document.querySelector('#ac-hero-direct');
    if(direct)direct.href=productPath(product.slug);
    document.querySelectorAll('#featured [data-size-guide],#lookbook [data-size-guide]').forEach(a=>{
      a.dataset.sizeGuide=product.slug;
      a.dataset.sizeTitle=shortName(product.name);
    });
  }
  if(PRODUCT_SLUG){
    const schema=document.querySelector('#ac-product-detail-schema');
    const url='https://apocalypsecloset.com'+productPath(product.slug);
    if(schema){
      const original=JSON.parse(schema.textContent);
      schema.textContent=JSON.stringify({...model.productSchema(product,url),description:original.description});
    }
  }
  const ready=variants(product).length>0;
  document.querySelector('.ac-hero-buy-actions').hidden=!ready;
  purchaseRoute(ready);
  if(!ready){say(heroPrice,'Currently unavailable');say(heroStatus,'No sizes are currently available. Please check back later.');syncMobileBuy();return;}
  const information=document.querySelector('#ac-product-information');
  if(information && !information.hasAttribute('data-verified-details')){
    information.replaceChildren();
    (Array.isArray(product.additionalInformation)?product.additionalInformation:[]).forEach(info=>{
      const panel=el('div','ac-product-information-panel');panel.append(el('h3','',info.title||'Product details'));
      // Keep upstream text while never attaching upstream HTML or its attributes.
      const parsed=new DOMParser().parseFromString(String(info.bodyHtml||''),'text/html');
      parsed.querySelectorAll('script,style,iframe,object').forEach(n=>n.remove());
      const items=parsed.querySelectorAll('li');
      if(items.length){const list=el('ul');items.forEach(item=>list.append(el('li','',item.textContent)));panel.append(list);}
      else panel.append(el('p','',parsed.body.textContent));
      information.append(panel);
    });
  }
  registerVariants(product);
  if(!viewedProducts.has(product.id||product.slug)){
    const first=lowest(product);
    if(first){viewedProducts.add(product.id||product.slug);track('view_item',model.eventForVariant(first,1,product.name));}
  }
  const previousColor=heroColor.value,previousSize=heroSize.value;
  fillColors(heroColor,product);
  if(model.colors(product).includes(previousColor))heroColor.value=previousColor;
  fillSizes(heroSize,product,heroColor.value,previousSize);
  // Offer URLs must open the exact purchasable color/size, including on reload.
  const requestedID=PRODUCT_SLUG?new URLSearchParams(location.search).get('variant'):null;
  const requested=requestedID?variants(product).find(v=>String(v.id)===requestedID):null;
  if(requested&&!previousSize){
    heroColor.value=model.color(requested);
    fillSizes(heroSize,product,heroColor.value,model.size(requested));
  }
  heroColor.closest("label").hidden=heroColor.options.length===1;
  const min=lowest(product);
  function refresh(colorChanged){
    if(colorChanged)fillSizes(heroSize,product,heroColor.value,heroSize.value);
    const v=model.variant(product,heroColor.value,heroSize.value);
    const urls=model.colorPhotos(product,heroColor.value,v);
    if(PRODUCT_SLUG)paintProductPhotos(urls,product,heroColor.value);
    else{
    heroVisual.querySelectorAll('img,.ac-visual-placeholder').forEach(n=>n.remove());
    if(urls.length){
      const img=el('img');img.src=urls[0];img.alt=product.name+' — '+heroColor.value;
      img.decoding='async';img.fetchPriority='high';img.width=800;img.height=950;heroVisual.append(img);
    }else heroVisual.append(el('div','ac-visual-placeholder','PHOTO PENDING — '+heroColor.value));
    }
    heroAdd.disabled=!v;
    syncSizeChoices(heroSize);
    say(heroPrice,v?priceOf(v):min?'FROM '+priceOf(min):'Unavailable');
    say(heroStatus,!heroColor.options.length?'Currently unavailable. Please check back later.':v?'Selected '+heroColor.value+' / '+model.size(v):'Choose your size for '+heroColor.value+'.');
    renderLookbook(product,heroColor.value,v);
    syncMobileBuy();
  }
  heroColor.onchange=()=>refresh(true);heroSize.onchange=()=>refresh(false);
  heroAdd.onclick=async()=>{
    const addSource=heroAdd.dataset.addSource||'hero';
    delete heroAdd.dataset.addSource;
    const v=model.variant(product,heroColor.value,heroSize.value);
    if(!v){say(heroStatus,'Please choose color and size.');heroSize.focus();return;}
    await addToCart(v,heroAdd,heroStatus,product.name,addSource,product.slug);
    heroAdd.disabled=!model.variant(product,heroColor.value,heroSize.value);
    syncMobileBuy();
  };
  refresh(false);
}

async function loadCatalog(){
  if(PRODUCT_SLUG){
    try{
      const product=await api('/products/'+encodeURIComponent(PRODUCT_SLUG));
      if(!publicProduct(product) || product.slug!==PRODUCT_SLUG)throw new Error('Product unavailable');
      paintHero(product);
    }catch(e){
      say(heroStatus,'Live options are unavailable. Reload this page to try again.');
      document.querySelector('#ac-product-retry')?.removeAttribute('hidden');
    }
    return;
  }
  // Load the featured product immediately: buyers should see real size/price
  // before the rest of the catalog has finished loading.
  const featuredPromise=api('/products/'+encodeURIComponent(FEATURED_SLUG))
    .then(p=>{if(publicProduct(p)){paintHero(p);}return p;})
    .catch(()=>null);
  try{
    const data=await api('/collections/all/products?page=0&size=24');
    const products=Array.isArray(data.results)?data.results.filter(publicProduct):[];
    let featured=await featuredPromise;
    if(!products.length){
      if(!publicProduct(featured))throw new Error('No public product');
      products.push(featured);
    }
    const head=products.find(p=>p.slug===FEATURED_SLUG)||products[0];
    // Prefer the original first tee even if a collection returns products in a new order.
    if(!publicProduct(featured) || featured.slug!==head.slug){
      try{featured=await api('/products/'+encodeURIComponent(head.slug));}
      catch(_){featured=head;}
    }
    paintCatalog(products,featured);
    paintHero(featured);
  }catch(e){
    const featured=await featuredPromise;
    if(publicProduct(featured)){
      paintCatalog([featured],featured);
      paintHero(featured);
      }else{
      errorFallback();
      say(heroStatus,'Live sizes are unavailable. Reload this page to try again.');
    }
  }
}

function getStoredCart(){
  try{const value=localStorage.getItem(storageKey)||'';return /^[a-zA-Z0-9-]{1,64}$/.test(value)?value:'';}
  catch(_){return '';}
}
function storeCart(value){
  cartId=value;
  try{localStorage.setItem(storageKey,value);}catch(_){}
}
function countItems(cart){return Array.isArray(cart.items)?cart.items.reduce((n,i)=>n+Number(i.quantity||0),0):0;}
function cartTotal(cart){return model.total(cart);}
function updateCount(cart){say(bagButton,'BAG ('+countItems(cart)+')');}
function showBag(){if(!dialog.open&&typeof dialog.showModal==='function')dialog.showModal();}
function retryVisible(visible){const b=document.querySelector('#ac-cart-retry');if(b)b.hidden=!visible;}
function displayCart(cart){
  currentCart=cart;
  cartNeedsRefresh=false;
  retryVisible(false);updateCount(cart);cartList.replaceChildren();
  model.cartItems(cart).forEach(item=>{
    const v=item.variant,q=Number(item.quantity||0);if(!v)return;
    const li=el('li','');const details=el('div','ac-cart-item-details');
    const src=model.photos(v.images)[0]||variantPhotos.get(v.id)||(v.sku&&variantPhotos.get(v.sku));
    const displayName=cleanCartName(v);
    if(src){
      const image=el('img','ac-cart-photo');
      image.src=src;image.alt=displayName+' — '+model.color(v);
      image.width=72;image.height=92;image.loading='eager';image.decoding='async';
      li.append(image);
    }else li.classList.add('ac-cart-no-photo');
    details.append(el('strong','',displayName),el('div','ac-cart-variant',[model.color(v),model.size(v)].join(' / ')));
    const controls=el('div','ac-cart-quantity');
    const stepper=el('div','ac-qty-stepper');
    stepper.setAttribute('role','group');
    stepper.setAttribute('aria-label','Quantity for '+displayName+' '+model.color(v)+' '+model.size(v));
    const dec=el('button','','−');dec.type='button';dec.disabled=q<=1;
    dec.setAttribute('aria-label','Decrease quantity for '+displayName);
    const qtyVal=el('span','ac-qty-value',String(q));
    qtyVal.setAttribute('aria-live','polite');
    const inc=el('button','','+');inc.type='button';inc.disabled=q>=99;
    inc.setAttribute('aria-label','Increase quantity for '+displayName);
    dec.addEventListener('click',()=>{if(q>1)changeCart(item,q-1);});
    inc.addEventListener('click',()=>{if(q<99)changeCart(item,q+1);});
    stepper.append(dec,qtyVal,inc);
    const remove=el('button','ac-cart-remove','Remove');remove.type='button';
    remove.setAttribute('aria-label','Remove '+displayName+' '+model.color(v)+' '+model.size(v));
    remove.addEventListener('click',()=>changeCart(item,0));
    controls.append(stepper,remove);
    details.append(controls);
    li.append(details,el('span','ac-cart-item-price',money(Number(v.unitPrice?.value||0)*q,v.unitPrice?.currency||'USD')));
    cartList.append(li);
  });
  say(subtotal,money(cartTotal(cart),'USD'));
  checkout.href=CHECKOUT_BASE+'/checkout/?'+new URLSearchParams({cartCurrency:'USD',cartId:cart.id||''}).toString();
  checkout.hidden=!cart.id||!countItems(cart);
  document.querySelector('#ac-continue-shopping').hidden=false;
  say(cartStatus,countItems(cart)?'Shipping and applicable taxes are calculated at checkout.':'Your bag is empty. Pick a tee to get started.');
}
async function changeCart(item,quantity){
  if(busy)return;const id=cartId||getStoredCart();if(!id)return;
  busy=true;checkout.setAttribute('aria-disabled','true');cartList.querySelectorAll('button,input').forEach(n=>n.disabled=true);say(cartStatus,'UPDATING BAG…');
  try{
    const action=quantity===0?'remove':'change';
    const payload={items:[{variantId:item.variant.id,quantity:quantity===0?Number(item.quantity):quantity}]};
    await api('/carts/'+encodeURIComponent(id)+'/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    const cart=await api('/carts/'+encodeURIComponent(id));displayCart(cart);
    const delta=quantity-Number(item.quantity||0);
    if(delta)track(delta>0?'add_to_cart':'remove_from_cart',Object.assign({add_source:'bag_qty'},model.eventForVariant(item.variant,Math.abs(delta),variantNames.get(item.variant.id))));
  }catch(e){
    if(model.expired(e)){storeCart('');displayCart({items:[]});say(cartStatus,'This bag expired. Add an item to start again.');}
    else{cartNeedsRefresh=true;checkout.hidden=true;retryVisible(true);say(cartStatus,'Could not confirm the update. Your saved bag is kept. Retry loading before making another change.');}
  }finally{busy=false;checkout.removeAttribute('aria-disabled');cartList.querySelectorAll('button,input').forEach(n=>n.disabled=cartNeedsRefresh);}
}
async function newCartWith(variantId){
  const cart=await api('/carts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({currency:'USD',items:[{variantId,quantity:1}]})});
  if(!cart?.id)throw new Error('No cart ID');
  storeCart(cart.id);
  return cart;
}
async function addToCart(variant,button,note,productName,addSource,productSlug){
  const variantId=variant.id;
  if(busy)return;
  busy=true;button.disabled=true;say(note,'ADDING…');
  syncMobileBuy();
  try{
    let cart;
    const stored=cartId||getStoredCart();
    if(stored){
      try{
        await api('/carts/'+encodeURIComponent(stored)+'/add',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:[{variantId,quantity:1}]})});
        cart=await api('/carts/'+encodeURIComponent(stored));
        storeCart(stored);
      }catch(e){
        // Only create a new cart if the old cart is actually expired/missing.
        if(!model.expired(e))throw e;
        cart=await newCartWith(variantId);
      }
    }else cart=await newCartWith(variantId);
    // A create response may omit full cart items, so fetch the current cart.
    if(!Array.isArray(cart.items))cart=await api('/carts/'+encodeURIComponent(cartId));
    displayCart(cart);say(note,'ADDED TO BAG');showBag();
    track('add_to_cart',Object.assign({add_source:addSource||'hero',product_slug:productSlug||PRODUCT_SLUG||featuredProduct?.slug||''},model.eventForVariant(variant,1,productName)));
  }catch(e){say(note,'Could not add item. Please try again.');}
  finally{busy=false;button.disabled=false;syncMobileBuy();}
}
async function openCart(){
  if(busy)return;
  const stored=cartId||getStoredCart();showBag();
  if(!stored){displayCart({items:[]});return;}
  busy=true;checkout.hidden=true;retryVisible(false);say(cartStatus,'LOADING BAG…');
  try{
    const cart=await api('/carts/'+encodeURIComponent(stored));storeCart(stored);displayCart(cart);
    if(countItems(cart)>0){
      track('view_cart',{currency:'USD',value:cartTotal(cart),items:model.cartItems(cart).filter(i=>i.variant).map(i=>model.ecommerceItem(i.variant,i.quantity,variantNames.get(i.variant.id)))});
    }
  }
  catch(e){
    if(model.expired(e)){storeCart('');displayCart({items:[]});say(cartStatus,'Your saved bag expired. Add an item to start again.');}
    else{retryVisible(true);say(cartStatus,'Connection unavailable. Your saved bag is kept. Retry to load its latest contents.');}
  }finally{busy=false;}
}
bagButton.addEventListener('click',openCart);
document.querySelector('#ac-cart-retry')?.addEventListener('click',openCart);
checkout.addEventListener('click',event=>{
  if(busy||checkout.getAttribute('aria-disabled')==='true'||!currentCart?.id||!countItems(currentCart)){event.preventDefault();return;}
  track('begin_checkout',{
    currency:'USD',
    value:cartTotal(currentCart),
    checkout_url:checkout.href,
    transport_type:'beacon',
    items:model.cartItems(currentCart).filter(i=>i.variant).map(i=>model.ecommerceItem(i.variant,i.quantity,variantNames.get(i.variant.id)))
  });
});
document.querySelector('#ac-continue-shopping')?.addEventListener('click',()=>dialog.close());
document.querySelector('#ac-cart-close')?.addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
mobileToggle?.addEventListener('click',()=>{
  const open=nav.classList.toggle('is-open');
  mobileToggle.setAttribute('aria-expanded',String(open));
});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav?.classList.contains('is-open')){nav.classList.remove('is-open');mobileToggle?.setAttribute('aria-expanded','false');mobileToggle?.focus();}});
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('is-open');mobileToggle?.setAttribute('aria-expanded','false');}));
const stored=getStoredCart();
if(stored){
  api('/carts/'+encodeURIComponent(stored)).then(cart=>{storeCart(stored);updateCount(cart);}).catch(e=>{if(model.expired(e))storeCart('');});
}
document.querySelector('#ac-product-retry')?.addEventListener('click',async event=>{
  const button=event.currentTarget;button.hidden=true;
  say(heroStatus,'Loading current options…');
  await loadCatalog();
});
loadCatalog();
})();
