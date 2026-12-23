/* Build all static product pages, legacy redirects, catalog snapshot, and product sitemap. */
const publicSlug = slug => (slug === 'cathedral-gothic-arch-t-shirt' ? 'thorn-heart-altar-graphic-tee' : slug);
const fs = require('node:fs');
const path = require('node:path');
const model = require('../../assets/js/pod-shop-model.js');

const root = path.resolve(__dirname, '../..');
const metaFile = path.join(__dirname, 'products-meta.json');
const snapshotFile = path.join(__dirname, 'catalog.snapshot.json');
const JS_VERSION = '20261211ga4c';
const TODAY = '2026-12-07';

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function publicSnapshot(p) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    state: { type: p.state?.type },
    access: { type: p.access?.type },
    images: model.photos(p.images),
    additionalInformation: p.additionalInformation || [],
    variants: (p.variants || []).map(v => ({
      id: v.id,
      sku: v.sku || '',
      name: v.name,
      stock: { type: v.stock?.type },
      unitPrice: v.unitPrice,
      attributes: { color: { name: model.color(v) }, size: { name: model.size(v) } },
      images: model.photos(v.images)
    }))
  };
}

function primaryPhoto(product) {
  const cols = model.colors(product);
  const preferred = cols.includes('Black') ? 'Black' : cols[0];
  const photos = preferred ? model.colorPhotos(product, preferred) : model.photos(product.images);
  return photos[0] || model.photos(product.images)[0] || 'https://apocalypsecloset.com/assets/img/og-brand-1200x630.webp';
}

function lowestPriceLabel(product) {
  const avail = model.available(product);
  if (!avail.length) return 'FROM $29.99';
  const low = avail.reduce((a, b) => Number(a.unitPrice.value) <= Number(b.unitPrice.value) ? a : b);
  return 'FROM ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: low.unitPrice.currency || 'USD' }).format(low.unitPrice.value);
}

