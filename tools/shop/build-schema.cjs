/* Refresh from the public read-only proxy, then bake the same schema used at runtime. */
const fs = require('node:fs');
const path = require('node:path');
const model = require('../../assets/js/pod-shop-model.js');
const root = path.resolve(__dirname, '../..');
const snapshotFile = path.join(__dirname, 'catalog.snapshot.json');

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

async function main() {
  let snapshot = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
  if (process.argv.includes('--refresh')) {
    const response = await fetch('https://apocalypse-pod-api.doquochau92.workers.dev/v1/collections/all/products?page=0&size=24', { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error('Catalog HTTP ' + response.status);
    const data = await response.json();
    const products = (Array.isArray(data.results) ? data.results : [])
      .filter(p => p && p.slug && p.state?.type === 'AVAILABLE' && p.access?.type === 'PUBLIC' && p.variants?.length)
      .map(publicSnapshot);
    if (!products.length) throw new Error('No public products returned by upstream catalog');
    snapshot = { checkedAt: new Date().toISOString(), products };
    fs.writeFileSync(snapshotFile, JSON.stringify(snapshot, null, 2) + '\n');
  }
  for (const product of snapshot.products) {
    const slug = product.slug;
    const file = path.join(root, 'products', slug, 'index.html');
    const source = fs.readFileSync(file, 'utf8');
    const pattern = /(<script id="ac-product-detail-schema" type="application\/ld\+json">)([\s\S]*?)(<\/script>)/;
    const match = source.match(pattern);
    if (!match) throw new Error('Missing schema block: ' + slug);
    const previous = JSON.parse(match[2]);
    const schema = { ...model.productSchema(product, 'https://apocalypsecloset.com/products/' + slug + '/'), description: previous.description };
    if (!schema.hasVariant.length || schema.hasVariant.some(v => !v.image.length)) throw new Error('Missing priced variants/photos: ' + slug);
    const json = JSON.stringify(schema).replace(/</g, '\\u003c');
    let updated = source.replace(pattern, (_, open, old, close) => open + json + close);
    const available = model.available(product);
    if (available.length) {
      const lowest = available.reduce((a, b) => Number(a.unitPrice.value) <= Number(b.unitPrice.value) ? a : b);
      const label = 'FROM ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: lowest.unitPrice.currency }).format(lowest.unitPrice.value);
      updated = updated.replace(/(<strong id="ac-feature-price">)[\s\S]*?(<\/strong>)/, (_, a, b) => a + label + b);
    }
    if (process.argv.includes('--check')) {
      if (source !== updated) throw new Error('Static schema/price needs refresh: ' + slug);
    } else fs.writeFileSync(file, updated);
  }
  console.log('Verified/built schema for ' + snapshot.products.length + ' products; snapshot ' + snapshot.checkedAt);
}
main().catch(e => { console.error(e.message); process.exitCode = 1; });
