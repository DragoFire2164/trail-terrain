(() => {
  'use strict';
  const grid = document.querySelector('#gear-grid');
  if (!grid) return;
  const search = document.querySelector('#gear-search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#result-count');
  const sortControl = document.querySelector('#gear-sort');
  const availabilityControl = document.querySelector('#availability-filter');
  const categoryControl = document.querySelector('#product-category-filter');
  const empty = document.querySelector('#no-results');
  const DEPARTMENTS = { camp: 'Camping & Backpacking', field: 'Hunting & Field', range: 'Shooting Sports Accessories', ready: 'Survival & Preparedness' };
  const AVAILABILITY = { check: 'Check seller for current availability', 'in-stock': 'Marked in stock · verify with seller', 'out-of-stock': 'Marked out of stock', preorder: 'Pre-order · verify with seller', discontinued: 'Discontinued' };
  const CONDITION = { new: 'New', used: 'Used', refurbished: 'Refurbished', unspecified: 'Condition not specified' };
  // Editorial category photos are not exact product photographs.
  const CATEGORY_PHOTOS = {
    camp: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1000&q=82',
    field: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1000&q=82',
    range: 'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1000&q=82',
    ready: 'https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1000&q=82'
  };
  let products = [];
  const pageParams = new URLSearchParams(location.search);
  let category = pageParams.get('category') || 'all';
  let productCategory = pageParams.get('product-category') || 'all';
  let loadError = '';
  if (!['all', ...Object.keys(DEPARTMENTS)].includes(category)) category = 'all';

  function validHttps(value) {
    try { const parsed = new URL(String(value)); return parsed.protocol === 'https:' && parsed.hostname && !parsed.username && !parsed.password ? parsed.href : ''; }
    catch { return ''; }
  }
  function validImage(value) {
    const text = String(value || '').trim();
    if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(text)) return text;
    const external = validHttps(text);
    if (external) return external;
    if (/^(?:assets|images)\/[a-z0-9._/-]+$/i.test(text) && !text.includes('..')) return text;
    return '';
  }
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }
  function normalize(data) {
    const list = Array.isArray(data) ? data : data?.products;
    if (!Array.isArray(list)) throw new Error('products.json must be an array or an object with a products array.');
    const aliases = { camp: 'camp', camping: 'camp', 'camping & backpacking': 'camp', 'camping and backpacking': 'camp', field: 'field', hunting: 'field', 'hunting & field': 'field', 'hunting and field': 'field', range: 'range', 'shooting sports': 'range', 'shooting sports accessories': 'range', ready: 'ready', survival: 'ready', preparedness: 'ready', 'survival & preparedness': 'ready' };
    return list.filter((item) => item && typeof item === 'object' && item.active !== false && item.active !== 'false' && item.active !== 0 && item.status !== 'draft' && String(item.name || item.title || '').trim())
      .map((item) => {
        const department = aliases[String(item.department || 'camp').trim().toLowerCase()] || '';
        const availability = ['check', 'in-stock', 'out-of-stock', 'preorder', 'discontinued'].includes(item.availability) ? item.availability : 'check';
        const condition = ['new', 'used', 'refurbished', 'unspecified'].includes(item.condition) ? item.condition : 'unspecified';
        const offersRaw = Array.isArray(item.offers) ? item.offers : (Array.isArray(item.affiliateLinks) ? item.affiliateLinks : []);
        const offers = offersRaw.map((offer) => {
          const offerUrl = validHttps(offer?.url || offer?.href || '');
          if (!offerUrl) return null;
          let retailer = String(offer.retailer || offer.seller || offer.label || '').trim().slice(0, 100);
          if (!retailer) { try { retailer = new URL(offerUrl).hostname.replace(/^www\./i, ''); } catch { retailer = 'Retailer'; } }
          return { retailer, url: offerUrl, price: String(offer.price || '').trim().slice(0, 40), priceCheckedAt: String(offer.priceCheckedAt || '').trim(), affiliate: offer.affiliate === true || offer.affiliate === 'true' || offer.affiliate === 1, primary: offer.primary === true || offer.primary === 'true' || offer.primary === 1 };
        }).filter(Boolean);
        if (!offers.length && validHttps(item.url || item.productUrl || '')) {
          const legacyUrl = validHttps(item.url || item.productUrl || '');
          let retailer = String(item.seller || item.retailer || '').trim();
          if (!retailer) { try { retailer = new URL(legacyUrl).hostname.replace(/^www\./i, ''); } catch { retailer = 'Retailer'; } }
          offers.push({ retailer, url: legacyUrl, price: String(item.price || ''), affiliate: false, primary: true });
        }
        const primaryOffer = offers.find((offer) => offer.primary) || offers[0];
        if (primaryOffer) offers.forEach((offer) => { offer.primary = offer === primaryOffer; });
        return {
          id: String(item.id || ''), name: String(item.name || item.title).trim().slice(0, 120), department,
          category: String(item.category || '').trim().slice(0, 60), model: String(item.model || item.sku || '').trim().slice(0, 80),
          description: String(item.description || '').trim().slice(0, 900), checklist: String(item.checklist || item.specs || '').trim().slice(0, 1200),
          tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 12) : String(item.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 12),
          price: String(item.price || '').trim().slice(0, 40), brand: String(item.brand || item.manufacturer || '').trim().slice(0, 80),
          seller: String(item.seller || item.retailer || '').trim().slice(0, 100), url: primaryOffer?.url || validHttps(item.url || item.productUrl || ''), offers,
          image: validImage(item.image || item.imageUrl || ''), imageAlt: String(item.imageAlt || item.image_alt || '').trim().slice(0, 160),
          availability, condition, priceCheckedAt: String(item.priceCheckedAt || '').trim(), shippingNote: String(item.shippingNote || '').trim().slice(0, 180),
          featured: item.featured === true || item.featured === 'true' || item.featured === 1,
          createdAt: String(item.createdAt || '')
        };
      }).filter((item) => item.department && item.url);
  }
  function priceNumber(product) {
    const match = String(product.price || '').replace(/,/g, '').match(/(?:^|[^\d])([0-9]+(?:\.[0-9]{1,2})?)(?:$|[^\d])/);
    return match ? Number(match[1]) : null;
  }
  function checkedDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return '';
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (Number.isNaN(date.getTime()) || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return '';
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
  }
  function isStale(value) {
    if (!checkedDate(value)) return true;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return date > today || (Date.now() - date.getTime()) > 30 * 24 * 60 * 60 * 1000;
  }
  function productCard(product) {
    const card = make('article', 'catalog-card catalog-card-enhanced');
    const imageWrap = make('div', 'catalog-image');
    const image = make('img');
    const fallbackImage = `assets/catalog-${product.department}.svg`;
    const hasProductImage = Boolean(product.image);
    image.loading = 'lazy'; image.decoding = 'async';
    image.alt = hasProductImage
      ? (product.imageAlt || product.name)
      : DEPARTMENTS[product.department] + ' category photo; illustrative only, not a photograph of ' + product.name + '.';
    image.src = hasProductImage ? product.image : (CATEGORY_PHOTOS[product.department] || fallbackImage);
    image.addEventListener('error', () => {
      image.onerror = null;
      image.src = fallbackImage;
      image.alt = `${DEPARTMENTS[product.department]} category illustration; product photo unavailable.`;
    }, { once: true });
    const featured = make('span', 'catalog-type', product.featured ? 'Featured gear' : DEPARTMENTS[product.department]);
    imageWrap.append(image, featured);
    const body = make('div', 'catalog-body');
    const meta = make('div', 'catalog-meta');
    meta.append(make('span', '', DEPARTMENTS[product.department]), make('span', '', product.category || 'Gear'));
    body.append(meta, make('h3', '', product.name));
    body.append(make('p', '', product.description || 'See the seller’s page for current product details and specifications.'));
    if (product.model || product.brand || product.seller) {
      const identity = make('div', 'catalog-identity');
      if (product.brand) identity.append(make('span', '', `Brand: ${product.brand}`));
      if (product.model) identity.append(make('span', '', `Model: ${product.model}`));
      if (product.seller) identity.append(make('span', '', `Seller: ${product.seller}`));
      body.append(identity);
    }
    if (product.checklist) body.append(make('p', 'catalog-specs', product.checklist));
    if (product.tags.length) {
      const tags = make('div', 'catalog-tags');
      product.tags.slice(0, 5).forEach((tag) => tags.append(make('span', '', tag)));
      body.append(tags);
    }
    const status = make('span', `catalog-availability availability-${product.availability}`, AVAILABILITY[product.availability]);
    body.append(status);
    if (product.condition !== 'unspecified') body.append(make('small', 'catalog-note', `Condition: ${CONDITION[product.condition]}`));
    const pricedOffers = (product.offers || []).filter((offer) => String(offer.price || '').trim());
    const hasAnyPrice = Boolean(String(product.price || '').trim()) || pricedOffers.length > 0;
    const priceText = product.offers?.length > 1
      ? (pricedOffers.length ? 'Compare listed retailer prices below' : 'No retailer prices listed')
      : (String(product.price || '').trim() || pricedOffers[0]?.price || 'Price not listed');
    body.append(make('div', 'catalog-price', priceText));

    // Only show price-verification messaging when an actual price is displayed.
    // A missing price is not a stale price and should not be flagged as a retailer price check.
    if (hasAnyPrice) {
      const offerChecksFresh = pricedOffers.length > 0
        ? pricedOffers.every((offer) => !isStale(offer.priceCheckedAt || product.priceCheckedAt))
        : !isStale(product.priceCheckedAt);
      const lastChecked = checkedDate(product.priceCheckedAt);
      if (pricedOffers.length && offerChecksFresh) {
        body.append(make('small', 'catalog-note', 'Listed retailer prices have recent check dates. Confirm the live price with each seller.'));
      } else if (pricedOffers.length) {
        body.append(make('small', 'catalog-note catalog-note-warning', 'Listed retailer prices may have changed. Confirm current prices with each seller.'));
      } else if (lastChecked && offerChecksFresh) {
        body.append(make('small', 'catalog-note', `Price last checked ${lastChecked}. Confirm the live price with the seller.`));
      } else {
        body.append(make('small', 'catalog-note catalog-note-warning', 'A price is listed but has not been recently verified. Confirm with the seller.'));
      }
    }
    if (product.shippingNote) body.append(make('small', 'catalog-note', `Shipping note: ${product.shippingNote}`));
    const actions = make('div', 'catalog-actions');
    const offers = product.offers?.length ? product.offers : (product.url ? [{ retailer: product.seller || 'Retailer', url: product.url, price: product.price, affiliate: false, primary: true }] : []);
    offers.slice(0, 12).forEach((offer) => {
      const link = make('a', 'catalog-offer-link', `Shop at ${offer.retailer || 'retailer'} ↗`);
      link.href = offer.url; link.target = '_blank';
      link.rel = offer.affiliate ? 'sponsored nofollow noopener noreferrer' : 'noopener noreferrer';
      if (offer.price) link.append(make('span', 'offer-price-label', offer.price));
      if (offer.priceCheckedAt) link.append(make('small', 'offer-price-date', `Checked ${checkedDate(offer.priceCheckedAt) || 'date not verified'}`));
      if (offer.affiliate) link.append(make('small', 'offer-affiliate-note', 'Affiliate link'));
      actions.append(link);
    });
    if (offers.length > 1) actions.prepend(make('small', 'offers-heading', 'Compare retailers'));
    const report = make('a', 'catalog-report-link', 'Report a listing issue');
    const reportParams = new URLSearchParams({ type: 'Incorrect product information', product: product.name, url: product.url });
    report.href = `help.html?${reportParams.toString()}#complaint-form`;
    actions.append(report); body.append(actions);
    card.append(imageWrap, body);
    return card;
  }
  function render() {
    const query = (search?.value || '').trim().toLowerCase();
    const availability = availabilityControl?.value || 'all';
    const shown = products.filter((product) => {
      const searchable = [product.name, product.category, product.description, product.brand, product.seller, product.model, product.checklist, product.price, ...product.tags, ...(product.offers || []).map((offer) => offer.retailer), DEPARTMENTS[product.department]].join(' ').toLowerCase();
      return (category === 'all' || product.department === category) && (productCategory === 'all' || product.category === productCategory) && (availability === 'all' || product.availability === availability) && (!query || searchable.includes(query));
    });
    const sort = sortControl?.value || 'featured';
    shown.sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
      if (sort === 'name-desc') return b.name.localeCompare(a.name, undefined, { sensitivity: 'base' });
      if (sort === 'price-asc' || sort === 'price-desc') {
        const av = priceNumber(a), bv = priceNumber(b);
        if (av === null && bv !== null) return 1;
        if (bv === null && av !== null) return -1;
        if (av === null && bv === null) return a.name.localeCompare(b.name);
        return sort === 'price-asc' ? av - bv : bv - av;
      }
      if (sort === 'recent') return (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
      return Number(b.featured) - Number(a.featured) || (Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0);
    });
    grid.replaceChildren(...shown.map(productCard));
    grid.hidden = shown.length === 0;
    if (count) count.textContent = `${shown.length} ${shown.length === 1 ? 'product' : 'products'}${products.length !== shown.length ? ` · filtered from ${products.length}` : ''}`;
    filters.forEach((button) => {
      const active = button.dataset.filter === category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (empty) {
      empty.hidden = shown.length !== 0;
      empty.replaceChildren();
      const wrapper = make('div', 'empty-catalog');
      if (loadError) {
        wrapper.append(make('span', 'eyebrow', 'CATALOG ERROR'), make('h2', '', 'Could not load products.'), make('p', '', loadError));
      } else if (products.length === 0) {
        wrapper.append(make('span', 'eyebrow', 'YOUR PRODUCT CATALOG'), make('h2', '', 'Your catalog is ready for your products.'), make('p', '', 'The owner has not added any public products yet. Please check back later.'));
      } else {
        wrapper.append(make('span', 'eyebrow', 'NO MATCHES'), make('h2', '', 'No products match those filters.'), make('p', '', 'Try a different search, department, product category or availability filter.'));
        const clear = make('button', 'button', 'Clear filters'); clear.type = 'button'; clear.addEventListener('click', () => { if (search) search.value = ''; if (availabilityControl) availabilityControl.value = 'all'; category = 'all'; if (sortControl) sortControl.value = 'featured'; productCategory = 'all'; if (categoryControl) categoryControl.value = 'all'; const url = new URL(location.href); url.searchParams.delete('category'); url.searchParams.delete('product-category'); history.replaceState({}, '', url); render(); }); wrapper.append(clear);
      }
      empty.append(wrapper);
    }
  }
  filters.forEach((button) => button.addEventListener('click', () => {
    category = button.dataset.filter;
    const url = new URL(location.href);
    if (category === 'all') url.searchParams.delete('category'); else url.searchParams.set('category', category);
    history.replaceState({}, '', url); render();
  }));
  search?.addEventListener('input', render);
  sortControl?.addEventListener('change', render);
  availabilityControl?.addEventListener('change', render);
  categoryControl?.addEventListener('change', () => {
    productCategory = categoryControl.value || 'all';
    const url = new URL(location.href);
    if (productCategory === 'all') url.searchParams.delete('product-category');
    else url.searchParams.set('product-category', productCategory);
    history.replaceState({}, '', url);
    render();
  });
  // Resolve the catalog relative to this page (works on GitHub Pages project paths too).
  const catalogURL = new URL('products.json', window.location.href);
  catalogURL.searchParams.set('v', '20261220-categories');
  fetch(catalogURL.href, { cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error(`products.json returned HTTP ${response.status}.`);
      return response.json();
    })
    .then((data) => {
      const rawList = Array.isArray(data) ? data : data?.products;
      if (!Array.isArray(rawList)) throw new Error('The catalog file is not a JSON array or an object containing a products array.');
      products = normalize(data);
      if (categoryControl) {
        const names = [...new Set(products.map((product) => product.category).filter(Boolean))]
          .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        categoryControl.replaceChildren(new Option('All categories', 'all'));
        names.forEach((name) => categoryControl.add(new Option(name, name)));
        if (!names.includes(productCategory)) productCategory = 'all';
        categoryControl.value = productCategory;
      }
      if (rawList.length > 0 && products.length === 0) {
        loadError = `Found ${rawList.length} product record(s), but none passed the display checks. Each product needs a name, a supported department (camp, field, range or ready), and a valid HTTPS retailer link.`;
      } else if (rawList.length > products.length) {
        console.warn(`Trail & Terrain: ${rawList.length - products.length} product record(s) were skipped because a required field was missing or invalid.`);
      }
      render();
    })
    .catch((error) => {
      loadError = `${error.message} Check that products.json is in the repository root beside shop.html.`;
      render();
      if (count) count.textContent = 'Catalog unavailable';
      console.error('Trail & Terrain catalog load failed:', error);
    });
})();
