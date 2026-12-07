/* Replace Vietnamese-text poster covers (1024x1536 / 1023x1537 / 1086x1448 in /images/blog-covers/)
   on all English blog articles, featured cards, hub grids, OG/JSON-LD, and archive pages
   using clean text-free photos already hosted on apocalypsecloset.com inside each article (or its child guide). */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const root = path.resolve(__dirname, '../..');
const PAGE_SIZE = 30;

function extractInlinePhotos(html) {
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0];
  const out = [];
  for (const m of main.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0];
    const src = (tag.match(/src="([^"]+)"/) || [])[1] || '';
    if (!src.startsWith('https://apocalypsecloset.com/images')) continue;
    if (src.includes('/images/blog-covers/')) continue; // skip all cover posters
    if (src.includes('/assets/img/') || src.includes('cta-')) continue;
    const w = Number((tag.match(/width="(\d+)"/) || [])[1] || 941);
    const h = Number((tag.match(/height="(\d+)"/) || [])[1] || 1672);
    out.push({ src, w, h });
  }
  return out;
}

function findCleanPhotoForArticle(relHref) {
  const fullPath = path.join(root, relHref.replace(/^\//, ''));
  if (!fs.existsSync(fullPath)) return null;
  const html = fs.readFileSync(fullPath, 'utf8');
  const own = extractInlinePhotos(html);
  if (own.length) return own[0];

  // Category hub fallback: inspect linked child /en/blog/*.html guides
  const main = (html.match(/<main[\s\S]*?<\/main>/) || [html])[0];
  const links = [...new Set([...main.matchAll(/href="(\/en\/blog\/[^"#?]+\.html)"/g)].map(m => m[1]))];
  for (const childHref of links) {
    const cf = path.join(root, childHref.replace(/^\//, ''));
    if (!fs.existsSync(cf)) continue;
    const ch = fs.readFileSync(cf, 'utf8');
    const cImgs = extractInlinePhotos(ch);
    if (cImgs.length) return cImgs[0];
  }
  return null;
}

function buildPagination(currentPage, totalPages) {
  const parts = [];
  for (let i = 1; i <= totalPages; i++) {
    const href = i === 1 ? '/en/blog.html' : `/en/blog/page-${i}.html`;
    if (i === currentPage) parts.push(`<span aria-current="page">${i}</span>`);
    else {
      const rel = i === currentPage - 1 ? ' rel="prev"' : i === currentPage + 1 ? ' rel="next"' : '';
      parts.push(`<a href="${href}"${rel}>${i}</a>`);
    }
  }
  return `<nav aria-label="Archive pages" class="journal-pagination">${parts.join('')}</nav>`;
}

function main() {
  const journalDir = path.join(root, 'assets/journal');
  const enJsonFile = fs.readdirSync(journalDir).find(f => /^en-[a-f0-9]+\.json$/.test(f));
  if (!enJsonFile) throw new Error('Missing assets/journal/en-*.json');
  const oldJsonPath = path.join(journalDir, enJsonFile);
  const rows = JSON.parse(fs.readFileSync(oldJsonPath, 'utf8'));

  // Step 1: Identify all VN-poster covers and map oldCoverCleanUrl -> replacement {src, w, h}
  const byHref = new Map();
  const byOldCoverUrl = new Map();
  let missingCount = 0;

  for (const r of rows) {
    const href = (r.html.match(/href="([^"]+)"/) || [])[1] || '';
    const src = (r.html.match(/src="([^"]+)"/) || [])[1] || '';
    const w = Number((r.html.match(/width="(\d+)"/) || [])[1] || 0);
    if (!src.includes('/images/blog-covers/')) continue;
    if (w !== 1024 && w !== 1023 && w !== 1086) continue;

    const cleanPhoto = findCleanPhotoForArticle(href);
    if (!cleanPhoto) {
      console.warn('WARN: no clean inline photo found for', href, '(old:', src, ')');
      missingCount++;
      continue;
    }
    byHref.set(href, { oldSrc: src, ...cleanPhoto });
    byOldCoverUrl.set(src.split('?')[0], cleanPhoto);
  }

  // Also check if Featured cards in en/blog.html use any VN poster not in byHref
  const blogIndexHtml = fs.readFileSync(path.join(root, 'en/blog.html'), 'utf8');
  for (const m of blogIndexHtml.matchAll(/class="journal-featured-card"\s+href="([^"]+)"[\s\S]*?src="([^"]+)"/g)) {
    const href = m[1], src = m[2];
    if (src.includes('/images/blog-covers/') && !byHref.has(href)) {
      const clean = findCleanPhotoForArticle(href);
      if (clean && (src.includes('grunge-nu') || src.includes('la-gi'))) {
        byHref.set(href, { oldSrc: src, ...clean });
        byOldCoverUrl.set(src.split('?')[0], clean);
      }
    }
  }

  console.log(`Mapped ${byHref.size} VN-poster covers to clean in-article photos (missing: ${missingCount}).`);

  // Step 2: Update each replaced EN article's cover figure, og:image, twitter:image, and JSON-LD image
  let updatedArticles = 0;
  for (const [href, rep] of byHref.entries()) {
    const fp = path.join(root, href.replace(/^\//, ''));
    if (!fs.existsSync(fp)) continue;
    let html = fs.readFileSync(fp, 'utf8');
    const oldClean = rep.oldSrc.split('?')[0];
    const escapedOld = oldClean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const oldUrlRe = new RegExp(escapedOld + '(?:\\?[^"\\s<]*)?', 'g');

    // Replace all occurrences of the old VN poster URL (cover img, og:image, twitter:image, JSON-LD image, pinterest share media)
    let updated = html.replace(oldUrlRe, rep.src);
    // Also update encoded URL in Pinterest share link if present
    const encOld = encodeURIComponent(oldClean);
    const encNew = encodeURIComponent(rep.src);
    if (updated.includes(encOld)) updated = updated.split(encOld).join(encNew);

    // Update width/height on the apcl-standard-cover-image if present
    updated = updated.replace(
      /(<img[^>]*class="apcl-standard-cover-image"[^>]*?)(?:height="\d+"[^>]*width="\d+"|width="\d+"[^>]*height="\d+")/,
      (full) => full.replace(/width="\d+"/, `width="${rep.w}"`).replace(/height="\d+"/, `height="${rep.h}"`)
    );

    if (updated !== html) {
      fs.writeFileSync(fp, updated);
      updatedArticles++;
    }
  }
  console.log(`Updated cover + OG + JSON-LD in ${updatedArticles} EN article HTML files.`);

  // Step 3: Also replace any embedded VN poster thumbnails inside ALL /en/blog/*.html hub/archive articles
  const enBlogDir = path.join(root, 'en/blog');
  let hubCleanups = 0;
  for (const fname of fs.readdirSync(enBlogDir).filter(f => f.endsWith('.html') && !/^page-\d+\.html$/.test(f))) {
    const fp = path.join(enBlogDir, fname);
    let html = fs.readFileSync(fp, 'utf8');
    if (!html.includes('/images/blog-covers/')) continue;
    let changed = false;
    html = html.replace(/https:\/\/apocalypsecloset\.com\/images\/blog-covers\/[^"'\s<?]+(?:\?[^"'\s<]*)?/g, match => {
      const cleanKey = match.split('?')[0];
      const rep = byOldCoverUrl.get(cleanKey);
      if (rep) { changed = true; return rep.src; }
      return match;
    });
    if (changed) {
      fs.writeFileSync(fp, html);
      hubCleanups++;
    }
  }
  console.log(`Replaced embedded VN poster thumbnails across ${hubCleanups} EN hub/article pages.`);

  // Step 4: Update EN journal catalog JSON + write new hashed filename (cache bust!)
  const updatedRows = rows.map(r => {
    const href = (r.html.match(/href="([^"]+)"/) || [])[1] || '';
    const rep = byHref.get(href);
    if (!rep) return r;
    let card = r.html;
    card = card.replace(/src="[^"]+"/, `src="${rep.src}"`);
    card = card.replace(/width="\d+"/, `width="${rep.w}"`);
    card = card.replace(/height="\d+"/, `height="${rep.h}"`);
    return { ...r, html: card };
  });

  const payload = JSON.stringify(updatedRows);
  const newHash = crypto.createHash('sha256').update(payload).digest('hex').slice(0, 16);
  const newJsonName = `en-${newHash}.json`;
  const newJsonPath = path.join(journalDir, newJsonName);
  fs.writeFileSync(newJsonPath, payload);
  if (newJsonPath !== oldJsonPath && fs.existsSync(oldJsonPath)) fs.unlinkSync(oldJsonPath);
  const newCatalogUrl = `/assets/journal/${newJsonName}`;
  console.log(`Wrote new EN catalog: ${newCatalogUrl}`);

  // Step 5: Rewrite en/blog.html (including Featured Cards!) and en/blog/page-2..15.html
  const total = updatedRows.length;
  const totalPages = Math.ceil(total / PAGE_SIZE);
  for (let p = 1; p <= totalPages; p++) {
    const fp = p === 1 ? path.join(root, 'en/blog.html') : path.join(root, `en/blog/page-${p}.html`);
    let html = fs.readFileSync(fp, 'utf8');
    const slice = updatedRows.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE);
    const cardsMarkup = slice.map(r => r.html).join('');
    const navMarkup = buildPagination(p, totalPages);

    html = html.replace(/data-journal-catalog="[^"]+"/, `data-journal-catalog="${newCatalogUrl}"`);
    html = html.replace(/(<div class="cards">)[\s\S]*?(<\/div><nav aria-label="Archive pages" class="journal-pagination">[\s\S]*?<\/nav>)/, (_, open) => `${open}${cardsMarkup}</div>${navMarkup}`);

    // Update Featured Cards on page 1
    if (p === 1) {
      html = html.replace(/(<a class="journal-featured-card" href="([^"]+)">[\s\S]*?<img\b[^>]*>)/g, (block, _, fHref) => {
        const rep = byHref.get(fHref);
        if (!rep) return block;
        return block
          .replace(/src="[^"]+"/, `src="${rep.src}"`)
          .replace(/width="\d+"/, `width="${rep.w}"`)
          .replace(/height="\d+"/, `height="${rep.h}"`);
      });
    }
    fs.writeFileSync(fp, html);
  }
  console.log(`Updated en/blog.html and pages 2..${totalPages}.`);
}

main();