function renderProductPage(product, meta, allProducts, allMeta) {
  const slug = product.slug;
  const url = `https://apocalypsecloset.com/products/${publicSlug(slug)}/`;
  const img = primaryPhoto(product);
  const priceLabel = lowestPriceLabel(product);
  const colorsList = model.colors(product).join(' · ') || 'Black · True Navy · Graphite · White';

  const breadcrumbGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://apocalypsecloset.com/' },
          { '@type': 'ListItem', position: 2, name: 'Shop', item: 'https://apocalypsecloset.com/#shop' },
          { '@type': 'ListItem', position: 3, name: meta.displayName, item: url }
        ]
      },
      {
        '@type': ['Organization', 'OnlineStore'],
        '@id': 'https://apocalypsecloset.com/#organization',
        name: 'Apocalypse Closet',
        url: 'https://apocalypsecloset.com/',
        description: 'Independent graphic apparel project with a made-to-order shop and Vietnamese and English alternative fashion guides.',
        logo: { '@type': 'ImageObject', url: 'https://apocalypsecloset.com/assets/img/logo-512.webp', width: 512, height: 512 },
        email: 'apocalypsecloset@gmail.com',
        sameAs: [
          'https://www.instagram.com/apocalypse.closet/',
          'https://www.pinterest.com/apocalypsecloset/',
          'https://www.tiktok.com/@apocalypse.closet',
          'https://github.com/apocalypsecloset',
          'https://apocalypse-closet-shop.fourthwall.com/'
        ]
      },
      {
        '@type': 'WebSite',
        '@id': 'https://apocalypsecloset.com/#website',
        url: 'https://apocalypsecloset.com/',
        name: 'Apocalypse Closet',
        publisher: { '@id': 'https://apocalypsecloset.com/#organization' },
        inLanguage: ['vi', 'en']
      }
    ]
  };

  const productSchema = {
    ...model.productSchema(product, url),
    description: meta.metaDescription
  };
  const schemaJson = JSON.stringify(productSchema).replace(/</g, '\\u003c');
  const graphJson = JSON.stringify(breadcrumbGraph).replace(/</g, '\\u003c');

  const storyHtml = meta.storyParagraphs.map(p => `<p>${esc(p)}</p>`).join('\n');
  const guideLinksHtml = (meta.guideLinks || [])
    .map(g => `<a href="${esc(g.href)}">${esc(g.label)} ↗</a>`)
    .join(' · ');

  const relatedHtml = (meta.related || [])
    .map(rSlug => {
      const rp = allProducts.find(x => x.slug === rSlug);
      const rm = allMeta[rSlug];
      if (!rp || !rm) return '';
      const rImg = primaryPhoto(rp);
      return `<article class="ac-guide-card"><a href="/products/${encodeURIComponent(publicSlug(rSlug))}/" style="text-decoration:none;display:flex;flex-direction:column;height:100%"><img src="${esc(rImg)}" alt="${esc(rm.displayName)} — Black" width="480" height="600" loading="lazy" decoding="async" style="width:100%;aspect-ratio:4/5;object-fit:contain;background:radial-gradient(circle,#9f978f,#5e5650 65%,#2b2623);padding:8px;margin-bottom:14px"><span>DROP 001 / ORIGINAL</span><h3 style="font-size:24px;margin:8px 0 8px">${esc(rm.displayName)}</h3><p style="margin-bottom:14px">${esc(rm.shortSummary)}</p><b>VIEW TEE ↗</b></a></article>`;
    })
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<script>window.dataLayer=window.dataLayer||[];window['ga-disable-G-452MPHT894']=true;window.gtag=function(){if(arguments[0]==='consent')window.dataLayer.push(arguments)};window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});window.__acConsentDefault=true;</script>
<script defer src="/assets/js/privacy-consent.5a5fe9044fa5.js"></script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="index, follow, max-image-preview:large">
<meta name="google-site-verification" content="google209e25d9de6b2414">
<meta name="p:domain_verify" content="9f119494f51e0fb3070c74a60326a6da">
<title>${esc(meta.metaTitle)}</title>
<meta name="description" content="${esc(meta.metaDescription)}">
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="en" href="${esc(url)}">
<link rel="alternate" hreflang="x-default" href="${esc(url)}">
<meta property="og:site_name" content="Apocalypse Closet">
<meta property="og:title" content="${esc(meta.metaTitle)}">
<meta property="og:description" content="${esc(meta.metaDescription)}">
<meta property="og:locale" content="en_US">
<meta property="og:type" content="product">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:alt" content="${esc(meta.displayName)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(meta.metaTitle)}">
<meta name="twitter:description" content="${esc(meta.metaDescription)}">
<meta name="twitter:image" content="${esc(img)}">
<link rel="icon" href="/favicon.ico" sizes="64x64" type="image/x-icon">
<link rel="apple-touch-icon" href="/Logo-Apocalypse-Closet.webp">
<link rel="preload" href="/oswald.woff2?v=20260717-full-v2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/space-mono-regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/space-mono-bold.woff2" as="font" type="font/woff2" crossorigin>
<style>
@font-face{font-family:'Oswald';src:url('/oswald.woff2?v=20260717-full-v2') format('woff2');font-style:normal;font-weight:400 700;font-display:swap}
@font-face{font-family:'Space Mono';src:url('/space-mono-regular.woff2') format('woff2');font-style:normal;font-weight:400;font-display:swap}
@font-face{font-family:'Space Mono';src:url('/space-mono-bold.woff2') format('woff2');font-style:normal;font-weight:700;font-display:swap}
</style>
<link rel="preload" href="/assets/fonts/barlow/barlow-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/barlow/barlow-700-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/pod-shop-home.css?v=20261207batch4">
<script type="application/ld+json">${graphJson}</script>
<script>window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};</script>
<script id="ac-product-detail-schema" type="application/ld+json">${schemaJson}</script>
<link rel="preconnect" href="https://imgproxy.fourthwall.dev">
<link rel="preconnect" href="https://apocalypse-pod-api.doquochau92.workers.dev" crossorigin>
<link rel="stylesheet" href="/assets/css/product-page.css?v=20261125gallery1">
<link rel="stylesheet" href="/assets/css/model-framing.css?v=1">
<link rel="stylesheet" href="/assets/css/en-navigation.css?v=20261124shell1">
</head>
<body class="ac-product-page" data-product-slug="${esc(slug)}">
<a class="skip-link" href="#main">Skip to content</a>
<header class="en-shell-header"><a aria-label="Apocalypse Closet — home" class="en-shell-brand" href="/">
<img alt="" class="ac-brand-mark" decoding="async" height="88" src="/Logo-Apocalypse-Closet.webp" width="88"/>
<img alt="Apocalypse Closet" class="ac-brand-wordmark" decoding="async" height="128" sizes="108px" src="/wordmark-hd.webp" srcset="/wordmark.webp 70w, /wordmark-hd.webp 280w" width="280"/>
</a><nav aria-label="Main navigation" class="en-shell-nav" id="ac-primary-nav">
<a class="is-current" href="/#shop">SHOP NOW</a>
<a hidden="" href="#lookbook">LOOKBOOK</a>
<a href="/#manifesto">MANIFESTO</a>
<a href="/en/blog.html">JOURNAL</a>
<a href="/en/about.html">ABOUT</a>
</nav><div class="en-shell-actions"><button aria-controls="ac-cart-dialog" aria-haspopup="dialog" class="en-shell-cart" id="ac-cart-button" type="button">BAG (0)</button><button aria-controls="ac-primary-nav" aria-expanded="false" aria-label="Toggle menu" class="en-shell-toggle" type="button"><svg aria-hidden="true" fill="none" viewbox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-linecap="round" stroke-width="2"></path></svg></button></div></header>
<main id="main" tabindex="-1">
<nav class="ac-product-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/#shop">Graphic tees</a> / <span aria-current="page">${esc(meta.displayName)}</span></nav>
<section class="ac-store-hero ac-store-hero--shop" id="featured" aria-labelledby="ac-store-heading">
<div id="ac-store-hero-visual" class="ac-store-hero-visual">
<span class="ac-store-hero-mark">ORIGINAL ARTWORK / MADE TO ORDER</span>
<button type="button" class="ac-product-photo" id="ac-main-photo" aria-label="Enlarge ${esc(meta.displayName)} photo"><img src="${esc(img)}" alt="${esc(meta.displayName)} — Black" width="1536" height="2048" fetchpriority="high" decoding="async"><span class="ac-photo-hint">Tap to enlarge</span></button>
<div id="ac-photo-thumbnails" class="ac-photo-thumbnails" role="group" aria-label="Product photographs"></div>
</div>
<div class="ac-store-hero-copy">
<p class="ac-overline">// DROP 001 / GOTHIC STREETWEAR</p>
<h1 id="ac-store-heading">${meta.h1Html}</h1>
<p class="ac-feature-subheading">${esc(meta.subheading)}</p>
<p class="ac-store-lead">${esc(meta.lead)}</p>
<dl class="ac-material-facts" aria-label="Material and fit"><div><dt>FABRIC</dt><dd>100% ring-spun cotton</dd></div><div><dt>WEIGHT</dt><dd>Heavyweight · 6.1 oz</dd></div><div><dt>FIT</dt><dd>Relaxed fit</dd></div></dl>
<div class="ac-hero-buy-price"><strong id="ac-feature-price">${esc(priceLabel)}</strong><span>USD · ${esc(colorsList)} · S–4XL</span></div>
<div class="ac-hero-quickbuy" id="choose-size">
<div class="ac-variant-heading"><span>SELECT YOUR FIT</span><a href="#size-guide" data-size-guide="${esc(slug)}" data-size-title="${esc(meta.displayName)}">Size guide ↗</a></div>
<div class="ac-hero-buy-actions" hidden>
<label class="ac-variant-field" for="ac-hero-color">COLOR<select id="ac-hero-color" aria-label="Select color for ${esc(meta.displayName)}" disabled><option value="">VIEW PRODUCT COLORS</option></select></label>
<label class="ac-variant-field" for="ac-hero-size">SIZE<select id="ac-hero-size" aria-label="Select size for ${esc(meta.displayName)}" disabled><option value="">VIEW PRODUCT SIZES</option></select></label>
<button id="ac-hero-add" type="button" disabled>ADD TO BAG</button>
</div>
<p id="ac-hero-buy-status" class="ac-hero-buy-status" role="status" aria-live="polite">Loading current sizes and availability…</p>
<button id="ac-product-retry" class="ac-btn" type="button" hidden>RETRY LOADING OPTIONS</button>
<noscript><p>Enable JavaScript to load current prices and sizes and add this tee to your bag.</p></noscript>
</div>
<div class="ac-hero-shop-links">
<a href="#product-details">MATERIAL &amp; CARE</a>
<a href="#lookbook" hidden>SEE ALL PRODUCT PHOTOS ↘</a>
</div>
<p class="ac-feature-trust">${esc(meta.shortSummary)} <a href="#product-details">Read details &amp; styling</a></p>
<div class="ac-order-summary"><span>Made after you order</span><span>Shipping &amp; taxes shown before payment</span></div>
<p class="ac-order-note">Check your measurements: standard sizing returns are not accepted, subject to mandatory consumer rights. Print error or damage? <a href="https://apocalypse-closet-shop.fourthwall.com/contact" rel="noopener noreferrer">Contact order support</a> within 30 days of delivery with your order number and clear photos. Replacement or refund is reviewed under the <a href="/en/returns.html">returns policy</a>.</p>
</div>
</section>
<section class="ac-lookbook" id="lookbook" aria-labelledby="ac-lookbook-heading" hidden>
  <div class="ac-lookbook-heading">
    <div><p class="ac-overline">// DROP 001 / IN THE DETAILS</p>
      <h2 id="ac-lookbook-heading">THE ARTWORK.</h2>
    </div>
    <p>Explore ${esc(meta.displayName)} up close. Tap any photograph to enlarge.</p>
  </div>
  <div id="ac-lookbook-gallery" class="ac-lookbook-gallery" aria-label="${esc(meta.displayName)} product photographs"></div>
  <div class="ac-lookbook-bottom"><p>ORIGINAL ARTWORK <span>✦</span> MADE TO ORDER</p>
  <a class="ac-btn" href="#size-guide" data-size-guide="${esc(slug)}" data-size-title="${esc(meta.displayName)}">FIND YOUR SIZE ↗</a></div>
