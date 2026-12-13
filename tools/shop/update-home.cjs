/* Sync index.html static hero, 9-product fallback grid, proof views, ItemList JSON-LD, and copy from catalog.snapshot.json + products-meta.json. */
const publicSlug = slug => (slug === 'cathedral-gothic-arch-t-shirt' ? 'thorn-heart-altar-graphic-tee' : slug);
const fs = require('node:fs');
const path = require('node:path');
const model = require('../../assets/js/pod-shop-model.js');

const root = path.resolve(__dirname, '../..');
const snapshot = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.snapshot.json'), 'utf8'));
const metaConfig = JSON.parse(fs.readFileSync(path.join(__dirname, 'products-meta.json'), 'utf8'));
const products = snapshot.products;
const metaMap = metaConfig.products;
const featuredSlug = metaConfig.featuredSlug;
const JS_VERSION = '20261211ga4c';

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function blackImg(p) {
  const photos = model.colorPhotos(p, 'Black');
  return photos[0] || model.photos(p.images)[0] || '';
}

const featured = products.find(p => p.slug === featuredSlug) || products[0];
const fMeta = metaMap[featured.slug];
const fImg = blackImg(featured);
const moth = products.find(p => p.slug === 'midnight-moth-heavyweight-gothic-graphic-tee') || products[1];
const mMeta = metaMap[moth.slug];
const mImg = blackImg(moth);

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// 1. Meta description / OG / Twitter descriptions
const newDesc = 'Shop 9 original gothic graphic tees on heavyweight 6.1 oz garment-dyed cotton. Explore Thorn Heart, Midnight Moth, Cathedral, and more in Black, Navy, Graphite, and White.';
html = html.replace(/content="Shop original gothic graphic tees for everyday dark outfits\. Explore Silent Chaos and Thorn Heart, check your fit, and order with secure checkout\."/g, `content="${newDesc}"`);

// 2. ItemList JSON-LD
const itemList = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  '@id': 'https://apocalypsecloset.com/#catalog',
  itemListElement: products.map((p, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: p.name,
    url: `https://apocalypsecloset.com/products/${publicSlug(p.slug)}/`
  }))
};
html = html.replace(
  /(<script id="ac-product-schema" type="application\/ld\+json">)[\s\S]*?(<\/script>)/,
  (_, a, b) => a + JSON.stringify(itemList).replace(/</g, '\\u003c') + b
);

// 3. Hero section (#featured)
const heroHtml = `<section class="ac-store-hero ac-store-hero--shop" id="featured" aria-labelledby="ac-store-heading">
<div id="ac-store-hero-visual" class="ac-store-hero-visual">
<span class="ac-store-hero-mark">DROP 001 / 9 ORIGINAL DESIGNS</span>
<img src="${esc(fImg)}" alt="${esc(fMeta.displayName)} — Black" width="1536" height="2048" fetchpriority="high" decoding="async">
</div>
<div class="ac-store-hero-copy">
<p class="ac-overline">// DROP 001 · THORN HEART</p>
<h1 id="ac-store-heading">GOTHIC GRAPHIC <em>TEES.</em></h1>
<p class="ac-feature-subheading">THORN HEART · ALTAR GRAPHIC TEE</p>
<p class="ac-store-lead">${esc(fMeta.lead)}</p>
<div class="ac-hero-buy-price"><strong id="ac-feature-price">FROM $29.99</strong><span>USD · 4 COLORS · S–4XL</span></div>
<div class="ac-hero-quickbuy" id="choose-size">
<div class="ac-variant-heading"><span>SELECT YOUR FIT</span><a href="#size-guide" data-size-guide="${esc(featured.slug)}" data-size-title="${esc(fMeta.displayName)}">Size guide ↗</a></div>
<div class="ac-hero-buy-actions" hidden>
<label class="ac-variant-field" for="ac-hero-color">COLOR<select id="ac-hero-color" aria-label="Select color for ${esc(fMeta.displayName)}" disabled><option value="">VIEW PRODUCT COLORS</option></select></label>
<label class="ac-variant-field" for="ac-hero-size">SIZE<select id="ac-hero-size" aria-label="Select size for ${esc(fMeta.displayName)}" disabled><option value="">VIEW PRODUCT SIZES</option></select></label>
<button id="ac-hero-add" type="button" disabled>ADD TO BAG ↗</button>
</div>
<p id="ac-hero-buy-status" class="ac-hero-buy-status" role="status" aria-live="polite">Loading current sizes and availability…</p>
</div>
<div class="ac-hero-shop-links">
<a id="ac-hero-direct" class="ac-btn" href="/products/${encodeURIComponent(publicSlug(featured.slug))}/" rel="noopener noreferrer">BUY NOW ↗</a>
<a href="#lookbook" hidden>SEE ALL PRODUCT PHOTOS ↘</a>
</div>
<p class="ac-feature-trust">100% ring-spun cotton · 6.1 oz Comfort Colors · Relaxed fit<br><a href="#shop">Browse all 9 original designs ↓</a></p>
<div class="ac-order-summary"><span>Made after you order</span><span>Shipping &amp; taxes shown before payment</span></div>
<p class="ac-order-note">Check your measurements: standard sizing returns are not accepted, subject to mandatory consumer rights. Print error or damage? <a href="https://apocalypse-closet-shop.fourthwall.com/contact" rel="noopener noreferrer">Contact order support</a> within 30 days of delivery with your order number and clear photos. Replacement or refund is reviewed under the <a href="/en/returns.html">returns policy</a>.</p>
</div>
</section>`;
html = html.replace(/<section class="ac-store-hero ac-store-hero--shop" id="featured"[\s\S]*?<\/section>/, heroHtml);

