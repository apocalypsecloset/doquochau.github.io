/* Unify all English pages for a pure US/UK storefront experience:
   - Remove all visible Vietnamese navigation/footer/body links from EN pages (without deleting VI pages).
   - Filter Vietnam-local / Shopee / VND / Ao Dai / Tet articles from EN journal listing & search catalog.
   - Repaginate en/blog.html and en/blog/page-*.html and bump blog-image-seo CSS cache-buster. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const CSS_VERSION = '20261207-portrait34';
const PAGE_SIZE = 30;

// Vietnam-local / Shopee / VND / Ao Dai / Tet slugs to hide from the EN journal listing & search
const HIDDEN_VN_SLUGS = new Set([
  '/en/blog/ao-dai-outfits-for-tet.html',
  '/en/blog/purple-ao-dai-pants-colors.html',
  '/en/blog/tet-ao-dai-photo-outfit-guide.html',
  '/en/blog/vietnamese-engagement-guest-outfits.html',
  '/en/blog/what-to-wear-in-hoi-an.html',
  '/en/blog/what-to-wear-in-hue.html',
  '/en/blog/hairstyles-for-ao-dai.html',
  '/en/blog/shoes-to-wear-with-ao-dai.html',
  '/en/blog/ghi-gray-color-guide.html',
  '/en/blog/what-to-wear-in-da-lat.html',
  '/en/blog/womens-tet-outfit-ideas.html',
  '/en/blog/1990s-fashion-in-vietnam.html',
  '/en/blog/vai-me-fabric-guide.html',
  '/en/blog/alternative-outfit-sets-shopee.html',
  '/en/blog/alternative-outfits-vnd-500000.html',
  '/en/blog/alternative-wardrobe-vnd-one-million.html',
  '/en/blog/egirl-outfits-vnd-500000.html',
  '/en/blog/baddie-outfits-vnd-700000.html',
  '/en/blog/buying-baby-tees-shopee-fit-guide.html',
  '/en/blog/platform-boots-under-vnd-500000.html',
  '/en/blog/what-does-local-brand-mean-vietnam.html',
]);

function enHeader(activeSection) {
  const cur = key => (activeSection === key ? ' aria-current="page"' : '');
  return `<header class="en-shell-header"><a aria-label="Apocalypse Closet – shop home" class="en-shell-brand" href="/"><img alt="" decoding="async" height="45" src="/Logo-Apocalypse-Closet.webp" width="45"/><img alt="Apocalypse Closet" decoding="async" height="55" src="/wordmark-hd.webp" width="124"/></a><nav aria-label="Main navigation" class="en-shell-nav" id="ac-primary-nav"><a href="/"${cur('shop')}>SHOP</a><a href="/en/blog.html"${cur('journal')}>JOURNAL</a><a href="/en/about.html"${cur('about')}>ABOUT</a><a href="/en/contact.html"${cur('contact')}>CONTACT</a></nav><div class="en-shell-actions"><button aria-controls="ac-primary-nav" aria-expanded="false" aria-label="Toggle menu" class="en-shell-toggle" type="button"><svg aria-hidden="true" fill="none" viewbox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-linecap="round" stroke-width="2"></path></svg></button></div></header>`;
}

const EN_FOOTER = `<footer class="en-shell-footer"><div class="en-shell-footer-grid">
<div class="en-shell-footer-about"><a aria-label="Apocalypse Closet home" class="en-shell-footer-brand" href="/"><img alt="" height="88" loading="lazy" src="/Logo-Apocalypse-Closet.webp" width="88"/><img alt="Apocalypse Closet" height="128" loading="lazy" src="/wordmark-hd.webp" width="280"/></a><p>Independent gothic and grunge streetwear. Original prints, a dark aesthetic, and unapologetic personal style.</p></div>
<div><span class="en-shell-title">SHOP</span><ul class="en-shell-footer-links"><li><a href="/#shop">All graphic tees</a></li><li><a href="/products/cathedral-gothic-arch-t-shirt/">Thorn Heart tee</a></li><li><a href="/products/midnight-moth-heavyweight-gothic-graphic-tee/">Midnight Moth tee</a></li><li><a href="/products/cathedral-gothic-arch-t-shirt-2/">Cathedral tee</a></li></ul></div>
<div><span class="en-shell-title">EXPLORE</span><ul class="en-shell-footer-links"><li><a href="/en/blog.html">Journal</a></li><li><a href="/en/about.html">About</a></li><li><a href="/en/author.html">Author</a></li><li><a href="/en/editorial-policy.html">Editorial Policy</a></li><li><a href="/en/contact.html">Contact</a></li></ul></div>
<div><span class="en-shell-title">CONNECT</span><ul class="en-shell-footer-links"><li><a href="https://www.pinterest.com/apocalypsecloset/" rel="me noopener noreferrer" target="_blank">Pinterest</a></li><li><a href="https://www.instagram.com/apocalypse.closet/" rel="me noopener noreferrer" target="_blank">Instagram</a></li><li><a href="https://www.tiktok.com/@apocalypse.closet" rel="me noopener noreferrer" target="_blank">TikTok</a></li><li><a href="/en/privacy.html">Privacy policy</a></li><li><a href="/en/terms.html">Terms</a></li><li><a href="/en/shipping.html">Shipping</a></li><li><a href="/en/returns.html">Returns &amp; refunds</a></li></ul></div>
</div><div class="en-shell-bottom"><span>© 2026 Apocalypse Closet. All rights reserved.</span><span>Secure checkout</span></div></footer>`;

const JOURNAL_SECOND_PANEL = `<div class="panel"><p class="kicker">// STYLE RESOURCES</p><h2>HOW TO <em>STYLE IT.</em></h2><p>Build dark silhouettes around heavyweight graphic tees—explore practical fit notes, layering formulas, and grunge proportion guides.</p><a class="btn secondary" href="/en/blog/how-to-style-gothic-graphic-tees.html">READ THE GRAPHIC TEE GUIDE ↗</a></div>`;

function buildPagination(currentPage, totalPages) {
  const parts = [];
  for (let i = 1; i <= totalPages; i++) {
    const href = i === 1 ? '/en/blog.html' : `/en/blog/page-${i}.html`;
    if (i === currentPage) {
      parts.push(`<span aria-current="page">${i}</span>`);
    } else {
      const rel = i === currentPage - 1 ? ' rel="prev"' : i === currentPage + 1 ? ' rel="next"' : '';
      parts.push(`<a href="${href}"${rel}>${i}</a>`);
    }
  }
  return `<nav aria-label="Archive pages" class="journal-pagination">${parts.join('')}</nav>`;
}

function updateJournalArchive() {
  const journalDir = path.join(root, 'assets/journal');
  const enJsonFile = fs.readdirSync(journalDir).find(f => /^en-[a-f0-9]+\.json$/.test(f));
  if (!enJsonFile) throw new Error('Could not find assets/journal/en-*.json');
  const oldJsonPath = path.join(journalDir, enJsonFile);
  const rows = JSON.parse(fs.readFileSync(oldJsonPath, 'utf8'));

  const filtered = [];
  let removed = 0;
  for (const r of rows) {
    const mHref = (r.html || '').match(/href="([^"]+)"/);
    const href = mHref ? mHref[1] : '';
    if (HIDDEN_VN_SLUGS.has(href)) {
      removed++;
      continue;
    }
    // Clean minor "and Tet" mention in occasion hub blurb
    const cleanHtml = (r.html || '').replace(/weddings and Tet\b/g, 'weddings and seasonal events');
    const cleanSearch = (r.search || '').replace(/weddings and Tet\b/g, 'weddings and seasonal events');
    filtered.push({ ...r, html: cleanHtml, search: cleanSearch });
  }

  // Re-number eyebrow indices 01, 02, ... cleanly
  const renumbered = filtered.map((r, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const html = r.html.replace(/(<span class="eyebrow">)\d+\s*\//, `$1${num} /`);
    return { ...r, html };
  });

  const jsonPayload = JSON.stringify(renumbered);
  const hash = crypto.createHash('sha256').update(jsonPayload).digest('hex').slice(0, 16);
  const newJsonName = `en-${hash}.json`;
  const newJsonPath = path.join(journalDir, newJsonName);
  fs.writeFileSync(newJsonPath, jsonPayload);
  if (newJsonPath !== oldJsonPath && fs.existsSync(oldJsonPath)) {
    fs.unlinkSync(oldJsonPath);
  }
  const newCatalogUrl = `/assets/journal/${newJsonName}`;
  const total = renumbered.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  console.log(`EN journal catalog: ${rows.length} -> ${total} (${removed} Vietnam-local hidden), ${totalPages} pages, ${newCatalogUrl}`);

  // Repaginate en/blog.html and en/blog/page-2..totalPages.html
  const pageFiles = [path.join(root, 'en/blog.html')];
  for (let p = 2; p <= 20; p++) {
    const pf = path.join(root, `en/blog/page-${p}.html`);
    if (fs.existsSync(pf)) pageFiles.push(pf);
  }

  for (let idx = 0; idx < pageFiles.length; idx++) {
    const pageNum = idx + 1;
    const filePath = pageFiles[idx];
    if (pageNum > totalPages) {
      // Turn surplus page into redirect to last valid page
      const target = `/en/blog/page-${totalPages}.html`;
      fs.writeFileSync(filePath, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0; url=${target}"><link rel="canonical" href="https://apocalypsecloset.com${target}"></head><body><a href="${target}">Continue to Journal</a></body></html>\n`);
      continue;
    }
    let html = fs.readFileSync(filePath, 'utf8');
    const slice = renumbered.slice((pageNum - 1) * PAGE_SIZE, pageNum * PAGE_SIZE);
    const cardsMarkup = slice.map(r => r.html).join('');
    const navMarkup = buildPagination(pageNum, totalPages);

    html = html.replace(/blog-image-seo-20261118\.css(?:\?v=[^"]*)?/g, `blog-image-seo-20261118.css?v=${CSS_VERSION}`);
    html = html.replace(/data-journal-catalog="[^"]+"/, `data-journal-catalog="${newCatalogUrl}"`);
    html = html.replace(/data-journal-total="\d+"/, `data-journal-total="${total}"`);
    html = html.replace(/(<p[^>]*id="journal-count"[^>]*>)\d+ articles on this page(<\/p>)/, `$1${slice.length} articles on this page$2`);
    html = html.replace(/(<div class="cards">)[\s\S]*?(<\/div><nav aria-label="Archive pages" class="journal-pagination">[\s\S]*?<\/nav>)/, (_, open) => `${open}${cardsMarkup}</div>${navMarkup}`);
    html = html.replace(/Original English guides and full translations from our Vietnamese fashion archive\./g, 'Original gothic, grunge, and alternative styling guides.');
    html = html.replace(/<div class="panel"><p class="kicker">\/\/ BROWSE THE ORIGINAL ARCHIVE<\/p><h2>VIETNAMESE <em>JOURNAL\.<\/em><\/h2>[\s\S]*?<\/div>/, JOURNAL_SECOND_PANEL);
    fs.writeFileSync(filePath, html);
  }
}

function cleanStorefrontPages() {
  // 1. index.html
  const idxPath = path.join(root, 'index.html');
  let idx = fs.readFileSync(idxPath, 'utf8');
  idx = idx.replace(
    'For outfit ideas, explore the Journal. Products referenced in the Vietnamese outfit archive come from external stores and are separate from this collection.',
    'For outfit ideas and layering notes, explore our Style Journal.'
  );
  idx = idx.replace(/<li><a href="\/en\/blog\.html">English Journal<\/a><\/li>/g, '<li><a href="/en/blog.html">Journal</a></li>');
  idx = idx.replace(/<li><a href="\/blog\.html" lang="vi">Vietnamese Journal<\/a><\/li>/g, '');
  fs.writeFileSync(idxPath, idx);

  // 2. 404.html
  const f404Path = path.join(root, '404.html');
  let f404 = fs.readFileSync(f404Path, 'utf8');
  f404 = f404.replace(/\s*<p class="vi-note"[^>]*>[\s\S]*?<\/p>/g, '');
  f404 = f404.replace(/<li><a href="\/en\/blog\.html">English Journal<\/a><\/li>/g, '<li><a href="/en/blog.html">Journal</a></li>');
  f404 = f404.replace(/<li><a href="\/blog\.html" lang="vi">Vietnamese Journal<\/a><\/li>/g, '');
  fs.writeFileSync(f404Path, f404);

  // 3. products/*/index.html
  const prodDir = path.join(root, 'products');
  for (const slug of fs.readdirSync(prodDir)) {
    const pFile = path.join(prodDir, slug, 'index.html');
    if (!fs.existsSync(pFile)) continue;
    let h = fs.readFileSync(pFile, 'utf8');
    if (!h.includes('<footer')) continue;
    h = h.replace(/<li><a href="\/en\/blog\.html">English Journal<\/a><\/li>/g, '<li><a href="/en/blog.html">Journal</a></li>');
    h = h.replace(/<li><a href="\/blog\.html" lang="vi">Vietnamese Journal<\/a><\/li>/g, '');
    fs.writeFileSync(pFile, h);
  }
}