</section>
<dialog id="ac-image-lightbox" class="ac-image-lightbox ac-product-viewer" aria-label="Product photo viewer"><div class="ac-viewer-toolbar"><span id="ac-lightbox-count" class="ac-lightbox-count"></span><button type="button" id="ac-photo-zoom" aria-pressed="false">Zoom in</button><button id="ac-lightbox-close" type="button" aria-label="Close image viewer">Close</button></div><div id="ac-photo-stage" class="ac-photo-stage" tabindex="0" aria-label="Product photograph; swipe to change photo, or zoom in to pan"><img id="ac-lightbox-image" alt="${esc(meta.displayName)}" width="1000" height="1300"></div><div class="ac-viewer-navigation"><button id="ac-lightbox-prev" type="button" aria-label="Previous product photograph">Previous</button><span>Swipe to browse · Zoom to inspect</span><button id="ac-lightbox-next" type="button" aria-label="Next product photograph">Next</button></div></dialog>
<section id="product-details" class="ac-section"><div class="ac-section-inner">
<p class="ac-overline">// THE ART / THE GARMENT</p>
<h2>THE DETAILS.</h2>
${storyHtml}
<p><strong>How to style it:</strong> ${esc(meta.stylingNote)}${guideLinksHtml ? ' Explore more outfit ideas: ' + guideLinksHtml + '.' : ''}</p>
<div id="ac-product-information" class="ac-product-information" data-verified-details>
<article class="ac-product-information-panel"><h3>Garment &amp; Print Specs</h3><ul><li>Comfort Colors garment-dyed heavyweight tee</li><li>100% ring-spun cotton (6.1 oz / yd²)</li><li>Relaxed unisex fit (size up for an oversized drape)</li><li>High-detail monochrome front print (no back print)</li><li>Dedicated light-ink and dark-ink artwork across dark and white colors</li></ul></article>
<article class="ac-product-information-panel"><h3>Care &amp; Order Support</h3><ul><li>Machine wash cold, inside out, with similar colors</li><li>Tumble dry low or hang dry; do not iron directly over the print</li><li>Made to order — check garment measurements before checkout</li><li>Print defect or damage? Contact <a href="https://apocalypse-closet-shop.fourthwall.com/contact" rel="noopener noreferrer">order support</a> within 30 days with photos</li></ul></article>
</div>
<p style="margin-top:20px">Review <a href="/en/shipping.html">shipping</a> and <a href="/en/returns.html">returns &amp; refunds</a> before ordering. Shipping and applicable taxes are shown at checkout.</p>
<p><a class="ac-btn ac-btn-secondary" href="/#shop">EXPLORE ALL GRAPHIC TEES ↗</a></p>
</div></section>
<section id="size-guide" class="ac-section ac-size-section" aria-labelledby="ac-size-heading"><div class="ac-section-inner">
<p class="ac-overline">// MEASURE FIRST</p><h2 id="ac-size-heading">FIND YOUR FIT.</h2>
<p>Supplier size guide for our Comfort Colors heavyweight graphic tees (S–4XL). These are measurements of the garment laid flat, not your body.</p>
<details class="ac-size-inline" open><summary>View measurements &amp; measuring tips</summary><div class="ac-size-content"><div class="ac-unit-switch" role="group" aria-label="Measurement units" hidden><button type="button" data-unit="cm" aria-pressed="true">CM</button><button type="button" data-unit="in" aria-pressed="false">INCHES</button></div>
<div class="ac-size-table-wrap" data-measurements="cm"><table><caption>Garment measurements (cm)</caption><thead><tr><th scope="col">Size</th><th scope="col">Length</th><th scope="col">Width</th><th scope="col">Sleeve</th></tr></thead><tbody><tr><th scope="row">S</th><td>68</td><td>46</td><td>41</td></tr><tr><th scope="row">M</th><td>71</td><td>51</td><td>45</td></tr><tr><th scope="row">L</th><td>75</td><td>56</td><td>48</td></tr><tr><th scope="row">XL</th><td>78</td><td>61</td><td>52</td></tr><tr><th scope="row">2XL</th><td>80</td><td>66</td><td>55</td></tr><tr><th scope="row">3XL</th><td>83</td><td>70</td><td>59</td></tr><tr><th scope="row">4XL</th><td>85</td><td>76</td><td>63</td></tr></tbody></table></div><div class="ac-size-table-wrap" data-measurements="in"><table><caption>Garment measurements (in)</caption><thead><tr><th scope="col">Size</th><th scope="col">Length</th><th scope="col">Width</th><th scope="col">Sleeve</th></tr></thead><tbody><tr><th scope="row">S</th><td>26.6</td><td>18.3</td><td>16.3</td></tr><tr><th scope="row">M</th><td>28</td><td>20.3</td><td>17.8</td></tr><tr><th scope="row">L</th><td>29.4</td><td>22</td><td>19</td></tr><tr><th scope="row">XL</th><td>30.8</td><td>24</td><td>20.5</td></tr><tr><th scope="row">2XL</th><td>31.6</td><td>26</td><td>21.8</td></tr><tr><th scope="row">3XL</th><td>32.5</td><td>27.8</td><td>23.3</td></tr><tr><th scope="row">4XL</th><td>33.5</td><td>29.8</td><td>24.6</td></tr></tbody></table></div>
<div class="ac-measure-help"><p><strong>Compare with a tee you own.</strong> Lay it flat. Measure length from the high point of the shoulder to the hem, width across the chest below the sleeves, and sleeve length from the top of the set-in sleeve to its hem.</p><p>Supplier-provided measurements may vary by up to 2 inches (5 cm).</p></div></div></details>
<p><a class="ac-btn ac-btn-secondary" href="#featured">BACK TO THE TEE ↑</a></p></div></section>
<section class="ac-section" aria-labelledby="ac-more-heading"><div class="ac-section-inner">
<div class="ac-section-head"><div><p class="ac-overline">// DROP 001 / COMPLETE THE ROTATION</p><h2 id="ac-more-heading">MORE FROM THE DROP.</h2></div><p class="ac-section-intro">Explore other monochrome gothic graphic tees printed on the same heavyweight 6.1 oz garment-dyed cotton.</p></div>
<div class="ac-guide-grid">
${relatedHtml}
</div>
</div></section>
<dialog id="ac-size-dialog" class="ac-size-dialog" aria-labelledby="ac-size-dialog-title"><button type="button" class="ac-cart-close" id="ac-size-close" aria-label="Close size guide">✕</button><h2 id="ac-size-dialog-title">SIZE GUIDE</h2><p>Garment measurements, not body measurements. Compare with a tee laid flat.</p><div id="ac-size-dialog-content"></div></dialog>
<div id="ac-product-grid" hidden></div>
</main>
<footer class="en-shell-footer">
<div class="en-shell-footer-grid">
<div class="en-shell-footer-about">
<a aria-label="Apocalypse Closet home" class="en-shell-footer-brand" href="/"><img alt="" height="88" loading="lazy" src="/Logo-Apocalypse-Closet.webp" width="88"/><img alt="Apocalypse Closet" height="128" loading="lazy" src="/wordmark-hd.webp" width="280"/></a>
<p>Independent gothic and grunge streetwear. Original prints, a dark aesthetic, and unapologetic personal style.</p>
</div>
<div><span class="en-shell-title">SHOP</span><ul class="en-shell-footer-links">
<li><a href="/#shop">All graphic tees</a></li>
<li><a href="/products/thorn-heart-altar-graphic-tee/">Thorn Heart tee</a></li>
<li><a href="/products/midnight-moth-heavyweight-gothic-graphic-tee/">Midnight Moth tee</a></li>
<li><a href="/products/cathedral-gothic-arch-t-shirt-2/">Cathedral tee</a></li>
</ul></div>
<div><span class="en-shell-title">EXPLORE</span><ul class="en-shell-footer-links">
<li><a href="/en/blog.html">Journal</a></li><li><a href="/en/about.html">About</a></li><li><a href="/en/contact.html">Contact</a></li>
</ul></div>
<div><span class="en-shell-title">CONNECT</span><ul class="en-shell-footer-links">
<li><a href="https://www.pinterest.com/apocalypsecloset/" rel="me noopener noreferrer" target="_blank">Pinterest</a></li>
<li><a href="https://www.instagram.com/apocalypse.closet/" rel="me noopener noreferrer" target="_blank">Instagram</a></li>
<li><a href="https://www.tiktok.com/@apocalypse.closet" rel="me noopener noreferrer" target="_blank">TikTok</a></li>
<li><a href="/en/privacy.html">Privacy policy</a></li>
<li><a href="/en/terms.html">Terms</a></li><li><a href="/en/shipping.html">Shipping</a></li><li><a href="/en/returns.html">Returns &amp; refunds</a></li>
</ul></div>
</div>
<div class="en-shell-bottom"><span>© 2026 Apocalypse Closet. All rights reserved.</span><span>Secure checkout</span></div>
</footer>
<aside id="ac-mobile-buy" class="ac-mobile-buy" aria-label="Product purchase" hidden><div><strong id="ac-mobile-price">Loading price…</strong><span id="ac-mobile-selection" aria-live="polite">Choose your size</span></div><a href="#size-guide" data-size-guide="${esc(slug)}" data-size-title="${esc(meta.displayName)}" class="ac-mobile-size">Size guide</a><button type="button" id="ac-mobile-add" disabled>CHOOSE SIZE</button></aside>
<dialog class="ac-cart-dialog" id="ac-cart-dialog" aria-labelledby="ac-cart-title">
<button id="ac-cart-close" class="ac-cart-close" type="button" aria-label="Close shopping bag">✕</button>
<h2 class="ac-cart-title" id="ac-cart-title">YOUR BAG.</h2>
<ul id="ac-cart-items" class="ac-cart-items" aria-live="polite"></ul>
<div class="ac-cart-subtotal"><span>SUBTOTAL</span><strong id="ac-cart-subtotal">$0.00</strong></div>
<p class="ac-cart-help">Shipping and applicable taxes are calculated at checkout.</p>
<a id="ac-checkout-link" class="ac-btn" href="#" hidden>SECURE CHECKOUT ↗</a>
<p class="ac-cart-status" id="ac-cart-status" role="status">Add a piece to get started.</p>
<a class="ac-btn ac-btn-secondary" id="ac-continue-shopping" href="/#shop">CONTINUE SHOPPING ↗</a>
<button id="ac-cart-retry" class="ac-cart-retry" type="button" hidden>RETRY LOADING BAG</button>
</dialog>
<script defer src="/assets/js/fourthwall-storefront-config.js?v=20261102a"></script>
<script defer src="/assets/js/pod-shop-model.js?v=${JS_VERSION}"></script>
<script defer src="/assets/js/pod-shop-home.js?v=20261224gallery2"></script>
<script>
/* Keep preview traffic out of the production GA4 property. */
if (location.hostname === 'apocalypsecloset.com' || location.hostname === 'www.apocalypsecloset.com') {
  const analytics = document.createElement('script');
  analytics.defer = true;
  analytics.src = '/assets/js/analytics-enhancements.min.js?v=20261211ga4c';
  document.head.appendChild(analytics);
}
</script>
<script defer src="/assets/js/en-navigation.js?v=20261124shell1"></script>
</body>
</html>
`;
}

function renderLegacyRedirect(fromSlug, toSlug, targetName) {
  const targetPath = `/products/${toSlug}/`;
  const targetUrl = `https://apocalypsecloset.com${targetPath}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>${esc(targetName)} | Apocalypse Closet</title>