// 4. Static product grid (#ac-product-grid) with all 9 real products
const cardsHtml = products.map(p => {
  const m = metaMap[p.slug];
  const img = blackImg(p);
  return `<article class="ac-product-card ac-static-product"><a class="ac-product-image" href="/products/${encodeURIComponent(publicSlug(p.slug))}/"><img src="${esc(img)}" alt="${esc(m.displayName)} — Black" width="1536" height="2048" loading="lazy" decoding="async"></a><div class="ac-product-body"><p class="ac-product-type">APOCALYPSE CLOSET / ORIGINAL</p><h3 class="ac-product-title"><a href="/products/${encodeURIComponent(publicSlug(p.slug))}/">${esc(m.displayName)}</a></h3><strong class="ac-product-price">FROM $29.99 USD</strong><p>${esc(m.shortSummary)}</p><p>Black / True Navy / Graphite / White · S–4XL ($29.99–$35.99 USD).</p><a class="ac-btn" href="/products/${encodeURIComponent(publicSlug(p.slug))}/">VIEW PRODUCT ↗</a></div></article>`;
}).join('\n');
html = html.replace(
  /<div id="ac-product-grid" class="ac-product-grid[^"]*">[\s\S]*?<\/div>\s*\n<noscript>/,
  `<div id="ac-product-grid" class="ac-product-grid">\n${cardsHtml}\n</div>\n<noscript>`
);

// 5. Artwork proof section (#artwork-proof)
const proofHtml = `<section class="ac-section ac-artwork-proof" id="artwork-proof" aria-labelledby="ac-proof-heading"><div class="ac-section-inner">
<div class="ac-section-head"><div><p class="ac-overline">// THE ART / THE GARMENT</p><h2 id="ac-proof-heading">DARK OUTFITS.<br>YOUR OWN EXPRESSION.</h2></div><p class="ac-section-intro">Start with one graphic tee. Let the artwork lead, then build around it with your own layers and textures.</p></div>
<div class="ac-guide-grid">
<article class="ac-guide-card"><span>01 / ORIGINAL ARTWORK</span><h3>Nine monochrome prints, one language.</h3><p>From Thorn Heart and Midnight Moth to Cathedral, Crowned Skull, and Serpent Blade—every graphic is printed with separate dark-tee and white-tee contrast separation.</p></article>
<article class="ac-guide-card"><span>02 / RELAXED SILHOUETTE</span><h3>Build your layers around the fit.</h3><p>Every tee uses a relaxed unisex fit on heavyweight 6.1 oz, 100% ring-spun Comfort Colors cotton. Compare the garment measurements with a tee you own before choosing a size.</p><a href="#size-guide" data-size-guide="${esc(featured.slug)}" data-size-title="Comfort Colors Heavyweight Tee">CHECK THE SIZE GUIDE ↗</a></article>
<article class="ac-guide-card"><span>03 / YOUR EVERYDAY DARK</span><h3>Wear the artwork your way.</h3><p>Keep the graphic in view with an open overshirt, or pair it with worn textures and a silhouette you already love. You choose how far to take it.</p></article>
</div>
<div class="ac-proof-views">
<figure><a href="/products/${encodeURIComponent(publicSlug(featured.slug))}/"><img src="${esc(fImg)}" alt="${esc(fMeta.displayName)} on a black tee" width="1536" height="2048" loading="lazy" decoding="async"></a><figcaption>Thorn Heart / Stone heart, thorny vines &amp; crypt altar</figcaption></figure>
<figure><a href="/products/${encodeURIComponent(publicSlug(moth.slug))}/"><img src="${esc(mImg)}" alt="${esc(mMeta.displayName)} on a black tee" width="1536" height="2048" loading="lazy" decoding="async"></a><figcaption>Midnight Moth / Night moth, cracked tombstone &amp; candle</figcaption></figure>
<div class="ac-proof-caption"><p class="ac-overline">// FROM THE OFFICIAL DROP</p><p>Product views and garment specifications come directly from our active storefront listings. Every design is printed to order with color-matched light and dark ink versions.</p><a href="#shop">BROWSE ALL 9 DESIGNS ↗</a></div>
</div></div></section>`;
html = html.replace(/<section class="ac-section ac-artwork-proof" id="artwork-proof"[\s\S]*?<\/section>/, proofHtml);

