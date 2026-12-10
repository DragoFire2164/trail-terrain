(() => {
  'use strict';
  const grid = document.querySelector('#gear-grid');
  if (!grid) return;
  const search = document.querySelector('#gear-search');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#result-count');
  const sortControl = document.querySelector('#gear-sort');
  const availabilityControl = document.querySelector('#availability-filter');
  const empty = document.querySelector('#no-results');
  const DEPARTMENTS = { camp: 'Camping & Backpacking', field: 'Hunting & Field', range: 'Shooting Sports Accessories', ready: 'Survival & Preparedness' };
  const AVAILABILITY = { check: 'Check seller for current availability', 'in-stock': 'Marked in stock · verify with seller', 'out-of-stock': 'Marked out of stock', preorder: 'Pre-order · verify with seller', discontinued: 'Discontinued' };
  const CONDITION = { new: 'New', used: 'Used', refurbished: 'Refurbished', unspecified: 'Condition not specified' };
  let products = [];
  let category = new URLSearchParams(location.search).get('category') || 'all';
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
        return {
          id: String(item.id || ''), name: String(item.name || item.title).trim().slice(0, 120), department,
          category: String(item.category || '').trim().slice(0, 60), model: String(item.model || item.sku || '').trim().slice(0, 80),
          description: String(item.description || '').trim().slice(0, 900), checklist: String(item.checklist || item.specs || '').trim().slice(0, 1200),
          tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 12) : String(item.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean).slice(0, 12),
          price: String(item.price || '').trim().slice(0, 40), brand: String(item.brand || item.manufacturer || '').trim().slice(0, 80),
          seller: String(item.seller || item.retailer || '').trim().slice(0, 100), url: validHttps(item.url || item.productUrl || ''),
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
    image.loading = 'lazy'; image.decoding = 'async'; image.alt = product.imageAlt || product.name;
    image.src = product.image || `assets/catalog-${product.department}.svg`;
    image.addEventListener('error', () => { image.onerror = null; image.src = `assets/catalog-${product.department}.svg`; }, { once: true });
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
    const priceLine = make('div', 'catalog-price', product.price || 'Price not provided — check seller');
    body.append(priceLine);
    if (product.priceCheckedAt && !isStale(product.priceCheckedAt)) body.append(make('small', 'catalog-note', `Price / availability last checked: ${checkedDate(product.priceCheckedAt)}. Confirm current details with the seller.`));
    else if (product.priceCheckedAt) body.append(make('small', 'catalog-note catalog-note-warning', `Last checked ${checkedDate(product.priceCheckedAt)} — this may be out of date. Confirm with the seller.`));
    else body.append(make('small', 'catalog-note catalog-note-warning', 'Price / availability not recently verified. Confirm with the seller.'));
    if (product.shippingNote) body.append(make('small', 'catalog-note', `Shipping note: ${product.shippingNote}`));
    const actions = make('div', 'catalog-actions');
    const link = make('a', '', 'View exact product ↗');
    link.href = product.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
    const report = make('a', 'catalog-report-link', 'Report a listing issue');
    const reportParams = new URLSearchParams({ type: 'Incorrect product information', product: product.name, url: product.url });
    report.href = `help.html?${reportParams.toString()}#complaint-form`;
    actions.append(link, report); body.append(actions);
    card.append(imageWrap, body);
    return card;
  }
  function render() {
    const query = (search?.value || '').trim().toLowerCase();
    const availability = availabilityControl?.value || 'all';
    const shown = products.filter((product) => {
      const searchable = [product.name, product.category, product.description, product.brand, product.seller, product.model, product.checklist, product.price, ...product.tags, DEPARTMENTS[product.department]].join(' ').toLowerCase();
      return (category === 'all' || product.department === category) && (availability === 'all' || product.availability === availability) && (!query || searchable.includes(query));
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
        wrapper.append(make('span', 'eyebrow', 'NO MATCHES'), make('h2', '', 'No products match those filters.'), make('p', '', 'Try a different search, department or availability filter.'));
        const clear = make('button', 'button', 'Clear filters'); clear.type = 'button'; clear.addEventListener('click', () => { if (search) search.value = ''; if (availabilityControl) availabilityControl.value = 'all'; category = 'all'; if (sortControl) sortControl.value = 'featured'; const url = new URL(location.href); url.searchParams.delete('category'); history.replaceState({}, '', url); render(); }); wrapper.append(clear);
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
  fetch(`products.json?refresh=${Date.now()}`, { cache: 'no-store' })
    .then((response) => { if (!response.ok) throw new Error(`Server returned ${response.status}.`); return response.json(); })
    .then((data) => { products = normalize(data); render(); })
    .catch((error) => { loadError = `${error.message} Make sure products.json is in the website root and contains valid JSON.`; render(); if (count) count.textContent = 'Catalog unavailable'; });
})();
