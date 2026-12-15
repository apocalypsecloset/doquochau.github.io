/* Optional edge route for GitHub Pages origins. Images/API routes stay separate. */
const STYLE_CATEGORIES = {
  'dark-feminine': '/style/dark-feminine.html',
  'baddie': '/style/baddie-streetwear.html',
  'e-girl': '/style/egirl.html',
};

const LEGACY_REDIRECTS = {
  '/journal.html': '/en/blog.html',
  '/blog/': '/blog.html',
  '/en/blog/': '/en/blog.html',
  '/blog/phong-cach-baddie-la-gi.html': '/blog/baddie-streetwear.html',
  '/blog/phong-cach-bad-girl.html': '/blog/badgirl.html',
  '/app-phoi-do.htmlBlog': '/app-phoi-do.html',
  '/phoi-do-nu-ca-tinh.htmlBuilder': '/phoi-do-nu-ca-tinh.html',
  '/blog/phong-cach-egirl-la-gi': '/blog/phong-cach-egirl-la-gi.html',
  '/blog/the-art-of-burning-out': '/blog/the-art-of-burning-out.html',
  '/en/blog/ao-dai-tet.html': '/en/blog/ao-dai-outfits-for-tet.html',
  '/en/blog/kieu-toc-mac-ao-dai.html': '/en/blog/hairstyles-for-ao-dai.html',
  '/en/blog/mac-ao-dai-di-giay-gi.html': '/en/blog/shoes-to-wear-with-ao-dai.html',
  '/en/blog/chup-anh-ao-dai-tet.html': '/en/blog/tet-ao-dai-photo-outfit-guide.html',
  '/en/blog/outfit-tet.html': '/en/blog/womens-tet-outfit-ideas.html',
  '/en/blog/mau-hong-ket-hop-voi-mau-gi.html': '/en/blog/pink-color-outfit-combinations.html',
  '/en/blog/mau-tim-phoi-voi-mau-gi.html': '/en/blog/purple-color-outfit-combinations.html',
  '/en/blog/mau-do-phoi-voi-mau-gi.html': '/en/blog/red-color-outfit-combinations.html',
  '/en/blog/mau-vang-phoi-voi-mau-gi.html': '/en/blog/yellow-color-outfit-combinations.html',
  '/en/blog/ao-dai-tim-phoi-quan-mau-gi.html': '/en/blog/purple-ao-dai-pants-colors.html',
  '/en/blog/mau-xanh-duong-phoi-voi-mau-gi.html': '/en/blog/blue-color-outfit-combinations.html',

  '/products/cathedral-gothic-arch-t-shirt/': '/products/cathedral-gothic-arch-t-shirt-2/',
  '/products/cathedral-gothic-arch-t-shirt': '/products/cathedral-gothic-arch-t-shirt-2/',
  '/en/blog/ao-mangto-nu.html': '/en/blog/womens-overcoats.html',
  '/en/blog/cach-buoc-day-giay-the-thao.html': '/en/blog/how-to-lace-and-tie-sneakers.html',
  '/en/blog/giay-cong-so-nu.html': '/en/blog/womens-office-shoe-guide.html',
  '/en/blog/ao-giu-nhiet-lot-ni.html': '/en/blog/fleece-lined-thermal-tops.html',
  '/en/blog/ao-cardigan-nu.html': '/en/blog/womens-cardigan-outfits.html',
  '/en/blog/giay-oxford-nu.html': '/en/blog/womens-oxford-shoes.html',
  '/en/blog/phoi-ao-co-lo-nu.html': '/en/blog/womens-turtleneck-outfits.html',
  '/en/blog/giay-loi-nuoc-chong-nuoc.html': '/en/blog/water-shoes-vs-waterproof-shoes.html',
  '/en/blog/vay-cho-nguoi-beo-bung-lun.html': '/en/blog/petite-fuller-midsection-dress-guide.html',
  '/en/blog/giay-chay-bo-nu.html': '/en/blog/womens-running-shoe-guide.html',
  '/en/blog/giay-custom.html': '/en/blog/custom-shoe-design-and-care.html',
  '/en/blog/ao-flannel.html': '/en/blog/womens-flannel-shirt-outfits.html',
  '/en/blog/vai-tweed-la-vai-gi.html': '/en/blog/tweed-fabric-guide.html',
  '/en/blog/ao-da-nu-dang-ngan.html': '/en/blog/short-wool-jackets-women.html',
  '/en/blog/dep-quai-hau-nu.html': '/en/blog/womens-back-strap-sandals.html',
  '/en/blog/thoi-trang-thap-nien-90-o-viet-nam.html': '/en/blog/1990s-fashion-in-vietnam.html',
  '/en/blog/giay-di-bo-nu.html': '/en/blog/womens-walking-shoe-guide.html',
  '/en/blog/giay-cao-got.html': '/en/blog/high-heel-fit-and-style-guide.html',
  '/en/blog/giay-suc-nu.html': '/en/blog/womens-mule-shoes.html',
  '/en/blog/giay-sneaker-nu.html': '/en/blog/womens-sneaker-outfits.html',
  '/en/blog/ao-parka-nu.html': '/en/blog/womens-parka-jackets.html',
  '/en/blog/giay-cao-got-de-vuong.html': '/en/blog/block-heel-outfit-guide.html',
  '/en/blog/giay-cao-got-trang.html': '/en/blog/white-heel-outfit-guide.html',
  '/en/blog/mieng-lot-got-giay-bi-rong.html': '/en/blog/heel-grips-for-loose-shoes.html',
  '/en/blog/giay-tap-gym-nu.html': '/en/blog/womens-gym-shoe-guide.html',
  '/en/blog/ao-anime-nu.html': '/en/blog/womens-anime-tops.html',
  '/en/blog/vay-da-hoi.html': '/en/blog/evening-dress-style-guide.html',
  '/en/blog/mu-fedora.html': '/en/blog/womens-fedora-hat-outfits.html',
  '/en/blog/mau-dam-nhung-sang-trong.html': '/en/blog/velvet-dress-styles.html',
  '/en/blog/vai-flannel.html': '/en/blog/flannel-fabric-care-guide.html',
  '/en/blog/ao-ni-nu.html': '/en/blog/womens-sweatshirts-and-sweaters.html',
  '/en/blog/nhung-mau-dam-so-mi-dep-nhat.html': '/en/blog/shirtdress-styles-and-accessories.html',
  '/en/blog/cach-phoi-do-voi-ao-len-nu.html': '/en/blog/how-to-style-womens-sweaters.html',
  '/en/blog/mau-nau-phoi-voi-mau-gi.html': '/en/blog/brown-color-outfit-combinations.html',
  '/en/blog/quan-ong-cong.html': '/en/blog/barrel-leg-trouser-outfits.html',
  '/en/blog/outfit-di-da-lat-cho-nu.html': '/en/blog/what-to-wear-in-da-lat.html',
  '/en/blog/dress-code-la-gi.html': '/en/blog/dress-code-guide.html',
  '/en/blog/boutique-la-gi.html': '/en/blog/what-is-a-boutique.html',
  '/blog/dark-y2k-aesthetic-khac-gi-y2k-thuong.html': '/blog/y2k-dark-aesthetic-khac-gi-y2k-thuong.html',
  '/punk.html': '/style/punk.html',
  '/dark-feminine.html': '/style/dark-feminine.html',
  '/cach-phoi-do-den-khong-nham-chan.html': '/blog/cach-phoi-do-den-khong-nham-chan.html',
  '/egirl.html': '/style/egirl.html',
  '/index.html': '/',
  '/products/silent-chaos-gothic-angel-graphic-tee-apocalypse-closet': '/products/silence-is-the-loudest-warning-gothic-angel-graphic-tee-2/',
  '/products/silent-chaos-gothic-angel-graphic-tee-apocalypse-closet/': '/products/silence-is-the-loudest-warning-gothic-angel-graphic-tee-2/',
  '/products/thorn-heart-gothic-graphic-tee-apocalypse-closet': '/products/thorn-heart-altar-graphic-tee/',
  '/products/thorn-heart-gothic-graphic-tee-apocalypse-closet/': '/products/thorn-heart-altar-graphic-tee/',
};