function cleanEnRootAndBlogPages() {
  const enRootDir = path.join(root, 'en');
  let updatedCount = 0;

  function processFile(filePath, section) {
    let html = fs.readFileSync(filePath, 'utf8');
    if (!/<html\b[^>]*lang=["']en/i.test(html.slice(0, 400))) return;
    const before = html;

    // Unify header and footer to 100% pure English US/UK storefront navigation
    if (/<header\b[^>]*>[\s\S]*?<\/header>/i.test(html)) {
      html = html.replace(/<header\b[^>]*>[\s\S]*?<\/header>/i, enHeader(section));
    }
    if (/<footer\b[^>]*>[\s\S]*?<\/footer>/i.test(html)) {
      html = html.replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/i, EN_FOOTER);
    }

    // Remove inline Vietnamese language-switch links on EN core/policy pages
    html = html.replace(/\s*<a[^>]*href="\/(?:blog|author|editorial-policy|privacy|returns|shipping|terms)\.html"[^>]*>[^<]*(?:VIETNAMESE|Tiếng Việt|tiếng Việt)[^<]*<\/a>/gi, '');
    html = html.replace(/<p>\s*<\/p>/g, '');
    html = html.replace(/\s*Both language versions describe the same practices\./g, '');

    // Replace inline /blog/... links and Vietnamese reference widgets/links inside EN blog posts
    if (filePath.includes(path.sep + 'en' + path.sep + 'blog' + path.sep)) {
      // Remove Vietnamese Outfit Builder promo box
      html = html.replace(/<a\b[^>]*class="ac-blog-app-box"[^>]*href="\/app-phoi-do\.html"[^>]*>[\s\S]*?<\/a>/gi, '');
      // Remove micro-cta divs pointing exclusively to Vietnamese style/closet pages
      html = html.replace(/<div\s+class="micro-cta">(?:(?!<\/div>)[\s\S])*?hreflang="vi"(?:(?!<\/div>)[\s\S])*?<\/div>/gi, '');
      // Remove standalone paragraph links to Vietnamese pages (e.g. "Browse the ... Look Collection (Vietnamese)")
      html = html.replace(/<p>\s*<a\b[^>]*hreflang="vi"[^>]*>[\s\S]*?<\/a>\s*<\/p>/gi, '');
      // Unwrap any remaining inline Vietnamese links in body/captions and strip "(Vietnamese)" suffix
      html = html.replace(/<a\b[^>]*href="\/(?:blog|outfits|style|phoi-do|app-phoi-do|closet|search)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, (_, inner) =>
        inner.replace(/\s*\(Vietnamese\)/gi, '')
      );
      html = html.replace(/<a\b[^>]*hreflang="vi"[^>]*>([\s\S]*?)<\/a>/gi, (_, inner) =>
        inner.replace(/\s*\(Vietnamese\)/gi, '')
      );
    }

    if (html !== before) {
      fs.writeFileSync(filePath, html);
      updatedCount++;
    }
  }

  // Root /en/*.html
  for (const name of fs.readdirSync(enRootDir).filter(f => f.endsWith('.html'))) {
    const section = name === 'blog.html' ? 'journal' : name === 'about.html' ? 'about' : name === 'contact.html' ? 'contact' : '';
    processFile(path.join(enRootDir, name), section);
  }

  // All /en/blog/*.html
  const enBlogDir = path.join(enRootDir, 'blog');
  for (const name of fs.readdirSync(enBlogDir).filter(f => f.endsWith('.html'))) {
    processFile(path.join(enBlogDir, name), 'journal');
  }

  // Polish copy in en/about.html, en/author.html, en/editorial-policy.html so they read naturally without Vietnamese archive references
  const aboutPath = path.join(enRootDir, 'about.html');
  let about = fs.readFileSync(aboutPath, 'utf8');
  about = about.replace(
    /We also publish style guides that explain aesthetics, fabric choices, garment proportions and how to build wearable outfits\. Our original Vietnamese archive covers[^<]+/,
    'We also publish original style guides that explain dark aesthetics, fabric choices, garment proportions, and how to build wearable everyday outfits across Goth, Grunge, Dark Feminine, and alternative streetwear.'
  );
  about = about.replace(
    /International readers can begin with our new English Journal\. The established Vietnamese URLs remain available for their original audience\.[^<]*/,
    'Start with our Style Journal for outfit formulas, layering notes, and garment care tips built around heavyweight graphic tees.'
  );
  fs.writeFileSync(aboutPath, about);

  const authorPath = path.join(enRootDir, 'author.html');
  let author = fs.readFileSync(authorPath, 'utf8');
  author = author.replace(/across both the English and Vietnamese journals\./g, 'across the Apocalypse Closet Style Journal.');
  author = author.replace(/>English Journal</g, '>Journal<');
  fs.writeFileSync(authorPath, author);

  const epPath = path.join(enRootDir, 'editorial-policy.html');
  let ep = fs.readFileSync(epPath, 'utf8');
  ep = ep.replace(/across both our English and Vietnamese journals\./g, 'across the Apocalypse Closet Style Journal.');
  ep = ep.replace(/>English Journal</g, '>Journal<');
  fs.writeFileSync(epPath, ep);

  console.log('Updated English headers/footers/links across', updatedCount, 'EN files.');
}

updateJournalArchive();
cleanStorefrontPages();
cleanEnRootAndBlogPages();
console.log('DONE.');
