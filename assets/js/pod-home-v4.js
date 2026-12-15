/* Apocalypse Closet — Production Homepage V4
   Preserves Fourthwall live API, persistent bag/checkout, ItemList JSON-LD, and GA4 ecommerce events
   while prioritizing local Studio Pack WebP photography for dark streetwear consistency. */
(function(){
'use strict';

const API = String(window.AC_FOURTHWALL && window.AC_FOURTHWALL.apiBase || '').replace(/\/+$/, '');
const model = window.ACShopModel;
const CHECKOUT_BASE = 'https://shop.apocalypsecloset.com';
const STORAGE_KEY = 'ac_fourthwall_cart_id';

const STUDIO_PACK = {
  'cathedral-gothic-arch-t-shirt': {
    Black: ['/assets/home-drop001/thorn-heart-black.webp', '/assets/home-drop001/thorn-heart-black-womens-fit.webp', true, true],
    White: ['/assets/home-drop001/thorn-heart-white-concrete.webp', '/assets/home-drop001/thorn-heart-white-fit.webp', true, true]
  },
  'midnight-moth-heavyweight-gothic-graphic-tee': {
    Black: ['/assets/home-drop001/midnight-moth-black.webp', '/assets/home-drop001/midnight-moth-black-fit.webp', true, true],
    White: ['/assets/home-drop001/midnight-moth-white-concrete.webp', '/assets/home-drop001/midnight-moth-white-fit.webp', true, true],
    'True Navy': [null, '/assets/home-drop001/midnight-moth-navy-fit.webp', false, true]
  },
  'cathedral-gothic-arch-t-shirt-2': {
    Black: ['/assets/home-drop001/cathedral-black.webp', '/assets/home-drop001/cathedral-black-fit.webp', true, true],
    White: ['/assets/home-drop001/cathedral-white-concrete.webp', '/assets/home-drop001/cathedral-white-fit.webp', true, true]
  },
  'all-seeing-eye-thorn-medallion-tee': {
    Black: ['/assets/home-drop001/all-seeing-eye-black.webp', '/assets/home-drop001/all-seeing-eye-black-womens-fit.webp', true, true],
    White: ['/assets/home-drop001/all-seeing-eye-white-concrete.webp', '/assets/home-drop001/all-seeing-eye-white-fit.webp', true, true],
    'Graphite': [null, '/assets/home-drop001/all-seeing-eye-graphite-fit.webp', false, true]
  },
  'crowned-skull-thorns-roses-t-shirt': {
    Black: ['/assets/home-drop001/crowned-skull-black.webp', '/assets/home-drop001/crowned-skull-black-womens-fit.webp', true, true],
    White: ['/assets/home-drop001/crowned-skull-white-concrete.webp', '/assets/home-drop001/crowned-skull-white-fit.webp', true, true]
  },
  'serpent-blade-coiled-sword-tee': {
    Black: ['/assets/home-drop001/serpent-blade-black.webp', '/assets/home-drop001/serpent-blade-black-fit.webp', true, true],
    White: ['/assets/home-drop001/serpent-blade-white-concrete.webp', '/assets/home-drop001/serpent-blade-white-fit.webp', true, true]
  },
  'ruins-gate-monochrome-print-tee': {
    Black: ['/assets/home-drop001/ruins-gate-black.webp', '/assets/home-drop001/ruins-gate-black-fit.webp', true, true],
    White: ['/assets/home-drop001/ruins-gate-white-concrete.webp', '/assets/home-drop001/ruins-gate-white-fit.webp', true, true]
  },
  'hourglass-ruined-tower-graphic-tee': {
    Black: ['/assets/home-drop001/hourglass-black.webp', '/assets/home-drop001/hourglass-black-womens-fit.webp', true, true],
    White: ['/assets/home-drop001/hourglass-white-concrete.webp', '/assets/home-drop001/hourglass-white-fit.webp', true, true]
  },
  'silence-is-the-loudest-warning-gothic-angel-graphic-tee-2': {
    Black: ['/assets/home-drop001/silent-warning-black.webp', '/assets/home-drop001/silent-warning-black-fit.webp', true, true],
    White: ['/assets/home-drop001/silent-warning-white-concrete.webp', '/assets/home-drop001/silent-warning-white-womens-fit.webp', true, true]
  }
};

const SWATCH_HEX = {
  'Black': '#151515',
  'True Navy': '#1f2b42',
  'Graphite': '#4c4c50',
  'White': '#ece8e0'
};

const grid = document.getElementById('ac-product-grid');
const catalogStatus = document.getElementById('ac-catalog-status');
const bagButton = document.getElementById('ac-cart-button');
const dialog = document.getElementById('ac-cart-dialog');
const cartList = document.getElementById('ac-cart-items');
const subtotal = document.getElementById('ac-cart-subtotal');
const checkout = document.getElementById('ac-checkout-link');
const cartStatus = document.getElementById('ac-cart-status');
const cartRetry = document.getElementById('ac-cart-retry');
const sizeModal = document.getElementById('ac-size-dialog');

const livePhotosBySlug = new Map();
const variantNames = new Map();
const variantPhotos = new Map();
let cartId = '';
let busy = false;
let currentCart = null;
let cartNeedsRefresh = false;

// Hydrate initial static color map embedded in page (works offline & before API responds)
try {
  const seedNode = document.getElementById('ac-home-color-seed');
  if (seedNode) {
    const seed = JSON.parse(seedNode.textContent || '{}');
    Object.keys(seed).forEach(slug => livePhotosBySlug.set(slug, seed[slug]));
  }
} catch (_) {}

function el(tag, cls, txt){
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}
function say(node, txt){ if (node) node.textContent = txt; }
function money(amount, currency){
  const n = Number(amount);
  return Number.isFinite(n)
    ? new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD' }).format(n)
    : '$29.99';
}
function shortName(name){
  return String(name || 'Apocalypse Closet Tee')
    .replace(/\s*\|\s*Apocalypse Closet$/i, '')
    .replace(/\s+Heavyweight\s+Gothic\s+Graphic\s+Tee$/i, ' — Heavyweight Tee')
    .replace(/\s*[–—-]\s*Gothic Angel Graphic Tee$/i, ' — Angel Tee')
    .replace(/Heavyweight Graphic Tee$/i, '— Heavyweight Tee');
}
function readBlogAttr(){
  if (window.ACBlogAttribution && typeof window.ACBlogAttribution.get === 'function') return window.ACBlogAttribution.get();
  const ttl = 2 * 60 * 60 * 1000;
  function read(key){
    try { const x = JSON.parse(sessionStorage.getItem(key) || 'null'); return x && typeof x.path === 'string' && Number.isFinite(x.ts) && Date.now() - x.ts <= ttl ? x : null; }
    catch (_) { return null; }
  }
  const direct = read('ac_blog_attr_v1');
  if (direct) return { from_blog: 'yes', blog_source_path: direct.path, blog_source_slug: direct.slug || '', blog_source_lang: direct.lang || 'en', blog_cta_placement: direct.placement || 'cta' };
  const last = read('ac_last_blog_v1');
  if (last) return { from_blog: 'yes', blog_source_path: last.path, blog_source_slug: last.slug || '', blog_source_lang: last.lang || 'en', blog_cta_placement: 'assisted' };
  return { from_blog: 'no', blog_source_path: '(none)', blog_source_slug: '(none)', blog_source_lang: '(none)', blog_cta_placement: '(none)' };
}
function track(name, payload){
  const isProd = ['apocalypsecloset.com', 'www.apocalypsecloset.com'].includes(location.hostname);
  const debug = /(?:^|[?&])ac_ga_debug=1(?:&|$)/.test(location.search);
  if (!isProd && !debug) return;
  const enriched = Object.assign({}, readBlogAttr(), payload || {});
  if (window.acTrack) window.acTrack(name, enriched);
  else if (isProd && window.gtag) window.gtag('event', name, enriched);
  else if (debug && window.console && console.info) console.info('[AC GA4]', name, enriched);
}

async function api(path, options){
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(API + '/v1' + path, Object.assign({}, options || {}, { signal: controller.signal }));
    if (!res.ok) { const err = new Error('Request failed: ' + res.status); err.status = res.status; throw err; }
    return res.json();
  } finally {
    clearTimeout(timer);
  }
}

// Fabric outlines in the studio photos' 800 x 1000 coordinate system.
const outlines = {
  flat: 'M27 365L158 253Q200 218 335 175Q400 196 463 175Q590 214 646 256L770 365 668 490 632 478 638 842 151 842 158 478 124 490Z',
  tag: 'M12 358L146 178Q165 142 311 86Q400 129 487 86Q615 126 641 156L782 350 661 458 650 450 666 915 120 915 133 455 118 463Z',
  male: 'M145 512L200 341Q215 301 250 282L341 242Q395 307 453 242L550 283Q580 296 599 340L650 511 548 545 558 784 234 785 247 547Z',
  'thorn-heart': 'M163 510L210 355Q221 308 273 289L356 266Q410 325 461 257L551 295 656 465 607 514 554 468 548 646 515 753 543 799 229 805 260 539Z',
  'all-seeing-eye': 'M139 492L206 327Q224 274 349 258Q409 303 462 257Q557 251 587 304L646 474 526 519 557 696 559 811 187 790 221 627 252 515Z',
  hourglass: 'M155 509L214 330Q229 284 342 261Q399 323 451 268L551 303 624 510 535 540 562 826 226 823 260 540Z',
  'crowned-skull': 'M144 505L205 328Q212 295 330 252Q408 307 442 253L537 289 628 494 528 524 555 790 203 795 248 527Z',
  'silent-warning': 'M68 508L132 262Q150 212 298 162Q384 229 491 145L632 184 737 459 595 505 602 744 486 898 388 937 163 934 205 550Z'
};

function studioFilter(color, shape){
  const navy = color === 'True Navy';
  const id = 'studio-' + (navy ? 'navy-' : 'grey-') + shape;
  if (!document.getElementById(id)) {
    const mask = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="none"><path fill="white" d="' + outlines[shape] + '"/></svg>';
    // Map only shadows and midtones, returning to the original print above 96/255.
    const ramps = navy ? [[0,12,27,45,64,80],[4,25,44,59,71,82],[10,43,69,81,86,89]]
                       : [[0,35,66,75,82,89],[0,33,62,71,79,87],[0,34,63,72,80,88]];
    const curves = ramps.map((r,i) => {
      const values = Array.from({length:17}, (_,n) => n < r.length ? r[n]/255 : n/16);
      return '<feFunc' + 'RGB'[i] + ' type="table" tableValues="' + values.join(' ') + '"/>';
    }).join('');
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
      <filter id="${id}" color-interpolation-filters="sRGB" x="0%" y="0%" width="100%" height="100%">
        <feComponentTransfer in="SourceGraphic" result="tone">${curves}</feComponentTransfer>
        <feImage href="data:image/svg+xml,${encodeURIComponent(mask)}" width="100%" height="100%" preserveAspectRatio="none" result="mask"/>
        <feComposite in="tone" in2="mask" operator="in" result="fabric"/>
        <feComposite in="fabric" in2="SourceGraphic" operator="over"/>
      </filter></defs></svg>`);
  }
  return 'url(#' + id + ')';
}

function resolveColorImages(slug, color){
  const studio = STUDIO_PACK[slug] && STUDIO_PACK[slug][color];
  const base = STUDIO_PACK[slug]?.Black;
  if (base && (color === 'True Navy' || color === 'Graphite')) {
    const name = base[0].split('/').pop().replace('-black.webp', '');
    return {
      main: base[0], alt: studio?.[1] || base[1], mainCover: true, altCover: true,
      mainFilter: studioFilter(color, name === 'silent-warning' ? 'tag' : 'flat'),
      altFilter: studio?.[1] ? '' : studioFilter(color, outlines[name] ? name : 'male')
    };
  }
  const fwMap = livePhotosBySlug.get(slug) || {};
  const fw = fwMap[color] || [];
  return {
    main: studio?.[0] || fw[0] || '',
    alt: studio?.[1] || '',
    mainCover: Boolean(studio?.[0] && studio[2]),
    altCover: Boolean(studio?.[1] && studio[3])
  };
}

function applyCardColor(card, color){
  const slug = card.dataset.slug;
  if (!slug) return;
  const imgs = resolveColorImages(slug, color);
  const mainImg = card.querySelector('.v4-img-main');
  const altImg = card.querySelector('.v4-img-alt');
  const media = card.querySelector('.v4-card-media');
  const fitButton = card.querySelector('.v4-fit-toggle');
  const label = card.querySelector('.v4-swatch-name');
  const titleText = card.querySelector('.v4-card-title')?.textContent?.trim() || 'Graphic Tee';
  if (mainImg && imgs.main) {
    mainImg.style.filter = imgs.mainFilter || '';
    mainImg.src = imgs.main;
    mainImg.alt = titleText + ' — ' + color;
    mainImg.classList.toggle('is-cover', imgs.mainCover);
  }
  if (altImg && imgs.alt) {
    altImg.style.filter = imgs.altFilter || '';
    altImg.src = imgs.alt;
    altImg.alt = titleText + ' — ' + color + ' on a model';
    altImg.classList.toggle('is-cover', imgs.altCover);
  } else if (altImg) {
    altImg.removeAttribute('src');
    altImg.alt = '';
  }
  if (altImg) altImg.hidden = !imgs.alt;
  media.classList.toggle('has-fit', Boolean(imgs.alt));
  media.classList.remove('is-fit-view');
  if (fitButton) {
    fitButton.hidden = !imgs.alt;
    fitButton.setAttribute('aria-pressed', 'false');
  }
  if (label) label.textContent = color;
  card.querySelectorAll('.v4-swatch').forEach(btn => {
    const active = btn.dataset.color === color;
    btn.classList.toggle('is-selected', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function bindCardSwatches(card){
  const media = card.querySelector('.v4-card-media');
  const info = card.querySelector('.v4-card-info');
  const title = card.querySelector('.v4-card-title').textContent.trim();
  const button = el('button', 'v4-fit-toggle', 'See it on');
  media.id = 'photo-' + card.dataset.slug;
  button.type = 'button';
  button.setAttribute('aria-controls', media.id);
  button.setAttribute('aria-label', 'See it on: ' + title);
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(media.classList.toggle('is-fit-view')));
  });
  info.append(button);
  card.querySelectorAll('.v4-swatch').forEach(btn => {
    btn.addEventListener('click', () => applyCardColor(card, btn.dataset.color));
  });
  applyCardColor(card, card.querySelector('.v4-swatch.is-selected').dataset.color);
}

if (grid) {
  grid.querySelectorAll('.v4-card').forEach(bindCardSwatches);
}

document.querySelectorAll('[data-global-color]').forEach(pill => {
  pill.addEventListener('click', () => {
    const color = pill.dataset.globalColor;
    document.querySelectorAll('[data-global-color]').forEach(b => b.classList.toggle('is-active', b === pill));
    grid?.querySelectorAll('.v4-card').forEach(card => applyCardColor(card, color));
  });
});

// Mobile menu
const header = document.getElementById('site-header');
const menuBtn = document.getElementById('menu-toggle');
menuBtn?.addEventListener('click', () => {
  const open = header.classList.toggle('is-open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
header?.querySelectorAll('.v4-nav a').forEach(a => a.addEventListener('click', () => {
  header.classList.remove('is-open');
  menuBtn?.setAttribute('aria-expanded', 'false');
}));

// Size Guide Modal
document.querySelectorAll('[data-open-size-guide]').forEach(btn => {
  btn.addEventListener('click', e => {
    if (sizeModal && typeof sizeModal.showModal === 'function') {
      e.preventDefault();
      sizeModal.showModal();
    }
  });
});
document.getElementById('ac-size-close')?.addEventListener('click', () => sizeModal?.close());
sizeModal?.addEventListener('click', e => { if (e.target === sizeModal) sizeModal.close(); });
sizeModal?.querySelectorAll('[data-unit]').forEach(btn => {
  btn.addEventListener('click', () => {
    const unit = btn.dataset.unit;
    sizeModal.querySelectorAll('[data-unit]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    sizeModal.querySelectorAll('[data-table]').forEach(t => { t.hidden = t.dataset.table !== unit; });
  });
});

// Fourthwall Live Catalog Sync (refreshes prices, color photos, JSON-LD, GA4 view_item_list)
function publicProduct(p){ return p && typeof p.slug === 'string' && p.state?.type === 'AVAILABLE' && p.access?.type === 'PUBLIC'; }
function lowestVariant(p){
  const arr = model ? model.available(p) : [];
  if (!arr.length) return null;
  return arr.reduce((a, b) => Number(b.unitPrice.value) < Number(a.unitPrice.value) ? b : a);
}
function registerProduct(p){
  const byColor = {};
  (p.variants || []).forEach(v => {
    variantNames.set(v.id, p.name);
    if (v.sku) variantNames.set(v.sku, p.name);
    const c = model.color(v);
    if (!byColor[c]) {
      const raw = model.colorPhotos(p, c, v);
      byColor[c] = raw.length >= 6 ? raw.filter((_, i) => i !== 1) : raw;
    }
    const studio = STUDIO_PACK[p.slug] && STUDIO_PACK[p.slug][c];
    const thumb = (studio && studio[0]) || (byColor[c] && byColor[c][0]);
    if (thumb) {
      variantPhotos.set(v.id, thumb);
      if (v.sku) variantPhotos.set(v.sku, thumb);
    }
  });
  const knownColors = livePhotosBySlug.get(p.slug) || {};
  const currentColors = Object.fromEntries(Object.entries(byColor).filter(([, photos]) => photos.length));
  livePhotosBySlug.set(p.slug, {...knownColors, ...currentColors});
}

async function syncCatalog(){
  if (!API || !model || !grid) return;
  try {
    const data = await api('/collections/all/products?page=0&size=24');
    const products = Array.isArray(data.results) ? data.results.filter(publicProduct) : [];
    if (!products.length) return;
    products.forEach(p => {
      registerProduct(p);
      const card = grid.querySelector(`.v4-card[data-slug="${CSS.escape(p.slug)}"]`);
      const min = lowestVariant(p);
      if (card && min) {
        say(card.querySelector('.v4-card-price'), money(min.unitPrice.value, min.unitPrice.currency));
      }
    });
    const structured = document.getElementById('ac-product-schema');
    if (structured) {
      structured.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        '@id': 'https://apocalypsecloset.com/#catalog',
        itemListElement: products.map((p, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: p.name,
          url: 'https://apocalypsecloset.com/products/' + encodeURIComponent((p.slug === 'cathedral-gothic-arch-t-shirt' ? 'thorn-heart-altar-graphic-tee' : p.slug)) + '/'
        }))
      });
    }
    say(catalogStatus, 'PRICES IN USD');
    const items = products.map(p => {
      const v = lowestVariant(p);
      return v ? model.ecommerceItem(v, 1, p.name) : null;
    }).filter(Boolean);
    if (items.length) track('view_item_list', { item_list_id: 'home_catalog', item_list_name: 'Home catalog', items });
  } catch (_) {
    // Keep verified static storefront cards and studio photography intact on network errors.
  }
}

// Fourthwall Persistent Shopping Bag
function getStoredCart(){
  try { const v = localStorage.getItem(STORAGE_KEY) || ''; return /^[a-zA-Z0-9-]{1,64}$/.test(v) ? v : ''; }
  catch (_) { return ''; }
}
function storeCart(value){
  cartId = value;
  try { localStorage.setItem(STORAGE_KEY, value); } catch (_) {}
}
function countItems(cart){ return Array.isArray(cart?.items) ? cart.items.reduce((n, i) => n + Number(i.quantity || 0), 0) : 0; }
function updateBagCount(cart){ say(bagButton, 'BAG (' + countItems(cart) + ')'); }
function cleanCartName(v){
  const mapped = variantNames.get(v.id) || (v.sku && variantNames.get(v.sku));
  if (mapped) return shortName(mapped);
  const cleaned = String(v.name || 'Apocalypse Closet item')
    .replace(/\s*-\s*(Dark|Light)(?=\s*-|\s*$)/gi, '')
    .replace(/\s*-\s*[^-]+,\s*(XXS|XS|S|M|L|XL|2XL|3XL|4XL|5XL|One\s*Size)\s*$/i, '')
    .trim();
  return shortName(cleaned || 'Apocalypse Closet item');
}
function displayCart(cart){
  if (!model || !cartList) return;
  currentCart = cart;
  cartNeedsRefresh = false;
  if (cartRetry) cartRetry.hidden = true;
  updateBagCount(cart);
  cartList.replaceChildren();
  model.cartItems(cart).forEach(item => {
    const v = item.variant, q = Number(item.quantity || 0);
    if (!v) return;
    const li = el('li');
    const details = el('div', 'ac-cart-item-details');
    const src = variantPhotos.get(v.id) || (v.sku && variantPhotos.get(v.sku)) || model.photos(v.images)[0];
    const name = cleanCartName(v);
    if (src) {
      const img = el('img', 'ac-cart-photo');
      img.src = src; img.alt = name + ' — ' + model.color(v);
      img.width = 68; img.height = 85;
      li.append(img);
    } else li.classList.add('ac-cart-no-photo');
    details.append(el('strong', '', name), el('div', 'ac-cart-variant', [model.color(v), model.size(v)].join(' / ')));
    const controls = el('div', 'ac-cart-quantity');
    const stepper = el('div', 'ac-qty-stepper');
    const dec = el('button', '', '−'); dec.type = 'button'; dec.disabled = q <= 1; dec.setAttribute('aria-label', 'Decrease quantity');
    const val = el('span', 'ac-qty-value', String(q));
    const inc = el('button', '', '+'); inc.type = 'button'; inc.disabled = q >= 99; inc.setAttribute('aria-label', 'Increase quantity');
    dec.addEventListener('click', () => { if (q > 1) changeCart(item, q - 1); });
    inc.addEventListener('click', () => { if (q < 99) changeCart(item, q + 1); });
    stepper.append(dec, val, inc);
    const remove = el('button', 'ac-cart-remove', 'Remove'); remove.type = 'button';
    remove.addEventListener('click', () => changeCart(item, 0));
    controls.append(stepper, remove);
    details.append(controls);
    li.append(details, el('span', 'ac-cart-item-price', money(Number(v.unitPrice?.value || 0) * q, v.unitPrice?.currency || 'USD')));
    cartList.append(li);
  });
  say(subtotal, money(model.total(cart), 'USD'));
  if (checkout) {
    checkout.href = CHECKOUT_BASE + '/checkout/?' + new URLSearchParams({ cartCurrency: 'USD', cartId: cart.id || '' }).toString();
    checkout.hidden = !cart.id || !countItems(cart);
  }
  say(cartStatus, countItems(cart) ? 'Shipping and applicable taxes are calculated at checkout.' : 'Your bag is empty. Pick a tee to get started.');
}
async function changeCart(item, quantity){
  if (busy) return;
  const id = cartId || getStoredCart();
  if (!id) return;
  busy = true;
  checkout?.setAttribute('aria-disabled', 'true');
  cartList?.querySelectorAll('button').forEach(n => n.disabled = true);
  say(cartStatus, 'UPDATING BAG…');
  try {
    const action = quantity === 0 ? 'remove' : 'change';
    const payload = { items: [{ variantId: item.variant.id, quantity: quantity === 0 ? Number(item.quantity) : quantity }] };
    await api('/carts/' + encodeURIComponent(id) + '/' + action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const cart = await api('/carts/' + encodeURIComponent(id));
    displayCart(cart);
    const delta = quantity - Number(item.quantity || 0);
    if (delta) track(delta > 0 ? 'add_to_cart' : 'remove_from_cart', Object.assign({ add_source: 'bag_qty' }, model.eventForVariant(item.variant, Math.abs(delta), variantNames.get(item.variant.id))));
  } catch (e) {
    if (model.expired(e)) { storeCart(''); displayCart({ items: [] }); say(cartStatus, 'This bag expired. Add an item to start again.'); }
    else { cartNeedsRefresh = true; if (checkout) checkout.hidden = true; if (cartRetry) cartRetry.hidden = false; say(cartStatus, 'Could not confirm the update. Retry loading your bag.'); }
  } finally {
    busy = false;
    checkout?.removeAttribute('aria-disabled');
    cartList?.querySelectorAll('button').forEach(n => n.disabled = cartNeedsRefresh);
  }
}
async function openCart(){
  if (busy || !dialog) return;
  const stored = cartId || getStoredCart();
  if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
  if (!stored) { displayCart({ items: [] }); return; }
  busy = true;
  if (checkout) checkout.hidden = true;
  if (cartRetry) cartRetry.hidden = true;
  say(cartStatus, 'LOADING BAG…');
  try {
    const cart = await api('/carts/' + encodeURIComponent(stored));
    storeCart(stored);
    displayCart(cart);
    if (countItems(cart) > 0) {
      track('view_cart', {
        currency: 'USD',
        value: model.total(cart),
        items: model.cartItems(cart).filter(i => i.variant).map(i => model.ecommerceItem(i.variant, i.quantity, variantNames.get(i.variant.id)))
      });
    }
  } catch (e) {
    if (model.expired(e)) { storeCart(''); displayCart({ items: [] }); say(cartStatus, 'Your saved bag expired. Add an item to start again.'); }
    else { if (cartRetry) cartRetry.hidden = false; say(cartStatus, 'Connection unavailable. Retry to load your saved bag.'); }
  } finally {
    busy = false;
  }
}

bagButton?.addEventListener('click', openCart);
cartRetry?.addEventListener('click', openCart);
document.getElementById('ac-cart-close')?.addEventListener('click', () => dialog?.close());
document.getElementById('ac-continue-shopping')?.addEventListener('click', () => dialog?.close());
dialog?.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
checkout?.addEventListener('click', e => {
  if (busy || checkout.getAttribute('aria-disabled') === 'true' || !currentCart?.id || !countItems(currentCart)) { e.preventDefault(); return; }
  track('begin_checkout', {
    currency: 'USD',
    value: model.total(currentCart),
    checkout_url: checkout.href,
    transport_type: 'beacon',
    items: model.cartItems(currentCart).filter(i => i.variant).map(i => model.ecommerceItem(i.variant, i.quantity, variantNames.get(i.variant.id)))
  });
});

// Hydrate stored bag count on arrival
const stored = getStoredCart();
if (stored && API && model) {
  api('/carts/' + encodeURIComponent(stored))
    .then(cart => { storeCart(stored); updateBagCount(cart); })
    .catch(e => { if (model.expired(e)) storeCart(''); });
}
syncCatalog();
})();