export default {
  async fetch(request){
    const url=new URL(request.url);
    if(!['apocalypsecloset.com','www.apocalypsecloset.com'].includes(url.hostname))return fetch(request);
    const path=url.pathname;
    const categories = path === '/style.html' ? url.searchParams.getAll('cat') : [];
    const categoryPath = categories.length === 1 && Object.hasOwn(STYLE_CATEGORIES, categories[0])
      ? STYLE_CATEGORIES[categories[0]] : undefined;
    const redirectPath = categoryPath || LEGACY_REDIRECTS[path];
    if(url.protocol!=='https:'||url.hostname==='www.apocalypsecloset.com'||redirectPath){
      const target=new URL(url);target.protocol='https:';target.hostname='apocalypsecloset.com';target.port='';
      if(redirectPath)target.pathname=redirectPath;
      if(categoryPath)target.searchParams.delete('cat');
      return new Response(null,{status:301,headers:{Location:target.href,'Cache-Control':'public, max-age=3600'}});
    }
    const upstream=await fetch(request);
    const response=new Response(upstream.body,upstream);
    const type=response.headers.get('Content-Type')||'';
    if(type.includes('text/html')){
      response.headers.set('Strict-Transport-Security','max-age=31536000');
      response.headers.set('X-Content-Type-Options','nosniff');
      response.headers.set('X-Frame-Options','SAMEORIGIN');
      response.headers.set('Content-Security-Policy',"frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
      response.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
      response.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');
    }
    const policy=response.headers.get('Cache-Control')||'';
    if(request.method==='GET'&&upstream.status===200&&!/private|no-store/i.test(policy)&&!response.headers.has('Set-Cookie')){
      if(/^\/assets\/journal\/[^/]+-[a-f0-9]{16}\.json$/.test(path)||(/^\/assets\/(?:js|css)\//.test(path)&&url.searchParams.has('v'))||/^\/assets\/css\/compiled\//.test(path))response.headers.set('Cache-Control','public, max-age=31536000, immutable');
      else if(/^\/(?:images|images-grid|images-mobile-hd|assets\/img)\//.test(path))response.headers.set('Cache-Control','public, max-age=2592000, stale-while-revalidate=86400');
      else if(/\.(?:js|css)$/.test(path))response.headers.set('Cache-Control','public, max-age=3600, stale-while-revalidate=86400');
      else if(/\.woff2$/.test(path))response.headers.set('Cache-Control','public, max-age=86400, stale-while-revalidate=604800');
    }
    return response;
  }
};