<link rel="canonical" href="${esc(targetUrl)}">
<meta http-equiv="refresh" content="0; url=${esc(targetPath)}">
<script>location.replace(${JSON.stringify(targetPath)} + (location.search || '') + (location.hash || ''));</script>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0a0a;color:#f0ece4;font-family:Arial,sans-serif;text-align:center;padding:24px}a{color:#e05444}</style>
</head>
<body>
<main><p>Redirecting to <a href="${esc(targetPath)}">${esc(targetName)}</a>…</p></main>
</body>
</html>
`;
}

function main() {
  const catalogSrc = process.argv[2] || 'C:/Users/admin/.gemini/antigravity/scratch/apocalypse-closet/live_catalog.json';
  const raw = JSON.parse(fs.readFileSync(catalogSrc, 'utf8'));
  const products = (raw.results || []).filter(p => p && p.slug && p.state?.type === 'AVAILABLE' && p.access?.type === 'PUBLIC');
  if (!products.length) throw new Error('No available public products in catalog source');

  const metaConfig = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  const snapshot = {
    checkedAt: new Date().toISOString(),
    products: products.map(publicSnapshot)
  };
  fs.writeFileSync(snapshotFile, JSON.stringify(snapshot, null, 2) + '\n');
  console.log('Updated catalog.snapshot.json with', snapshot.products.length, 'products');

  // Generate all live product pages
  for (const p of snapshot.products) {
    const meta = metaConfig.products[p.slug];
    if (!meta) throw new Error('Missing products-meta.json entry for ' + p.slug);
    const dir = path.join(root, 'products', publicSlug(p.slug));
    fs.mkdirSync(dir, { recursive: true });
    const html = renderProductPage(p, meta, snapshot.products, metaConfig.products);
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    console.log('Wrote products/' + p.slug + '/index.html');
  }

  // Update legacy redirect pages so 848 blog CTAs never break
  for (const [oldSlug, newSlug] of Object.entries(metaConfig.legacyRedirects || {})) {
    const targetMeta = metaConfig.products[newSlug];
    if (!targetMeta) continue;
    const dir = path.join(root, 'products', oldSlug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderLegacyRedirect(oldSlug, publicSlug(newSlug), targetMeta.displayName));
    console.log('Wrote legacy redirect products/' + oldSlug + '/index.html -> ' + newSlug);
  }

  // Update sitemap-products.xml
  const sitemapXml = `<?xml version='1.0' encoding='utf-8'?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    snapshot.products.map(p => `  <url>\n    <loc>https://apocalypsecloset.com/products/${publicSlug(p.slug)}/</loc>\n    <lastmod>${TODAY}</lastmod>\n  </url>`).join('\n') +
    `\n</urlset>\n`;
  fs.writeFileSync(path.join(root, 'sitemap-products.xml'), sitemapXml);
  console.log('Updated sitemap-products.xml with', snapshot.products.length, 'URLs');
}

main();