// 6. Lookbook labels & size guide button
html = html.replace(
  'aria-label="Silent Chaos product photographs"',
  `aria-label="${esc(fMeta.displayName)} product photographs"`
);
html = html.replace(
  'data-size-guide="silent-chaos-gothic-angel-graphic-tee-apocalypse-closet">FIND YOUR SIZE ↗</a>',
  `data-size-guide="${esc(featured.slug)}" data-size-title="${esc(fMeta.displayName)}">FIND YOUR SIZE ↗</a>`
);
html = html.replace('alt="Silent Chaos product detail"', `alt="${esc(fMeta.displayName)} product detail"`);

// 7. Size guide description
html = html.replace(
  'Supplier size guide for Silent Chaos and Thorn Heart. These are measurements of the garment laid flat, not your body.',
  'Supplier size guide for our Comfort Colors heavyweight graphic tees (S–4XL). These are measurements of the garment laid flat, not your body.'
);

// 8. Product details & FAQ
html = html.replace(
  '<h3>Silent Chaos / Material &amp; fit</h3><ul><li>100% ring-spun cotton</li><li>Heavyweight 6.1 oz fabric</li><li>Relaxed fit with garment-dyed softness</li><li>Front graphic with original gothic angel artwork</li></ul>',
  '<h3>Comfort Colors / Material &amp; fit</h3><ul><li>100% ring-spun cotton</li><li>Heavyweight 6.1 oz fabric</li><li>Relaxed fit with garment-dyed softness</li><li>Front monochrome graphic across Black, True Navy, Graphite &amp; White</li></ul>'
);
html = html.replace(
  'data-size-guide="silent-chaos-gothic-angel-graphic-tee-apocalypse-closet">garment size chart</a>',
  `data-size-guide="${esc(featured.slug)}" data-size-title="Comfort Colors Heavyweight Tee">garment size chart</a>`
);
html = html.replace(
  '<summary>What is the Silent Chaos tee made from?</summary><p>The product listing specifies 100% ring-spun cotton, heavyweight 6.1 oz fabric and a relaxed fit with garment-dyed softness. Silent Chaos features original gothic angel artwork on the front.</p>',
  '<summary>What are Apocalypse Closet graphic tees made from?</summary><p>All Drop 001 graphic tees are printed on Comfort Colors 100% ring-spun cotton, heavyweight 6.1 oz fabric with a relaxed fit and garment-dyed softness. Each design is printed on the front only with tailored light-ink and dark-ink contrast.</p>'
);

// 9. Final CTA & Footer shop links
html = html.replace(
  'id="ac-final-buy" class="ac-btn" href="/products/silent-chaos-gothic-angel-graphic-tee-apocalypse-closet/" rel="noopener noreferrer"',
  `id="ac-final-buy" class="ac-btn" href="/products/${encodeURIComponent(publicSlug(featured.slug))}/"`
);
html = html.replace(
  `<li><a href="#shop">All products</a></li>\r?\n<li><a href="/#shop">Shop</a></li>\r?\n<li><a href="/products/silent-chaos-gothic-angel-graphic-tee-apocalypse-closet/" rel="noopener noreferrer">Silent Chaos tee</a></li>`,
  `<li><a href="#shop">All 9 graphic tees</a></li>\n<li><a href="/products/thorn-heart-altar-graphic-tee/">Thorn Heart tee</a></li>\n<li><a href="/products/midnight-moth-heavyweight-gothic-graphic-tee/">Midnight Moth tee</a></li>\n<li><a href="/products/cathedral-gothic-arch-t-shirt-2/">Cathedral tee</a></li>`
);

// 10. Cache-bust JS version
html = html.replace(/pod-shop-model\.js\?v=[^"]+/g, `pod-shop-model.js?v=${JS_VERSION}`);
html = html.replace(/pod-shop-home\.js\?v=[^"]+/g, `pod-shop-home.js?v=${JS_VERSION}`);

fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('Updated index.html cleanly.');
